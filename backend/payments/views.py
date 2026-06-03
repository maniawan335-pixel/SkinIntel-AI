import time
import requests
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from decimal import Decimal

from .models import Booking, ConsultationRequest, Notification
from accounts.models import User, Vet, Appointment
from diagnosis.models import Diagnosis


# ─── Helpers ─────────────────────────────────────────────────────────────────

from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

def _broadcast_update(user_email, vet_email, action, consultation=None):
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
        
    payload = {
        'type': 'appointment_update',
        'message': {
            'action': action,
            'consultation_id': consultation.id if consultation else None,
            'consultation': _serialize_consultation(consultation) if consultation else None
        }
    }
    
    # Send to owner
    if user_email:
        owner_group = f"user_{user_email.replace('@', '_').replace('.', '_')}"
        async_to_sync(channel_layer.group_send)(owner_group, payload)
        
    # Send to vet
    if vet_email:
        vet_group = f"user_{vet_email.replace('@', '_').replace('.', '_')}"
        async_to_sync(channel_layer.group_send)(vet_group, payload)


def _notify_user(user, message, notif_type, consultation=None):
    """Create a Notification for a pet owner (User)."""
    Notification.objects.create(
        recipient_user=user,
        message=message,
        notification_type=notif_type,
        consultation=consultation
    )


def _notify_vet(vet, message, notif_type, consultation=None):
    """Create a Notification for a vet (Vet)."""
    Notification.objects.create(
        recipient_vet=vet,
        message=message,
        notification_type=notif_type,
        consultation=consultation
    )


def _serialize_consultation(c):
    return {
        'id': c.id,
        'session_id': c.session_id,
        'status': c.status,
        'pet_name': c.pet_name,
        'pet_type': c.pet_type,
        'pet_breed': c.pet_breed,
        'pet_age': c.pet_age,
        'pet_gender': c.pet_gender,
        'condition': c.condition,
        'total_amount': str(c.total_amount),
        'vet_share': str(c.vet_share),
        'admin_share': str(c.admin_share),
        'safepay_tracker': c.safepay_tracker,
        'pet_owner_name': c.pet_owner.full_name,
        'pet_owner_email': c.pet_owner.email,
        'vet_name': c.vet.full_name,
        'vet_email': c.vet.email,
        'appointment_id': c.appointment.id if c.appointment else None,
        'ai_diagnosis': {
            'id': c.ai_diagnosis.id,
            'diagnosis_id': c.ai_diagnosis.diagnosis_id,
            'disease': c.ai_diagnosis.predicted_disease,
            'confidence': c.ai_diagnosis.confidence,
        } if c.ai_diagnosis else None,
        'created_at': c.created_at.isoformat(),
        'updated_at': c.updated_at.isoformat(),
    }


# ─── Consultation Endpoints ───────────────────────────────────────────────────

@api_view(['POST'])
def request_consultation(request):
    """
    Pet Owner sends a consultation request to a Vet.
    Status → 'pending'. Vet gets notified.
    """
    data = request.data
    owner_email = request.user.email
    vet_email   = data.get('vet_email')
    pet_name    = data.get('pet_name', '')
    pet_type    = data.get('pet_type', '')
    pet_breed   = data.get('pet_breed', '')
    pet_age     = data.get('pet_age', '')
    pet_gender  = data.get('pet_gender', '')
    condition   = data.get('condition', '')
    owner = User.objects.filter(email=owner_email).first()
    vet   = Vet.objects.filter(email=vet_email).first()

    if not owner:
        return Response({'error': 'Pet owner not found'}, status=status.HTTP_404_NOT_FOUND)
    if not vet:
        return Response({'error': 'Vet not found'}, status=status.HTTP_404_NOT_FOUND)

    # Use vet's actual fee from database instead of frontend-provided price
    amount = Decimal(str(vet.consultation_fee or '1000'))

    # Attach AI diagnosis if provided
    ai_diagnosis_id = data.get('diagnosis_id')
    ai_diagnosis = None
    if ai_diagnosis_id:
        ai_diagnosis = Diagnosis.objects.filter(id=ai_diagnosis_id).first()

    consultation = ConsultationRequest.objects.create(
        pet_owner=owner,
        vet=vet,
        pet_name=pet_name,
        pet_type=pet_type,
        pet_breed=pet_breed,
        pet_age=pet_age,
        pet_gender=pet_gender,
        condition=condition,
        total_amount=amount,
        ai_diagnosis=ai_diagnosis,
        status='pending'
    )

    # Notify the vet
    _notify_vet(
        vet,
        f"New consultation request from {owner.full_name} for {pet_name}. Tap to review.",
        'request_received',
        consultation
    )

    _broadcast_update(owner.email, vet.email, 'request_consultation', consultation)

    return Response({
        'message': 'Consultation request sent successfully.',
        'consultation': _serialize_consultation(consultation)
    }, status=status.HTTP_201_CREATED)


