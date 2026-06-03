from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status
from .serializers import UserSerializer, VetSerializer, ReviewSerializer
from rest_framework_simplejwt.tokens import RefreshToken
import json

def get_tokens_for_user(user, role):
    refresh = RefreshToken()
    refresh['user_id'] = user.id
    refresh['role'] = role
    refresh['email'] = user.email
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }
from django.core.mail import send_mail
from django.conf import settings
import uuid
from django.utils import timezone
from datetime import timedelta, datetime, date
from .models import User, Vet, Appointment, Review
import pytz
from payments.views import _broadcast_update

@api_view(['POST'])
@permission_classes([AllowAny])
def signup(request):
    serializer = UserSerializer(data=request.data)
    if serializer.is_valid():
        # Generate verification token
        verification_token = str(uuid.uuid4())
        
        # Save user with verification token
        user = serializer.save(
            verification_token=verification_token,
            token_created_at=timezone.now(),
            is_email_verified=False
        )
        
        # Send verification email
        verification_link = f"http://localhost:5173/verify-email/{verification_token}"
        email_subject = "Verify Your Email - Skin Intel PetCare AI"
        email_body = f"""
Hello {user.full_name},

Thank you for signing up with Skin Intel PetCare AI!

Please verify your email address by clicking the link below:
{verification_link}

This link will expire in 24 hours.

If you didn't create an account, please ignore this email.

Best regards,
Skin Intel PetCare AI Team
        """
        
        try:
            send_mail(
                email_subject,
                email_body,
                settings.EMAIL_HOST_USER,
                [user.email],
                fail_silently=False,
            )
        except Exception as e:
            print(f"Email sending failed: {e}")
        
        from .models import Activity
        Activity.objects.create(
            activity_type='register',
            message=f"New Pet Owner registered: {user.full_name} ({user.email})"
        )
        
        return Response({
            'message': 'Account created successfully! Please check your email to verify your account.',
            'email': user.email
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([AllowAny])
def verify_email(request, token):
    from .models import User, Vet, Appointment, Vet
    
    # Try to find user with this token
    user = None
    user_type = None
    
    try:
        user = User.objects.get(verification_token=token)
        user_type = 'user'
    except User.DoesNotExist:
        try:
            user = Vet.objects.get(verification_token=token)
            user_type = 'vet'
        except Vet.DoesNotExist:
            return Response({'error': 'Invalid verification token'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Check if already verified
    if user.is_email_verified:
        return Response({'message': 'Email already verified. You can log in now.'}, status=status.HTTP_200_OK)
    
    # Check token expiration (24 hours)
    if user.token_created_at:
        expiration_time = user.token_created_at + timedelta(hours=24)
        if timezone.now() > expiration_time:
            return Response({'error': 'Verification link has expired. Please request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
    
    # Verify the email
    user.is_email_verified = True
    user.verification_token = None  # Clear token after verification
    user.save()
    
    return Response({
        'message': 'Email verified successfully! You can now log in.',
        'user_type': user_type
    }, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    from django.contrib.auth.hashers import check_password
    from .models import User, Vet, Appointment

    email = request.data.get('email')
    password = request.data.get('password')

    if not email or not password:
        return Response({'error': 'Please provide both email and password'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
        
        if check_password(password, user.password):
            tokens = get_tokens_for_user(user, 'owner')
            return Response({
                'message': 'Login successful',
                'tokens': tokens,
                'user': {
                    'email': user.email,
                    'full_name': user.full_name,
                    'phone': user.phone,
                    'location': user.location,
                    'profile_photo': request.build_absolute_uri(user.profile_photo.url) if user.profile_photo else None,
                    'role': 'owner',
                    'account_status': user.account_status
                }
            }, status=status.HTTP_200_OK)
        else:
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
    except User.DoesNotExist:
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

@api_view(['POST'])
@permission_classes([AllowAny])
def vet_signup(request):
    from .serializers import VetSerializer
    serializer = VetSerializer(data=request.data)
    if serializer.is_valid():
        # Generate verification token
        verification_token = str(uuid.uuid4())
        
        # Save vet with verification token
        vet = serializer.save(
            verification_token=verification_token,
            token_created_at=timezone.now(),
            is_email_verified=False
        )
        
        # Send verification email
        verification_link = f"http://localhost:5173/verify-email/{verification_token}"
        email_subject = "Verify Your Email - Skin Intel PetCare AI (Veterinarian)"
        email_body = f"""
Hello Dr. {vet.full_name},

Thank you for joining Skin Intel PetCare AI as a veterinarian!

Please verify your email address by clicking the link below:
{verification_link}

This link will expire in 24 hours.

If you didn't create an account, please ignore this email.

Best regards,
Skin Intel PetCare AI Team
        """
        
        try:
            send_mail(
                email_subject,
                email_body,
                settings.EMAIL_HOST_USER,
                [vet.email],
                fail_silently=False,
            )
        except Exception as e:
            print(f"Email sending failed: {e}")
        
        from .models import Activity
        Activity.objects.create(
            activity_type='register',
            message=f"New Veterinarian registered: Dr. {vet.full_name} ({vet.email})"
        )
        
        return Response({
            'message': 'Vet account created successfully! Please check your email to verify your account.',
            'email': vet.email
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([AllowAny])
def vet_login(request):
    from django.contrib.auth.hashers import check_password
    from .models import Vet

    email = request.data.get('email')
    password = request.data.get('password')

    if not email or not password:
        return Response({'error': 'Please provide both email and password'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        vet = Vet.objects.get(email=email)
        
        if check_password(password, vet.password):
            tokens = get_tokens_for_user(vet, 'vet')
            return Response({
                'message': 'Login successful',
                'tokens': tokens,
                'user': {
                    'email': vet.email,
                    'full_name': vet.full_name,
                    'phone': vet.phone,
                    'profile_photo': request.build_absolute_uri(vet.profile_photo.url) if vet.profile_photo else None,
                    'role': 'vet',
                    'is_approved': vet.is_approved,
                    'account_status': vet.account_status
                }
            }, status=status.HTTP_200_OK)
        else:
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
    except Vet.DoesNotExist:
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

@api_view(['POST'])
def get_agora_token(request):
    import time
    from agora_token_builder import RtcTokenBuilder, RtmTokenBuilder

    channel_name = request.data.get('channelName')
    uid          = int(request.data.get('uid', 0))
    rtm_uid      = str(request.data.get('rtmUid', str(uid)))

    if not channel_name:
        return Response({'error': 'channelName is required'}, status=status.HTTP_400_BAD_REQUEST)

    app_id          = settings.AGORA_APP_ID
    app_certificate = settings.AGORA_APP_CERTIFICATE
    # Note: credentials loaded from .env

    if not app_id or not app_certificate:
        return Response(
            {'error': 'Agora credentials are not configured on the server.'},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    expire = 3600  # 1 hour

    # RTC token
    expiration_ts = int(time.time()) + expire
    rtc_token = RtcTokenBuilder.buildTokenWithUid(
        app_id, app_certificate, channel_name, uid, 1, expiration_ts
    )

    print(f"[Agora] Generating RTM token for uid: {rtm_uid}")
    
    # RTM Token - correct way
    rtm_token = RtmTokenBuilder.buildToken(
        app_id,
        app_certificate,
        rtm_uid,      # "1" for vet, "2" for owner
        1,            # role = 1
        expiration_ts # timestamp not seconds
    )
    
    print(f"[Agora] RTM token generated: {rtm_token[:20]}...")

    return Response({
        'rtcToken':    rtc_token,
        'rtmToken':    rtm_token,
        'appId':       app_id,
        'channelName': channel_name,
        'uid':         uid,
        'rtmUid':      rtm_uid,
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_all_vets(request):
    """Return all vets, marking those outside their schedule as unavailable."""
    PST = pytz.timezone('Asia/Karachi')
    now_pkt = datetime.now(PST)
    day_name = now_pkt.strftime('%A').lower()
    current_minutes = now_pkt.hour * 60 + now_pkt.minute

    vets = Vet.objects.filter(is_approved=True, account_status='active')
    data = []
    for v in vets:
        # The manual toggle (is_available) is the primary source of truth.
        # If the vet manually sets themselves to Online, they are available.
        # If they are Online, we still check the schedule to see if they are within normal hours
        # but we don't force them to be "Unavailable" if they chose to be Online.
        is_available = v.is_available
        is_in_hours = True # Default
        
        sched = v.availability_schedule or {}
        day_sched = sched.get(day_name)
        if day_sched and isinstance(day_sched, dict):
            if not day_sched.get('active', True):
                is_in_hours = False
            else:
                try:
                    sh, sm = map(int, day_sched.get('start', '00:00').split(':'))
                    eh, em = map(int, day_sched.get('end', '23:59').split(':'))
                    start_min = sh * 60 + sm
                    end_min   = eh * 60 + em
                    if not (start_min <= current_minutes <= end_min):
                        is_in_hours = False
                except Exception:
                    pass
        
        # Build profile photo URL
        profile_photo_url = None
        if v.profile_photo:
            profile_photo_url = request.build_absolute_uri(v.profile_photo.url)

        data.append({
            'id': v.id,
            'email': v.email,
            'full_name': v.full_name,
            'specialization': v.specialization,
            'experience': v.experience,
            'clinic_name': v.clinic_name,
            'clinic_address': v.clinic_address,
            'location': v.location,
            'is_available': is_available, # Respect manual toggle
            'is_in_hours': is_in_hours,   # Added for extra info
            'phone': v.phone,
            'profile_photo': profile_photo_url,
            'headline': v.headline,
            'bio': v.bio,
            'consultation_fee': str(v.consultation_fee),
            'rating': v.rating,
            'review_count': v.review_count,
            'is_approved': v.is_approved,
        })
    return Response(data)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_vet_public_profile(request, email):
    """Fiverr-style detailed public profile page for a vet."""
    try:
        v = Vet.objects.get(email=email)
        profile_photo_url = None
        if v.profile_photo:
            profile_photo_url = request.build_absolute_uri(v.profile_photo.url)
        
        return Response({
            'full_name': v.full_name,
            'email': v.email,
            'specialization': v.specialization,
            'experience': v.experience,
            'clinic_name': v.clinic_name,
            'clinic_address': v.clinic_address,
            'location': v.location,
            'is_available': v.is_available,
            'phone': v.phone,
            'headline': v.headline,
            'bio': v.bio,
            'profile_photo': profile_photo_url,
            'consultation_fee': str(v.consultation_fee),
            'average_rating': v.rating,
            'review_count': v.review_count,
            'availability_schedule': v.availability_schedule or {},
            'is_approved': v.is_approved,
        })
    except Vet.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)


@api_view(['GET'])
def get_vet_profile_auth(request):
    """Return profile for the currently-authenticated vet (uses JWT)."""
    try:
        v = Vet.objects.get(email=request.user.email)
        profile_photo_url = None
        if v.profile_photo:
            profile_photo_url = request.build_absolute_uri(v.profile_photo.url)

        # Today's earnings
        PKT = pytz.timezone('Asia/Karachi')
        today_pkt = datetime.now(PKT).date()
        from payments.models import ConsultationRequest as CR
        completed_today = CR.objects.filter(
            vet=v,
            status='completed',
            updated_at__date=today_pkt
        )
        todays_earnings = sum(float(c.vet_share) for c in completed_today)

        return Response({
            'full_name': v.full_name,
            'email': v.email,
            'specialization': v.specialization,
            'experience': v.experience,
            'clinic_name': v.clinic_name,
            'clinic_address': v.clinic_address,
            'location': v.location,
            'is_available': v.is_available,
            'phone': v.phone,
            'license_number': v.license_number,
            'headline': v.headline,
            'bio': v.bio,
            'profile_photo': profile_photo_url,
            'consultation_fee': str(v.consultation_fee),
            'availability_schedule': v.availability_schedule or {},
            'todays_earnings': round(todays_earnings, 2),
            'is_approved': v.is_approved,
            'is_rejected': v.is_rejected,
            'rejection_reason': v.rejection_reason,
        })
    except Vet.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)


@api_view(['PUT'])
def update_vet_profile(request):
    email = request.user.email
    try:
        v = Vet.objects.get(email=email)
        v.full_name = request.data.get('full_name', v.full_name)
        v.specialization = request.data.get('specialization', v.specialization)
        v.experience = request.data.get('experience', v.experience)
        v.clinic_name = request.data.get('clinic_name', v.clinic_name)
        v.clinic_address = request.data.get('clinic_address', v.clinic_address)
        v.location = request.data.get('location', v.location)
        v.headline = request.data.get('headline', v.headline)
        v.bio = request.data.get('bio', v.bio)
        v.consultation_fee = request.data.get('consultation_fee', v.consultation_fee)

        # Payment account fields
        if 'bank_name' in request.data:
            v.bank_name = request.data.get('bank_name')
        if 'account_number' in request.data:
            v.account_number = request.data.get('account_number')
        
        if 'is_available' in request.data:
            v.is_available = request.data.get('is_available')
        
        # Handle profile photo upload (multipart)
        if 'profile_photo' in request.FILES:
            v.profile_photo = request.FILES['profile_photo']
            
        # Handle verification documents re-upload
        has_new_docs = False
        if 'document_license' in request.FILES:
            v.document_license = request.FILES['document_license']
            has_new_docs = True
        if 'document_degree' in request.FILES:
            v.document_degree = request.FILES['document_degree']
            has_new_docs = True
        if 'document_id' in request.FILES:
            v.document_id = request.FILES['document_id']
            has_new_docs = True
            
        # If they re-uploaded documents after being rejected, put them back to pending
        if has_new_docs and v.is_rejected:
            v.is_rejected = False
            v.rejection_reason = None
        
        v.save()
        profile_photo_url = None
        if v.profile_photo:
            profile_photo_url = request.build_absolute_uri(v.profile_photo.url)
        return Response({'message': 'Profile updated', 'profile_photo': profile_photo_url})
    except Vet.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)


@api_view(['GET', 'PUT'])
def vet_payment_account(request):
    """Get or update the vet's payment account info + revenue stats."""
    try:
        v = Vet.objects.get(email=request.user.email)
    except Vet.DoesNotExist:
        return Response({'error': 'Vet not found'}, status=404)

    if request.method == 'PUT':
        bank_name = request.data.get('bank_name', '').strip()
        account_number = request.data.get('account_number', '').strip()
        if not bank_name or not account_number:
            return Response({'error': 'bank_name and account_number are required'}, status=400)
        v.bank_name = bank_name
        v.account_number = account_number
        v.save(update_fields=['bank_name', 'account_number'])
        return Response({'message': 'Payment account updated successfully'})

    # GET — return bank info + revenue stats
    from payments.models import ConsultationRequest as CR
    from accounts.models import Appointment
    from decimal import Decimal

    # All completed consultations for this vet
    completed_cr = CR.objects.filter(vet=v, status__in=['completed', 'released'])
    total_revenue = sum(float(c.vet_share or 0) for c in completed_cr)

    # Paid = appointments linked to completed CRs that have is_vet_paid=True
    paid_appts = Appointment.objects.filter(vet_email=v.email, status='completed', is_vet_paid=True)
    paid_amount = 0.0
    for a in paid_appts:
        cr = CR.objects.filter(appointment=a).first()
        if cr and cr.vet_share:
            paid_amount += float(cr.vet_share)
        elif a.price:
            try:
                paid_amount += float(a.price) * 0.85
            except (ValueError, TypeError):
                pass

    remaining_amount = max(0.0, total_revenue - paid_amount)

    return Response({
        'bank_name': v.bank_name or '',
        'account_number': v.account_number or '',
        'total_revenue': round(total_revenue, 2),
        'paid_amount': round(paid_amount, 2),
        'remaining_amount': round(remaining_amount, 2),
        'total_consultations': completed_cr.count(),
    })


@api_view(['PUT'])
def save_vet_schedule(request):
    """Save the vet's weekly availability schedule to the database."""
    try:
        v = Vet.objects.get(email=request.user.email)
        schedule = request.data.get('schedule')
        if schedule is None:
            return Response({'error': 'schedule field is required'}, status=400)
        if isinstance(schedule, str):
            schedule = json.loads(schedule)
        v.availability_schedule = schedule
        v.save()
        return Response({'message': 'Schedule saved successfully'})
    except Vet.DoesNotExist:
        return Response({'error': 'Vet not found'}, status=404)


@api_view(['GET'])
def get_vet_earnings(request):
    """Return today's earnings for the authenticated vet (PKT / UTC+5)."""
    try:
        v = Vet.objects.get(email=request.user.email)
    except Vet.DoesNotExist:
        return Response({'error': 'Vet not found'}, status=404)

    PKT = pytz.timezone('Asia/Karachi')
    today_pkt = datetime.now(PKT).date()
    from payments.models import ConsultationRequest as CR
    completed_today = CR.objects.filter(
        vet=v,
        status='completed',
        updated_at__date=today_pkt
    )
    todays_earnings = sum(float(c.vet_share) for c in completed_today)
    return Response({'earnings': round(todays_earnings, 2)})


@api_view(['GET', 'POST'])
def vet_reviews(request):
    """Pet owner submits a review for a vet, or vet views their own reviews."""
    if request.method == 'GET':
        try:
            vet = Vet.objects.get(email=request.user.email)
            reviews = Review.objects.filter(vet_email=vet.email)
            data = [
                {
                    'id': r.id,
                    'owner_name': r.owner_name,
                    'rating': r.rating,
                    'review_text': r.review_text,
                    'created_at': r.created_at.strftime('%Y-%m-%d'),
                }
                for r in reviews
            ]
            return Response(data)
        except Vet.DoesNotExist:
            return Response({'error': 'Vet not found'}, status=404)

    data = request.data
    vet_email = data.get('vet_email')
    rating = data.get('rating')
    review_text = data.get('comment') or data.get('review_text', '')
    appointment_id = data.get('appointment_id')

    if not vet_email or not rating or not appointment_id:
        return Response({'error': 'vet_email, rating, and appointment_id are required'}, status=400)

    try:
        vet = Vet.objects.get(email=vet_email)
    except Vet.DoesNotExist:
        return Response({'error': 'Vet not found'}, status=404)

    # Enforce one review per appointment
    if Review.objects.filter(appointment_id=appointment_id).exists():
        return Response({'error': 'Review already exists for this appointment'}, status=400)

    owner = User.objects.filter(email=request.user.email).first()
    Review.objects.create(
        vet_email=vet_email,
        owner_email=request.user.email,
        owner_name=owner.full_name if owner else request.user.email,
        appointment_id=appointment_id,
        rating=int(rating),
        review_text=review_text,
    )
    return Response({'message': 'Review submitted successfully'}, status=201)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_vet_reviews_public(request):
    """Public endpoint: get reviews for a specific vet by email."""
    vet_email = request.query_params.get('email')
    if not vet_email:
        return Response({'error': 'email param required'}, status=400)
    
    reviews = Review.objects.filter(vet_email=vet_email)
    data = [
        {
            'id': r.id,
            'owner_name': r.owner_name,
            'rating': r.rating,
            'review_text': r.review_text,
            'created_at': r.created_at.strftime('%Y-%m-%d'),
        }
        for r in reviews
    ]
    return Response(data)

@api_view(['POST'])
def book_appointment(request):
    data = request.data
    Appointment.objects.create(
        user_email=request.user.email,
        vet_email=data.get('vet_email'),
        pet_name=data.get('pet_name'),
        pet_type=data.get('pet_type', ''),
        pet_breed=data.get('pet_breed', ''),
        pet_age=data.get('pet_age', ''),
        pet_gender=data.get('pet_gender', ''),
        appointment_type=data.get('appointment_type', 'Video Consultation'),
        date=data.get('date'),
        time=data.get('time', ''),
        condition=data.get('condition', ''),
        price=data.get('price', '')
    )
    return Response({'message': 'Appointment booked'})

@api_view(['GET'])
def get_appointments(request):
    email = request.user.email
    # Determine role based on which model the user belongs to
    role = 'vet' if hasattr(request.user, 'license_number') else 'owner'
    
    if role == 'vet':
        apps = Appointment.objects.filter(vet_email=email)
    else:
        apps = Appointment.objects.filter(user_email=email)
    
    data = []
    for a in apps:
        has_review = Review.objects.filter(appointment_id=a.id).exists()
        data.append({
            'id': a.id,
            'user_email': a.user_email,
            'user_full_name': User.objects.filter(email=a.user_email).first().full_name if User.objects.filter(email=a.user_email).exists() else a.user_email,
            'vet_email': a.vet_email,
            'vet_full_name': Vet.objects.filter(email=a.vet_email).first().full_name if Vet.objects.filter(email=a.vet_email).exists() else a.vet_email,
            'pet_name': a.pet_name,
            'pet_type': a.pet_type,
            'pet_breed': a.pet_breed,
            'pet_age': a.pet_age,
            'pet_gender': a.pet_gender,
            'appointment_type': a.appointment_type,
            'date': a.date,
            'time': a.time,
            'status': a.status,
            'condition': a.condition,
            'price': a.price,
            'has_review': has_review,
            'prescription_diagnosis': a.prescription_diagnosis,
            'prescription_medications': a.prescription_medications,
            'prescription_notes': a.prescription_notes,
            'prescription_date': a.prescription_date,
            'created_at': a.created_at
        })
    return Response(data)

@api_view(['GET'])
def get_appointment(request, pk):
    try:
        a = Appointment.objects.get(pk=pk)
        has_review = Review.objects.filter(appointment_id=a.id).exists()
        vet = Vet.objects.filter(email=a.vet_email).first()
        owner = User.objects.filter(email=a.user_email).first()
        
        return Response({
            'id': a.id,
            'user_email': a.user_email,
            'user_full_name': owner.full_name if owner else a.user_email,
            'user_phone': owner.phone if owner else '',
            'vet_email': a.vet_email,
            'vet_full_name': vet.full_name if vet else a.vet_email,
            'vet_phone': vet.phone if vet else '',
            'vet_specialization': vet.specialization if vet else '',
            'pet_name': a.pet_name,
            'pet_type': a.pet_type,
            'pet_breed': a.pet_breed,
            'pet_age': a.pet_age,
            'pet_gender': a.pet_gender,
            'date': a.date,
            'time': a.time,
            'status': a.status,
            'condition': a.condition,
            'price': a.price,
            'has_review': has_review,
            'prescription_diagnosis': a.prescription_diagnosis,
            'prescription_medications': a.prescription_medications,
            'prescription_notes': a.prescription_notes,
            'prescription_date': a.prescription_date
        })
    except Appointment.DoesNotExist:
        return Response(status=404)

@api_view(['PUT'])
def update_appointment_status(request, pk):
    try:
        a = Appointment.objects.get(pk=pk)
        a.status = request.data.get('status', a.status)
        a.save()
        return Response({'message': 'Status updated', 'status': a.status})
    except Appointment.DoesNotExist:
        return Response(status=404)

@api_view(['POST'])
def issue_prescription(request, pk):
    try:
        a = Appointment.objects.get(pk=pk)
        a.prescription_diagnosis = request.data.get('prescription_diagnosis', request.data.get('diagnosis', ''))
        a.prescription_medications = request.data.get('prescription_medications', request.data.get('medications', []))
        a.prescription_notes = request.data.get('prescription_notes', request.data.get('notes', ''))
        a.prescription_date = request.data.get('prescription_date', request.data.get('date', ''))
        a.status = 'completed'
        a.save()
        
        # Broadcast real-time update using the same helper from payments
        # We wrap appointment in a mock consultation object to match the helper's signature, or simply send None for consultation
        _broadcast_update(a.user_email, a.vet_email, 'issue_prescription', None)
        
        return Response({'message': 'Prescription issued'})
    except Appointment.DoesNotExist:
        return Response(status=404)


@api_view(['PUT'])
def update_owner_profile(request):
    """Update pet owner profile including optional profile photo upload."""
    try:
        user = User.objects.get(email=request.user.email)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=404)

    if 'full_name' in request.data:
        user.full_name = request.data['full_name']
    if 'phone' in request.data:
        user.phone = request.data['phone']
    if 'location' in request.data:
        user.location = request.data['location']
    if 'profile_photo' in request.FILES:
        user.profile_photo = request.FILES['profile_photo']

    user.save()

    return Response({
        'full_name': user.full_name,
        'email': user.email,
        'phone': user.phone,
        'location': user.location,
        'profile_photo': request.build_absolute_uri(user.profile_photo.url) if user.profile_photo else None
    })

@api_view(['GET'])
def my_complaints(request):
    """Return all complaints for the currently authenticated user.
    Tries JWT user first, falls back to ?email= query param."""
    from .models import Complaint
    # Try JWT auth first
    email = None
    if request.user and request.user.is_authenticated:
        email = request.user.email
    # Fallback: accept email as query param (for cases where JWT not enforced globally)
    if not email:
        email = request.query_params.get('email') or request.data.get('email')
    if not email:
        return Response({'error': 'Authentication required.'}, status=401)

    complaints = Complaint.objects.filter(user_email=email).order_by('-created_at')
    data = []
    for c in complaints:
        data.append({
            'id': c.id,
            'reason': c.reason,
            'message': c.message,
            'session_ref': c.session_ref or '',
            'status': c.status,
            'admin_response': c.admin_response or '',
            'admin_responded_at': c.admin_responded_at.isoformat() if c.admin_responded_at else None,
            'created_at': c.created_at.isoformat(),
        })
    return Response(data)


@api_view(['POST'])
def submit_complaint(request):
    from .models import Complaint
    user_email = request.data.get('email') or request.user.email
    user_role = request.data.get('role', 'owner')
    reason = request.data.get('reason')
    message = request.data.get('message')
    session_ref = request.data.get('session_ref', '')  # optional CONS-* or AIDIAG-* ID

    if not reason or not message:
        return Response({'error': 'Reason and message are required.'}, status=status.HTTP_400_BAD_REQUEST)

    complaint = Complaint.objects.create(
        user_email=user_email,
        user_role=user_role,
        reason=reason,
        message=message,
        session_ref=session_ref or None
    )

    from .models import Activity
    Activity.objects.create(
        activity_type='complaint',
        message=f"New complaint received from {user_email}: {reason}"
    )
    return Response({
        'message': 'Complaint submitted successfully.',
        'complaint': {
            'id': complaint.id,
            'reason': complaint.reason,
            'message': complaint.message,
            'session_ref': complaint.session_ref or '',
            'status': complaint.status,
            'admin_response': '',
            'admin_responded_at': None,
            'created_at': complaint.created_at.isoformat(),
        }
    }, status=status.HTTP_201_CREATED)
