from django.db import models
from accounts.models import User, Vet, Appointment
from decimal import Decimal
import random
import string


class Booking(models.Model):
    PAYMENT_STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('held', 'Held'),
        ('in_session', 'In Session'),
        ('completed', 'Completed'),
        ('released', 'Released'),
        ('disputed', 'Disputed'),
    )

    pet_owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bookings')
    vet = models.ForeignKey(Vet, on_delete=models.CASCADE, related_name='bookings')
    appointment = models.OneToOneField(Appointment, on_delete=models.SET_NULL, null=True, blank=True, related_name='booking')

    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    vet_share = models.DecimalField(max_digits=10, decimal_places=2, editable=False, default=Decimal('0.00'))
    admin_share = models.DecimalField(max_digits=10, decimal_places=2, editable=False, default=Decimal('0.00'))

    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default='pending')
    safepay_tracker = models.CharField(max_length=255, blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if self.total_amount:
            amount_decimal = Decimal(str(self.total_amount))
            self.vet_share = amount_decimal * Decimal('0.85')
            self.admin_share = amount_decimal * Decimal('0.15')
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Booking {self.id} - {self.pet_owner.email} ({self.payment_status})"


class ConsultationRequest(models.Model):
    STATUS_CHOICES = (
        ('pending',     'Pending'),
        ('accepted',    'Accepted'),
        ('rejected',    'Rejected'),
        ('paid',        'Paid'),
        ('in_session',  'In Session'),
        ('completed',   'Completed'),
        ('disputed',    'Disputed'),
        ('released',    'Released'),
    )

    pet_owner   = models.ForeignKey(User, on_delete=models.CASCADE, related_name='consultation_requests')
    vet         = models.ForeignKey(Vet,  on_delete=models.CASCADE, related_name='consultation_requests')
    pet_name    = models.CharField(max_length=100)
    pet_type    = models.CharField(max_length=100, blank=True, null=True)
    pet_breed   = models.CharField(max_length=100, blank=True, null=True)
    pet_age     = models.CharField(max_length=50, blank=True, null=True)
    pet_gender  = models.CharField(max_length=20, blank=True, null=True)
    condition   = models.TextField(blank=True, null=True)
    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    session_id  = models.CharField(max_length=30, unique=True, blank=True, null=True)

    total_amount  = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    vet_share     = models.DecimalField(max_digits=10, decimal_places=2, editable=False, default=Decimal('0.00'))
    admin_share   = models.DecimalField(max_digits=10, decimal_places=2, editable=False, default=Decimal('0.00'))

    safepay_tracker = models.CharField(max_length=255, blank=True, null=True)

    # Attach AI Diagnosis
    ai_diagnosis = models.ForeignKey(
        'diagnosis.Diagnosis', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='consultations'
    )

    # Link to Appointment once created
    appointment = models.OneToOneField(
        Appointment, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='consultation_request'
    )

    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if self.total_amount:
            amount_decimal = Decimal(str(self.total_amount))
            self.vet_share  = amount_decimal * Decimal('0.85')
            self.admin_share = amount_decimal * Decimal('0.15')
        # Auto-generate session_id on first save
        if not self.session_id:
            suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
            vet_part = f'V{self.vet_id}' if self.vet_id else 'V0'
            owner_part = f'O{self.pet_owner_id}' if self.pet_owner_id else 'O0'
            self.session_id = f'CONS-{vet_part}-{owner_part}-{suffix}'
        super().save(*args, **kwargs)

    def __str__(self):
        return f"ConsultationRequest {self.id} - {self.pet_owner.email} → {self.vet.email} [{self.status}]"


class Notification(models.Model):
    TYPE_CHOICES = (
        ('request_received', 'Request Received'),
        ('request_accepted', 'Request Accepted'),
        ('request_rejected', 'Request Rejected'),
        ('payment_received', 'Payment Received'),
        ('session_ready',    'Session Ready'),
        ('payment_released', 'Payment Released'),
    )

    # recipient can be either a User (owner) or a Vet — we store both with nullable FKs
    recipient_user = models.ForeignKey(
        User, on_delete=models.CASCADE,
        null=True, blank=True, related_name='notifications'
    )
    recipient_vet  = models.ForeignKey(
        Vet,  on_delete=models.CASCADE,
        null=True, blank=True, related_name='notifications'
    )

    message           = models.TextField()
    is_read           = models.BooleanField(default=False)
    notification_type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='request_received')
    consultation      = models.ForeignKey(
        ConsultationRequest, on_delete=models.CASCADE,
        null=True, blank=True, related_name='notifications'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Notification → {self.message[:50]}"