@api_view(['PATCH'])
def accept_consultation(request, pk):
    """Vet accepts a consultation request. Owner gets notified."""
    try:
        consultation = ConsultationRequest.objects.get(pk=pk)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    consultation.status = 'accepted'
    consultation.save()

    _notify_user(
        consultation.pet_owner,
        f"Your consultation request has been accepted by Dr. {consultation.vet.full_name}. Please pay to confirm your session.",
        'request_accepted',
        consultation
    )

    _broadcast_update(consultation.pet_owner.email, consultation.vet.email, 'accept_consultation', consultation)

    return Response({
        'message': 'Consultation accepted.',
        'consultation': _serialize_consultation(consultation)
    })


@api_view(['PATCH'])
def reject_consultation(request, pk):
    """Vet rejects a consultation request. Owner gets notified."""
    try:
        consultation = ConsultationRequest.objects.get(pk=pk)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    consultation.status = 'rejected'
    consultation.save()

    _notify_user(
        consultation.pet_owner,
        f"Your consultation request was rejected by Dr. {consultation.vet.full_name}.",
        'request_rejected',
        consultation
    )

    _broadcast_update(consultation.pet_owner.email, consultation.vet.email, 'reject_consultation', consultation)

    return Response({
        'message': 'Consultation rejected.',
        'consultation': _serialize_consultation(consultation)
    })


@api_view(['PATCH'])
def cancel_consultation(request, pk):
    """Pet owner cancels their own consultation request before payment."""
    try:
        consultation = ConsultationRequest.objects.get(pk=pk)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    # Security check: only the owner can cancel
    if consultation.pet_owner.email != request.user.email:
        return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)

    prev_status = consultation.status

    if consultation.status not in ['pending', 'accepted', 'rejected']:
        return Response({'error': 'Cannot cancel a paid or completed consultation'}, status=status.HTTP_400_BAD_REQUEST)

    consultation.status = 'cancelled'
    consultation.save()

    if prev_status != 'rejected':
        _notify_vet(
            consultation.vet,
            f"The consultation request for {consultation.pet_name} has been cancelled by the owner.",
            'request_cancelled',
            consultation
        )

    _broadcast_update(consultation.pet_owner.email, consultation.vet.email, 'cancel_consultation', consultation)

    return Response({
        'message': 'Consultation cancelled.',
        'consultation': _serialize_consultation(consultation)
    })


@api_view(['PATCH'])
def complete_consultation(request, pk):
    """Mark session as completed. Status → 'completed'."""
    try:
        consultation = ConsultationRequest.objects.get(pk=pk)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    consultation.status = 'completed'
    consultation.save()

    if consultation.appointment:
        consultation.appointment.status = 'completed'
        consultation.appointment.save()

    # Notify owner if vet completed it, or vice versa
    # (Usually vet completes it)
    _notify_user(
        consultation.pet_owner,
        f"Your consultation with Dr. {consultation.vet.full_name} has been marked as completed. You can view it in your history.",
        'session_completed',
        consultation
    )

    _broadcast_update(consultation.pet_owner.email, consultation.vet.email, 'complete_consultation', consultation)

    return Response({
        'message': 'Consultation marked as completed.',
        'consultation': _serialize_consultation(consultation)
    })


