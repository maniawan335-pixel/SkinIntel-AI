from django.db import models
from django.contrib.auth.hashers import make_password
from django.utils import timezone

class User(models.Model):
    full_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15, unique=True, null=True, blank=True)
    password = models.CharField(max_length=256)
    is_email_verified = models.BooleanField(default=False)
    verification_token = models.CharField(max_length=100, null=True, blank=True)
    token_created_at = models.DateTimeField(null=True, blank=True)
    profile_photo = models.ImageField(upload_to='user_profiles/', null=True, blank=True)
    location = models.CharField(max_length=255, null=True, blank=True)
    account_status = models.CharField(max_length=20, default='active')  # 'active', 'suspended', 'deactivated'

    def save(self, *args, **kwargs):
        # Hash password only when creating new user
        if not self.pk:
            self.password = make_password(self.password)
        super(User, self).save(*args, **kwargs)

    @property
    def is_authenticated(self):
        return True

    def __str__(self):
        return self.email

class Vet(models.Model):
    full_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15, unique=True)
    cnic_number = models.CharField(max_length=15, unique=True, null=True, blank=True)
    license_number = models.CharField(max_length=50)
    specialization = models.CharField(max_length=100)
    experience = models.CharField(max_length=50, null=True, blank=True)
    clinic_name = models.CharField(max_length=100, null=True, blank=True)
    clinic_address = models.TextField(null=True, blank=True)
    location = models.CharField(max_length=255, null=True, blank=True)
    is_available = models.BooleanField(default=True)
    password = models.CharField(max_length=256)
    is_email_verified = models.BooleanField(default=False)
    is_approved = models.BooleanField(default=False)
    is_rejected = models.BooleanField(default=False)
    rejection_reason = models.TextField(null=True, blank=True)
    account_status = models.CharField(max_length=20, default='active')  # 'active', 'suspended', 'deactivated'
    
    # Verification Documents
    document_license = models.FileField(upload_to='vet_docs/licenses/', null=True, blank=True)
    document_degree = models.FileField(upload_to='vet_docs/degrees/', null=True, blank=True)
    document_id = models.FileField(upload_to='vet_docs/ids/', null=True, blank=True)
    document_other = models.FileField(upload_to='vet_docs/other/', null=True, blank=True)

    verification_token = models.CharField(max_length=100, null=True, blank=True)
    token_created_at = models.DateTimeField(null=True, blank=True)
    
    # Fiverr-style Profile Fields
    headline = models.CharField(max_length=255, null=True, blank=True)
    bio = models.TextField(null=True, blank=True)
    profile_photo = models.ImageField(upload_to='vet_profiles/', null=True, blank=True)
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=1000.00)
    
    # Financial & Payout Fields
    bank_name = models.CharField(max_length=100, null=True, blank=True)
    account_number = models.CharField(max_length=100, null=True, blank=True)
    
    # Extra fields
    availability_schedule = models.JSONField(default=dict, blank=True)

    def save(self, *args, **kwargs):
        # Hash password only when creating new user
        if not self.pk:
            self.password = make_password(self.password)
        super(Vet, self).save(*args, **kwargs)

    @property
    def is_authenticated(self):
        return True

    def __str__(self):
        return self.email

    @property
    def review_count(self):
        return Review.objects.filter(vet_email=self.email).count()

    @property
    def rating(self):
        reviews = Review.objects.filter(vet_email=self.email)
        if not reviews.exists():
            return 5.0
        avg = reviews.aggregate(models.Avg('rating'))['rating__avg']
        return round(float(avg), 1) if avg else 5.0


class Review(models.Model):
    """Pet-owner review for a specific vet after a completed consultation."""
    vet_email = models.CharField(max_length=255)
    owner_email = models.CharField(max_length=255)
    owner_name = models.CharField(max_length=255)
    appointment_id = models.IntegerField(unique=True)  # one review per appointment
    rating = models.IntegerField()  # 1-5
    review_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.owner_email} → {self.vet_email} ({self.rating}★)"

class Appointment(models.Model):
    user_email = models.EmailField()
    vet_email = models.EmailField()
    pet_name = models.CharField(max_length=100)
    pet_type = models.CharField(max_length=100, blank=True, null=True)
    pet_breed = models.CharField(max_length=100, blank=True, null=True)
    pet_age = models.CharField(max_length=50, blank=True, null=True)
    pet_gender = models.CharField(max_length=20, blank=True, null=True)
    appointment_type = models.CharField(max_length=50) # 'Video Consultation' or 'Clinic Visit'
    date = models.CharField(max_length=100)
    time = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=20, default='pending') # 'pending', 'confirmed', 'rejected', 'completed'
    price = models.CharField(max_length=20, blank=True, null=True)
    condition = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # Financial & Payout Fields
    is_vet_paid = models.BooleanField(default=False)
    
    # Prescription Data
    prescription_diagnosis = models.TextField(blank=True, null=True)
    prescription_medications = models.JSONField(blank=True, default=list)
    prescription_notes = models.TextField(blank=True, null=True)
    prescription_date = models.CharField(max_length=100, blank=True, null=True)
    
    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.pet_name} - {self.vet_email} ({self.status})"

class Complaint(models.Model):
    user_email = models.EmailField()
    user_role = models.CharField(max_length=20)  # 'vet' or 'owner'
    reason = models.CharField(max_length=255)
    message = models.TextField()
    session_ref = models.CharField(max_length=40, blank=True, null=True)
    status = models.CharField(max_length=20, default='open')  # 'open', 'resolved', 'closed'
    # Legacy single-response fields (kept for backward compat)
    admin_response = models.TextField(blank=True, null=True)
    admin_responded_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user_email} - {self.status}"


class ComplaintResponse(models.Model):
    """Allows admins to post multiple responses to a single complaint."""
    complaint = models.ForeignKey(Complaint, on_delete=models.CASCADE, related_name='responses')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Response #{self.id} for Complaint #{self.complaint_id}"

class Broadcast(models.Model):
    TARGET_CHOICES = [
        ('all', 'Everyone'),
        ('vet', 'Veterinarians'),
        ('owner', 'Pet Owners'),
    ]
    target = models.CharField(max_length=10, choices=TARGET_CHOICES, default='all')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.target} - {self.created_at}"

class Activity(models.Model):
    ACTIVITY_TYPES = [
        ('approve', 'Approval'),
        ('suspend', 'Suspension'),
        ('register', 'Registration'),
        ('complaint', 'Complaint'),
        ('payment', 'Payment'),
        ('other', 'Other'),
    ]
    activity_type = models.CharField(max_length=20, choices=ACTIVITY_TYPES, default='other')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.activity_type} - {self.created_at}"
