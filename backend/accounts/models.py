from django.db import models
from django.contrib.auth.hashers import make_password
from django.utils import timezone

class User(models.Model):
    full_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15, unique=True)
    password = models.CharField(max_length=256)
    is_email_verified = models.BooleanField(default=False)
    verification_token = models.CharField(max_length=100, null=True, blank=True)
    token_created_at = models.DateTimeField(null=True, blank=True)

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
    license_number = models.CharField(max_length=50)
    specialization = models.CharField(max_length=100)
    experience = models.CharField(max_length=50, null=True, blank=True)
    clinic_name = models.CharField(max_length=100, null=True, blank=True)
    clinic_address = models.TextField(null=True, blank=True)
    is_available = models.BooleanField(default=True)
    password = models.CharField(max_length=256)
    is_email_verified = models.BooleanField(default=False)
    verification_token = models.CharField(max_length=100, null=True, blank=True)
    token_created_at = models.DateTimeField(null=True, blank=True)
    
    # Fiverr-style Profile Fields
    headline = models.CharField(max_length=255, null=True, blank=True)
    bio = models.TextField(null=True, blank=True)
    profile_photo = models.ImageField(upload_to='vet_profiles/', null=True, blank=True)
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=1000.00)
    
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
    appointment_type = models.CharField(max_length=50) # 'Video Consultation' or 'Clinic Visit'
    date = models.CharField(max_length=100)
    time = models.CharField(max_length=50, blank=True, null=True)
    status = models.CharField(max_length=20, default='pending') # 'pending', 'confirmed', 'rejected', 'completed'
    price = models.CharField(max_length=20, blank=True, null=True)
    condition = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # Prescription Data
    prescription_diagnosis = models.TextField(blank=True, null=True)
    prescription_medications = models.JSONField(blank=True, default=list)
    prescription_notes = models.TextField(blank=True, null=True)
    prescription_date = models.CharField(max_length=100, blank=True, null=True)
    
    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.pet_name} - {self.vet_email} ({self.status})"
