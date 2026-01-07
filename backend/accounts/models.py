from djongo import models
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

    def __str__(self):
        return self.email

class Vet(models.Model):
    full_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=15, unique=True)
    license_number = models.CharField(max_length=50)
    specialization = models.CharField(max_length=100)
    password = models.CharField(max_length=256)
    is_email_verified = models.BooleanField(default=False)
    verification_token = models.CharField(max_length=100, null=True, blank=True)
    token_created_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        # Hash password only when creating new user
        if not self.pk:
            self.password = make_password(self.password)
        super(Vet, self).save(*args, **kwargs)

    def __str__(self):
        return self.email
