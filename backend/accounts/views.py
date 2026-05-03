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
                    'role': 'owner'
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
                    'role': 'vet'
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

    vets = Vet.objects.all()
    data = []
    for v in vets:
        # Determine schedule-based availability
        schedule_available = v.is_available
        sched = v.availability_schedule or {}
        day_sched = sched.get(day_name)
        if day_sched and isinstance(day_sched, dict):
            if not day_sched.get('active', True):
                schedule_available = False
            else:
                try:
                    sh, sm = map(int, day_sched.get('start', '00:00').split(':'))
                    eh, em = map(int, day_sched.get('end', '23:59').split(':'))
                    start_min = sh * 60 + sm
                    end_min   = eh * 60 + em
                    if not (start_min <= current_minutes <= end_min):
                        schedule_available = False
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
            'is_available': schedule_available,
            'phone': v.phone,
            'profile_photo': profile_photo_url,
            'headline': v.headline,
            'bio': v.bio,
            'consultation_fee': str(v.consultation_fee),
            'rating': v.rating,
            'review_count': v.review_count,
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
            'is_available': v.is_available,
            'phone': v.phone,
            'headline': v.headline,
            'bio': v.bio,
            'profile_photo': profile_photo_url,
            'consultation_fee': str(v.consultation_fee),
            'average_rating': v.rating,
            'review_count': v.review_count,
            'availability_schedule': v.availability_schedule or {},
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
            'is_available': v.is_available,
            'phone': v.phone,
            'license_number': v.license_number,
            'headline': v.headline,
            'bio': v.bio,
            'profile_photo': profile_photo_url,
            'consultation_fee': str(v.consultation_fee),
            'availability_schedule': v.availability_schedule or {},
            'todays_earnings': round(todays_earnings, 2),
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
        v.headline = request.data.get('headline', v.headline)
        v.bio = request.data.get('bio', v.bio)
        v.consultation_fee = request.data.get('consultation_fee', v.consultation_fee)
        
        if 'is_available' in request.data:
            v.is_available = request.data.get('is_available')
        
        # Handle profile photo upload (multipart)
        if 'profile_photo' in request.FILES:
            v.profile_photo = request.FILES['profile_photo']
        
        v.save()
        profile_photo_url = None
        if v.profile_photo:
            profile_photo_url = request.build_absolute_uri(v.profile_photo.url)
        return Response({'message': 'Profile updated', 'profile_photo': profile_photo_url})
    except Vet.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)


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


@api_view(['POST'])
def vet_reviews(request):
    """Pet owner submits a review for a vet."""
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
    
    data = [{
        'id': a.id,
        'user_email': a.user_email,
        'user_full_name': User.objects.filter(email=a.user_email).first().full_name if User.objects.filter(email=a.user_email).exists() else a.user_email,
        'vet_email': a.vet_email,
        'vet_full_name': Vet.objects.filter(email=a.vet_email).first().full_name if Vet.objects.filter(email=a.vet_email).exists() else a.vet_email,
        'pet_name': a.pet_name,
        'pet_type': a.pet_type,
        'appointment_type': a.appointment_type,
        'date': a.date,
        'time': a.time,
        'status': a.status,
        'condition': a.condition,
        'price': a.price,
        'prescription_diagnosis': a.prescription_diagnosis,
        'prescription_medications': a.prescription_medications,
        'prescription_notes': a.prescription_notes,
        'prescription_date': a.prescription_date,
        'created_at': a.created_at
    } for a in apps]
    return Response(data)

@api_view(['GET'])
def get_appointment(request, pk):
    try:
        a = Appointment.objects.get(pk=pk)
        return Response({
            'id': a.id,
            'user_email': a.user_email,
            'vet_email': a.vet_email,
            'vet_full_name': Vet.objects.filter(email=a.vet_email).first().full_name if Vet.objects.filter(email=a.vet_email).exists() else a.vet_email,
            'pet_name': a.pet_name,
            'date': a.date,
            'status': a.status,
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
        a.prescription_diagnosis = request.data.get('diagnosis', '')
        a.prescription_medications = request.data.get('medications', [])
        a.prescription_notes = request.data.get('notes', '')
        a.prescription_date = request.data.get('date', '')
        a.status = 'completed'
        a.save()
        return Response({'message': 'Prescription issued'})
    except Appointment.DoesNotExist:
        return Response(status=404)
        