@api_view(['PATCH'])
def start_consultation(request, pk):
    """Mark session as in_session when call starts."""
    try:
        consultation = ConsultationRequest.objects.get(pk=pk)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    consultation.status = 'in_session'
    consultation.save()

    if consultation.appointment:
        consultation.appointment.status = 'in_session'
        consultation.appointment.save()

    _broadcast_update(consultation.pet_owner.email, consultation.vet.email, 'start_consultation', consultation)

    return Response({
        'message': 'Consultation started.',
        'consultation': _serialize_consultation(consultation)
    })


@api_view(['GET'])
def get_consultations(request):
    """
    Get consultations for the logged-in user.
    Pass ?email=<email>&role=owner|vet
    """
    email = request.user.email
    role  = 'vet' if hasattr(request.user, 'license_number') else 'owner'
    status_filter = request.query_params.get('status')

    if role == 'owner':
        owner = User.objects.filter(email=email).first()
        if not owner:
            return Response({'error': 'Owner not found'}, status=status.HTTP_404_NOT_FOUND)
        qs = ConsultationRequest.objects.filter(pet_owner=owner).order_by('-created_at')
    else:
        vet = Vet.objects.filter(email=email).first()
        if not vet:
            return Response({'error': 'Vet not found'}, status=status.HTTP_404_NOT_FOUND)
        qs = ConsultationRequest.objects.filter(vet=vet).order_by('-created_at')

    if status_filter:
        qs = qs.filter(status=status_filter)

    return Response([_serialize_consultation(c) for c in qs])


# ─── Payment Endpoints ────────────────────────────────────────────────────────

