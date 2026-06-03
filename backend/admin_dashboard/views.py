from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from accounts.models import Vet, User, Appointment
from pets.models import Pet

# Note: We use AllowAny here temporarily for simplicity, but in production
# these should use IsAuthenticated and check for admin status.

def safe_url(request, file_field):
    try:
        if file_field and hasattr(file_field, 'url'):
            return request.build_absolute_uri(file_field.url)
    except Exception:
        pass
    return None

@api_view(['GET'])
@permission_classes([AllowAny])
def dashboard_stats(request):
    from accounts.models import Complaint
    from payments.models import ConsultationRequest
    from django.db.models import Sum

    vets_count = Vet.objects.count()
    consultations_count = Appointment.objects.count()

    # Calculate pending vets (not approved and not rejected)
    pending_vets_count = Vet.objects.filter(is_approved=False, is_rejected=False).count()

    # Calculate open complaints
    open_complaints_count = Complaint.objects.filter(status='open').count()

    # Real system revenue: sum of admin_share (15%) from all completed consultations
    completed_crs = ConsultationRequest.objects.filter(status__in=['completed', 'released'])
    system_revenue = completed_crs.aggregate(total=Sum('admin_share'))['total'] or 0
    gross_revenue  = completed_crs.aggregate(total=Sum('total_amount'))['total'] or 0

    return Response({
        'totalVets': vets_count,
        'consultations': consultations_count,
        'revenue': float(system_revenue),           # system's 15% share
        'grossRevenue': float(gross_revenue),        # total consultation amount
        'pendingReview': pending_vets_count,
        'openComplaints': open_complaints_count
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def ai_feed(request):
    from diagnosis.models import Diagnosis
    # Fetch 20 latest diagnoses
    diagnoses = Diagnosis.objects.all().order_by('-created_at')[:20]
    data = []
    for d in diagnoses:
        data.append({
            'id': d.id,
            'pet': f"{d.pet_name} (AI)",
            'user': d.owner_email,
            'condition': d.predicted_disease,
            'confidence': int(d.confidence),
            'time': d.created_at.strftime('%Y-%m-%d %H:%M'),
            'status': d.status
        })
    return Response(data)

@api_view(['PATCH'])
@permission_classes([AllowAny])
def resolve_ai_diagnosis(request, pk):
    from diagnosis.models import Diagnosis
    try:
        d = Diagnosis.objects.get(id=pk)
        d.status = 'Resolved'
        d.save()
        return Response({'success': True})
    except Diagnosis.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_vets(request):
    vets = Vet.objects.all().order_by('-id')
    data = []
    for v in vets:
        data.append({
            'id': v.id,
            'name': v.full_name,
            'licenseNumber': v.license_number,
            'specialty': v.specialization,
            'status': v.account_status.capitalize() if v.account_status else 'Active',
            'isApproved': v.is_approved,
            'email': v.email,
            'phone': v.phone,
            'cnic': v.cnic_number,
            'experience': v.experience,
            'clinicName': v.clinic_name,
            'clinicAddress': v.clinic_address,
            'location': v.location,
            'headline': v.headline,
            'bio': v.bio,
            'fee': str(v.consultation_fee),
            'image': safe_url(request, v.profile_photo),
            # Verification Documents
            'license_document': safe_url(request, v.document_license),
            'degree_document': safe_url(request, v.document_degree),
            'cnic_document': safe_url(request, v.document_id),
            'other_documents': safe_url(request, v.document_other),
        })
    return Response(data)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_pending_vets(request):
    pending = Vet.objects.filter(is_approved=False, is_rejected=False).order_by('-id')
    data = []
    for v in pending:
        data.append({
            'id': v.id,
            'name': v.full_name,
            'specialty': v.specialization,
            'email': v.email,
            'document_license': safe_url(request, v.document_license),
            'document_degree': safe_url(request, v.document_degree),
            'document_id': safe_url(request, v.document_id),
            'document_other': safe_url(request, v.document_other),
            'experience': v.experience,
            'clinic_name': v.clinic_name,
            'cnic_number': v.cnic_number,
            'profile_photo': safe_url(request, v.profile_photo),
        })
    return Response(data)

@api_view(['PATCH'])
@permission_classes([AllowAny])
def update_vet_status(request, vet_id):
    try:
        vet = Vet.objects.get(id=vet_id)
        status = request.data.get('status')
        if status == 'Active':
            vet.is_available = True
            vet.account_status = 'active'
        elif status in ['Suspended', 'Deactivated']:
            vet.is_available = False
            vet.account_status = status.lower()
        elif status == 'Approve':
            vet.is_approved = True
            vet.is_rejected = False
            vet.is_available = True
            vet.account_status = 'active'
        elif status == 'Reject':
            vet.is_rejected = True
            vet.is_approved = False
            vet.rejection_reason = request.data.get('reason', 'Documents did not meet the requirements.')
        vet.save()
        
        # Real-time status update broadcast
        from channels.layers import get_channel_layer
        from asgiref.sync import async_to_sync
        channel_layer = get_channel_layer()
        if channel_layer:
            group_name = f"user_{vet.email.replace('@', '_').replace('.', '_')}"
            async_to_sync(channel_layer.group_send)(
                group_name,
                {
                    'type': 'appointment_update',
                    'message': {
                        'action': 'account_status_update',
                        'status': vet.account_status
                    }
                }
            )

        from accounts.models import Activity
        act_type = 'approve' if status == 'Approve' else 'suspend'
        Activity.objects.create(
            activity_type=act_type,
            message=f"Vet {vet.full_name} status updated to {status}"
        )
        
        return Response({'success': True})
    except Vet.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_owners(request):
    owners = User.objects.all().order_by('-id')
    data = []
    for o in owners:
        # Real pet count by owner email
        pets = Pet.objects.filter(owner_email=o.email)
        pets_list = []
        for p in pets:
            pets_list.append({
                'id': p.id,
                'name': p.name,
                'breed': p.breed,
                'age': p.age,
                'gender': p.gender,
                'pet_type': p.pet_type,
                'weight': p.weight or '—',
                'image': safe_url(request, p.image),
            })
        data.append({
            'id': o.id,
            'name': o.full_name,
            'email': o.email,
            'phone': o.phone or 'N/A',
            'petsCount': pets.count(),
            'pets': pets_list,
            'status': o.account_status.capitalize() if o.account_status else 'Active',
            'image': safe_url(request, o.profile_photo),
            'joinedAt': o.id,  # used as a proxy since there's no created_at on User
        })
    return Response(data)

@api_view(['PATCH'])
@permission_classes([AllowAny])
def update_owner_status(request, owner_id):
    try:
        owner = User.objects.get(id=owner_id)
        status = request.data.get('status')
        if status in ['Active', 'Suspended', 'Deactivated']:
            owner.account_status = status.lower()
            owner.save()
            
            # Real-time status update broadcast
            from channels.layers import get_channel_layer
            from asgiref.sync import async_to_sync
            channel_layer = get_channel_layer()
            if channel_layer:
                group_name = f"user_{owner.email.replace('@', '_').replace('.', '_')}"
                async_to_sync(channel_layer.group_send)(
                    group_name,
                    {
                        'type': 'appointment_update',
                        'message': {
                            'action': 'account_status_update',
                            'status': owner.account_status
                        }
                    }
                )

            from accounts.models import Activity
            Activity.objects.create(
                activity_type='suspend',
                message=f"Pet Owner {owner.full_name} account status changed to {status}"
            )
            
        return Response({'success': True})
    except User.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_consultations(request):
    from payments.models import ConsultationRequest
    reqs = ConsultationRequest.objects.all().order_by('-created_at')
    data = []
    for c in reqs:
        vet   = c.vet
        owner = c.pet_owner
        appt  = c.appointment
        data.append({
            'id':               c.id,
            'session_id':       c.session_id,
            'date':             c.created_at.strftime('%Y-%m-%d %H:%M'),
            'vet':              vet.full_name if vet else '—',
            'vet_email':        vet.email if vet else '—',
            'vet_phone':        vet.phone if vet else '—',
            'vet_specialization': vet.specialization if vet else '—',
            'owner':            owner.full_name if owner else '—',
            'pet_owner_email':  owner.email if owner else '—',
            'user_phone':       owner.phone if owner else '—',
            'pet':              c.pet_name,
            'pet_name':         c.pet_name,
            'pet_type':         c.pet_type,
            'pet_breed':        c.pet_breed,
            'pet_age':          c.pet_age,
            'pet_gender':       c.pet_gender,
            'condition':        c.condition,
            'status':           c.status.capitalize(),
            'total_amount':     str(c.total_amount),
            'vet_share':        str(c.vet_share),
            'admin_share':      str(c.admin_share),
            'safepay_tracker':  c.safepay_tracker,
            'is_vet_paid':      appt.is_vet_paid if appt else False,
            # Prescription (from linked Appointment)
            'prescription_diagnosis':    appt.prescription_diagnosis if appt else None,
            'prescription_medications':  appt.prescription_medications if appt else [],
            'prescription_notes':        appt.prescription_notes if appt else None,
            'prescription_date':         appt.prescription_date if appt else None,
        })
    # Fallback: if no ConsultationRequests exist, show Appointments
    if not data:
        for a in Appointment.objects.all().order_by('-created_at'):
            data.append({
                'id':           a.id,
                'session_id':   None,
                'date':         f"{a.date} {a.time}",
                'vet':          a.vet_email,
                'vet_email':    a.vet_email,
                'owner':        a.user_email,
                'pet_owner_email': a.user_email,
                'pet':          a.pet_name,
                'pet_name':     a.pet_name,
                'pet_type':     a.pet_type,
                'pet_breed':    a.pet_breed,
                'pet_age':      a.pet_age,
                'pet_gender':   a.pet_gender,
                'condition':    a.condition,
                'status':       a.status.capitalize(),
                'total_amount': a.price or '0',
                'is_vet_paid':  a.is_vet_paid,
                'prescription_diagnosis':   a.prescription_diagnosis,
                'prescription_medications': a.prescription_medications,
                'prescription_notes':       a.prescription_notes,
                'prescription_date':        a.prescription_date,
            })
    return Response(data)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_complaints(request):
    from accounts.models import Complaint
    complaints = Complaint.objects.all().order_by('-created_at')
    data = []
    for c in complaints:
        responses_data = []
        for r in c.responses.all().order_by('created_at'):
            responses_data.append({
                'id': r.id,
                'message': r.message,
                'created_at': r.created_at.strftime('%Y-%m-%d %H:%M'),
                'updated_at': r.updated_at.strftime('%Y-%m-%d %H:%M'),
            })
            
        data.append({
            'id': c.id,
            'date': c.created_at.strftime('%Y-%m-%d'),
            'submittedBy': f"{c.user_email} ({c.user_role})",
            'user_email': c.user_email,
            'subject': c.reason,
            'status': c.status,
            'message': c.message,
            'session_ref': c.session_ref or '—',
            'admin_response': c.admin_response or '', # Keep for compatibility if needed
            'admin_responded_at': c.admin_responded_at.strftime('%Y-%m-%d %H:%M') if c.admin_responded_at else None,
            'responses': responses_data,
        })
    return Response(data)

@api_view(['PATCH'])
@permission_classes([AllowAny])
def update_complaint_status(request, complaint_id):
    from accounts.models import Complaint
    try:
        complaint = Complaint.objects.get(id=complaint_id)
        status_val = request.data.get('status')
        if status_val:
            complaint.status = status_val.lower()
            complaint.save()
        return Response({'success': True})
    except Complaint.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)


@api_view(['POST'])
@permission_classes([AllowAny])
def respond_to_complaint(request, complaint_id):
    from accounts.models import Complaint, ComplaintResponse
    from django.utils import timezone
    from django.core.mail import send_mail
    from django.conf import settings
    try:
        complaint = Complaint.objects.get(id=complaint_id)
        response_text = request.data.get('admin_response', '').strip()
        new_status = request.data.get('status', complaint.status)
        
        if not response_text:
            return Response({'error': 'message is required.'}, status=400)
            
        # Create new response record
        response_obj = ComplaintResponse.objects.create(
            complaint=complaint,
            message=response_text
        )
        
        # Update complaint status and legacy response field
        complaint.admin_response = response_text
        complaint.admin_responded_at = timezone.now()
        complaint.status = new_status
        complaint.save()

        from accounts.models import Activity
        Activity.objects.create(
            activity_type='complaint',
            message=f"Admin responded to complaint #{complaint.id} from {complaint.user.email}"
        )
        
        # Send email notification to user
        email_subject = f"Response to your complaint: {complaint.reason}"
        email_body = f"""
Hello,

An admin has responded to your recent complaint regarding "{complaint.reason}".

Response:
{response_text}

The current status of your complaint is now: {new_status.capitalize()}.

To view the full conversation, please log in to your SkinIntel Dashboard and visit the Support Center.

Best regards,
SkinIntel Support Team
"""
        try:
            send_mail(
                email_subject,
                email_body,
                settings.EMAIL_HOST_USER,
                [complaint.user_email],
                fail_silently=True,
            )
        except Exception as e:
            print(f"Failed to send complaint response email: {e}")
        
        return Response({
            'success': True, 
            'response': {
                'id': response_obj.id,
                'message': response_obj.message,
                'created_at': response_obj.created_at.strftime('%Y-%m-%d %H:%M'),
            },
            'status': complaint.status
        })
    except Complaint.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

@api_view(['PATCH', 'DELETE'])
@permission_classes([AllowAny])
def manage_complaint_response(request, response_id):
    from accounts.models import ComplaintResponse
    try:
        response_obj = ComplaintResponse.objects.get(id=response_id)
        
        if request.method == 'PATCH':
            message = request.data.get('message', '').strip()
            if not message:
                return Response({'error': 'message is required'}, status=400)
            response_obj.message = message
            response_obj.save()
            return Response({'success': True, 'message': response_obj.message})
            
        elif request.method == 'DELETE':
            response_obj.delete()
            return Response({'success': True})
            
    except ComplaintResponse.DoesNotExist:
        return Response({'error': 'Response not found'}, status=404)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_payments(request):
    from accounts.models import Appointment, Vet
    from payments.models import ConsultationRequest
    
    # We want to list all unpaid completed consultations
    unpaid_appts = Appointment.objects.filter(status='completed', is_vet_paid=False).order_by('-created_at')
    
    data = []
    for a in unpaid_appts:
        # Check if there's a linked ConsultationRequest to get accurate vet_share
        cr = ConsultationRequest.objects.filter(appointment=a).first()
        
        if cr and cr.vet_share:
            vet_share = str(cr.vet_share)
        else:
            try:
                # Assuming price is a string like "1000.00"
                vet_share = str(round(float(a.price) * 0.85, 2)) if a.price else "0.00"
            except ValueError:
                vet_share = "0.00"
                
        # Get Vet info
        vet = Vet.objects.filter(email=a.vet_email).first()
        
        data.append({
            'id': a.id, # We will use Appointment ID as payment_id
            'sessionDate': a.date,
            'vet': vet.full_name if vet else a.vet_email,
            'vet_email': a.vet_email,
            'amount': vet_share,
            'status': 'Unpaid',
            'bank_name': vet.bank_name if vet else '—',
            'account_number': vet.account_number if vet else '—',
            'pet': a.pet_name
        })
        
    return Response(data)

@api_view(['PATCH'])
@permission_classes([AllowAny])
def pay_vet(request, payment_id):
    from accounts.models import Appointment
    try:
        appt = Appointment.objects.get(id=payment_id)
        appt.is_vet_paid = True
        appt.save()
        return Response({'success': True})
    except Appointment.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_paid_payments(request):
    """Admin: list all completed vet payouts (is_vet_paid=True)."""
    from accounts.models import Appointment, Vet
    from payments.models import ConsultationRequest

    paid_appts = Appointment.objects.filter(status='completed', is_vet_paid=True).order_by('-created_at')
    data = []
    for a in paid_appts:
        cr = ConsultationRequest.objects.filter(appointment=a).first()
        if cr and cr.vet_share:
            vet_share = str(cr.vet_share)
        else:
            try:
                vet_share = str(round(float(a.price) * 0.85, 2)) if a.price else '0.00'
            except (ValueError, TypeError):
                vet_share = '0.00'

        vet = Vet.objects.filter(email=a.vet_email).first()
        data.append({
            'id': a.id,
            'sessionDate': a.date,
            'vet': vet.full_name if vet else a.vet_email,
            'vet_email': a.vet_email,
            'amount': vet_share,
            'status': 'Paid',
            'bank_name': vet.bank_name if vet else '—',
            'account_number': vet.account_number if vet else '—',
            'pet': a.pet_name,
        })
    return Response(data)

@api_view(['POST'])
@permission_classes([AllowAny])
def bulk_pay(request):
    from accounts.models import Appointment
    Appointment.objects.filter(status='completed', is_vet_paid=False).update(is_vet_paid=True)
    return Response({'success': True})

@api_view(['GET'])
@permission_classes([AllowAny])
def get_activities(request):
    from accounts.models import Activity
    # Show only 15 latest messages
    activities = Activity.objects.all().order_by('-created_at')[:15]
    data = []
    colors = {
        'approve': {'bg': '#f0fdf4', 'icon': '#16a34a'},   # Green
        'suspend': {'bg': '#fef2f2', 'icon': '#dc2626'},   # Red
        'register': {'bg': '#eff6ff', 'icon': '#2563eb'},  # Blue
        'complaint': {'bg': '#fff7ed', 'icon': '#ea580c'}, # Orange
        'payment': {'bg': '#f0fdf4', 'icon': '#16a34a'},   # Green (Success)
        'other': {'bg': '#f1f5f9', 'icon': '#64748b'},     # Slate
    }
    for a in activities:
        color = colors.get(a.activity_type, colors['other'])
        data.append({
            'id': a.id,
            'type': a.activity_type,
            'message': a.message,
            'time': a.created_at.strftime('%Y-%m-%d %H:%M'),
            'bgColor': color['bg'],
            'iconColor': color['icon']
        })
    return Response(data)

@api_view(['GET', 'PUT'])
@permission_classes([AllowAny])
def system_settings(request):
    # Mock settings
    return Response({
        'commissionRate': 15,
        'consultationFee': 30,
        'maintenanceMode': False,
        'emailNotifications': True
    })

@api_view(['GET'])
@permission_classes([AllowAny])
def system_logs(request):
    # Mock logs
    return Response([
        { 'id': 1, 'time': '10:45:12 AM', 'action': 'AUTH_LOGIN', 'detail': 'Admin logged in successfully', 'severity': 'info' },
        { 'id': 2, 'time': '11:02:33 AM', 'action': 'VET_UPDATE', 'detail': 'Vet Dr. Smith status changed to Active', 'severity': 'info' },
    ])
from django.db.models import Q

@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def manage_broadcasts(request):
    from accounts.models import Broadcast
    from accounts.serializers import BroadcastSerializer
    
    if request.method == 'GET':
        target = request.query_params.get('target')
        if target:
            broadcasts = Broadcast.objects.filter(Q(target=target) | Q(target='all')).order_by('-created_at')
        else:
            broadcasts = Broadcast.objects.all().order_by('-created_at')
        serializer = BroadcastSerializer(broadcasts, many=True)
        return Response(serializer.data)
        
    elif request.method == 'POST':
        serializer = BroadcastSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=201)
        return Response(serializer.errors, status=400)