@api_view(['POST'])
def create_payment(request):
    """
    Initialize Safepay payment.
    Requires consultation_id and consultation must be 'accepted'.
    Returns tracker + booking_id to frontend.
    """
    data = request.data
    consultation_id = data.get('consultation_id')

    if not consultation_id:
        return Response({'error': 'consultation_id is required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        consultation = ConsultationRequest.objects.get(pk=consultation_id)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    if consultation.status != 'accepted':
        return Response(
            {'error': f'Payment can only be initiated for accepted consultations. Current status: {consultation.status}'},
            status=status.HTTP_400_BAD_REQUEST
        )

    amount = float(consultation.total_amount)
    user = consultation.pet_owner
    vet  = consultation.vet

    # Create pending Appointment
    appointment = Appointment.objects.create(
        user_email=user.email,
        vet_email=vet.email,
        pet_name=consultation.pet_name,
        pet_type=consultation.pet_type or '',
        pet_breed=consultation.pet_breed or '',
        pet_age=consultation.pet_age or '',
        pet_gender=consultation.pet_gender or '',
        appointment_type='Video Consultation',
        date=str(consultation.created_at.date()),
        condition=consultation.condition or '',
        price=str(amount),
        status='pending'
    )
    consultation.appointment = appointment
    consultation.save()

    # Init Safepay
    init_url = f"{settings.SAFEPAY_SANDBOX_URL}/order/v1/init"
    headers = {
        'X-SFPY-API-KEY': settings.SAFEPAY_SECRET_KEY,
        'Content-Type': 'application/json'
    }
    payload = {
        "client": settings.SAFEPAY_PUBLIC_KEY,
        "amount": amount,
        "currency": "PKR",
        "environment": "sandbox"
    }

    try:
        response = requests.post(init_url, json=payload, headers=headers)
        response_data = response.json()

        status_info = response_data.get('status', {})
        if status_info.get('message') == 'success':
            tracker = response_data['data'].get('token') or response_data['data'].get('tracker')

            booking = Booking.objects.create(
                pet_owner=user,
                vet=vet,
                appointment=appointment,
                total_amount=Decimal(str(amount)),
                payment_status='pending',
                safepay_tracker=tracker
            )
            consultation.safepay_tracker = tracker
            consultation.save()

            return Response({
                'message': 'Payment initialized',
                'tracker': tracker,
                'booking_id': booking.id,
                'consultation_id': consultation.id
            })
        else:
            return Response(
                {'error': 'Failed to initialize Safepay transaction', 'details': response_data},
                status=status.HTTP_400_BAD_REQUEST
            )
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['POST'])
def execute_payment(request):
    """
    Execute payment (simulated for sandbox demo).
    On success → consultation status = 'paid', booking = 'held'.
    Notifies owner that session is ready.
    """
    data = request.data
    token           = data.get('token')
    booking_id      = data.get('booking_id')
    consultation_id = data.get('consultation_id')
    card_number     = data.get('card_number')

    if not token or not booking_id or not card_number:
        return Response({'error': 'Missing required payment details'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        booking = Booking.objects.get(id=booking_id, safepay_tracker=token)
    except Booking.DoesNotExist:
        return Response({'error': 'Invalid payment session'}, status=status.HTTP_404_NOT_FOUND)

    # Simulate Safepay processing (2 seconds)
    time.sleep(2)

    # Update Booking
    booking.payment_status = 'held'
    booking.save()

    # Update Appointment
    if booking.appointment:
        booking.appointment.status = 'confirmed'
        booking.appointment.save()

    # Update ConsultationRequest
    consultation = None
    if consultation_id:
        try:
            consultation = ConsultationRequest.objects.get(pk=consultation_id)
            consultation.status = 'paid'
            consultation.save()

            _notify_user(
                consultation.pet_owner,
                f"Payment confirmed! Your session with Dr. {consultation.vet.full_name} is now ready. Click 'Join Session'.",
                'session_ready',
                consultation
            )
            _notify_vet(
                consultation.vet,
                f"Payment received from {consultation.pet_owner.full_name} for {consultation.pet_name}. Session is now live.",
                'payment_received',
                consultation
            )
            _broadcast_update(consultation.pet_owner.email, consultation.vet.email, 'execute_payment', consultation)
            
            from accounts.models import Activity
            Activity.objects.create(
                activity_type='payment',
                message=f"Payment of PKR {consultation.total_amount} confirmed for Dr. {consultation.vet.full_name} by {consultation.pet_owner.full_name}"
            )
        except ConsultationRequest.DoesNotExist:
            pass

    return Response({
        'message': 'Payment executed successfully',
        'booking_id': booking.id,
        'appointment_id': booking.appointment.id if booking.appointment else None,
        'consultation_id': consultation.id if consultation else None,
        'total_amount': str(booking.total_amount),
        'status': 'held'
    })


@api_view(['GET'])
def verify_payment(request):
    """Verify payment via tracker (for redirect flow fallback)."""
    tracker = request.query_params.get('tracker')
    if not tracker:
        return Response({'error': 'Tracker is required'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        booking = Booking.objects.get(safepay_tracker=tracker)
    except Booking.DoesNotExist:
        return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)

    booking.payment_status = 'held'
    booking.save()

    if booking.appointment:
        booking.appointment.status = 'confirmed'
        booking.appointment.save()

    return Response({
        'message': 'Payment verified and held',
        'booking_id': booking.id,
        'total_amount': str(booking.total_amount),
        'vet_share': str(booking.vet_share),
        'admin_share': str(booking.admin_share)
    })


# ─── Admin Endpoints ──────────────────────────────────────────────────────────

@api_view(['GET'])
def get_admin_consultations(request):
    """Admin sees all consultations, filterable by status."""
    qs = ConsultationRequest.objects.all().order_by('-created_at')
    status_filter = request.query_params.get('status')
    if status_filter:
        qs = qs.filter(status=status_filter)
    return Response([_serialize_consultation(c) for c in qs])


@api_view(['PATCH'])
def admin_release_consultation(request, pk):
    """Admin releases payment to vet. Status → 'released'."""
    try:
        consultation = ConsultationRequest.objects.get(pk=pk)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    consultation.status = 'released'
    consultation.save()

    _notify_user(
        consultation.pet_owner,
        f"Payment of PKR {consultation.vet_share} has been released to Dr. {consultation.vet.full_name}.",
        'payment_released',
        consultation
    )

    # Also update linked Booking if exists
    try:
        booking = Booking.objects.get(safepay_tracker=consultation.safepay_tracker)
        booking.payment_status = 'released'
        booking.save()
    except Booking.DoesNotExist:
        pass

    return Response({'message': 'Payment released successfully.', 'consultation': _serialize_consultation(consultation)})


@api_view(['PATCH'])
def admin_dispute_consultation(request, pk):
    """Admin marks as disputed."""
    try:
        consultation = ConsultationRequest.objects.get(pk=pk)
    except ConsultationRequest.DoesNotExist:
        return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)

    consultation.status = 'disputed'
    consultation.save()

    return Response({'message': 'Consultation marked as disputed.', 'consultation': _serialize_consultation(consultation)})


@api_view(['GET'])
def get_admin_bookings(request):
    """(Legacy) Admin sees all bookings."""
    bookings = Booking.objects.all().order_by('-created_at')
    payment_status_filter = request.query_params.get('payment_status')
    if payment_status_filter:
        bookings = bookings.filter(payment_status=payment_status_filter)

    data = []
    for b in bookings:
        data.append({
            'id': b.id,
            'pet_owner': b.pet_owner.full_name,
            'vet': b.vet.full_name,
            'total_amount': str(b.total_amount),
            'vet_share': str(b.vet_share),
            'admin_share': str(b.admin_share),
            'payment_status': b.payment_status,
            'tracker': b.safepay_tracker,
            'created_at': b.created_at.isoformat(),
            'appointment_id': b.appointment.id if b.appointment else None
        })
    return Response(data)


@api_view(['PATCH'])
def release_payment(request, pk):
    try:
        booking = Booking.objects.get(pk=pk)
        booking.payment_status = 'released'
        booking.save()
        return Response({'message': 'Payment released successfully'})
    except Booking.DoesNotExist:
        return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['PATCH'])
def dispute_payment(request, pk):
    try:
        booking = Booking.objects.get(pk=pk)
        booking.payment_status = 'disputed'
        booking.save()
        return Response({'message': 'Payment marked as disputed'})
    except Booking.DoesNotExist:
        return Response({'error': 'Booking not found'}, status=status.HTTP_404_NOT_FOUND)


# ─── Notification Endpoints ───────────────────────────────────────────────────

@api_view(['GET'])
def get_notifications(request):
    """
    Get notifications for the logged-in user.
    Pass ?email=<email>&role=owner|vet
    """
    email = request.user.email
    role  = 'vet' if hasattr(request.user, 'license_number') else 'owner'

    if role == 'owner':
        user = User.objects.filter(email=email).first()
        if not user:
            return Response([])
        notifs = Notification.objects.filter(recipient_user=user).order_by('-created_at')[:30]
    else:
        vet = Vet.objects.filter(email=email).first()
        if not vet:
            return Response([])
        notifs = Notification.objects.filter(recipient_vet=vet).order_by('-created_at')[:30]

    data = [{
        'id': n.id,
        'message': n.message,
        'is_read': n.is_read,
        'notification_type': n.notification_type,
        'consultation_id': n.consultation.id if n.consultation else None,
        'created_at': n.created_at.isoformat()
    } for n in notifs]

    return Response(data)


@api_view(['PATCH'])
def mark_notification_read(request, pk):
    """Mark a notification as read."""
    try:
        notif = Notification.objects.get(pk=pk)
        notif.is_read = True
        notif.save()
        return Response({'message': 'Marked as read'})
    except Notification.DoesNotExist:
        return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
def get_unread_count(request):
    """Get unread notification count."""
    email = request.user.email
    role  = 'vet' if hasattr(request.user, 'license_number') else 'owner'

    if role == 'owner':
        user = User.objects.filter(email=email).first()
        count = Notification.objects.filter(recipient_user=user, is_read=False).count() if user else 0
    else:
        vet = Vet.objects.filter(email=email).first()
        count = Notification.objects.filter(recipient_vet=vet, is_read=False).count() if vet else 0

    return Response({'count': count})
