"""
Script to auto-verify existing users to prevent breaking their accounts
Run this once after adding email verification
"""
import os
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'fyp.settings')
django.setup()

from accounts.models import User, Vet

# Auto-verify all existing users
users = User.objects.all()
for user in users:
    if not user.is_email_verified:
        user.is_email_verified = True
        user.save()
        print(f"Auto-verified user: {user.email}")

# Auto-verify all existing vets
vets = Vet.objects.all()
for vet in vets:
    if not vet.is_email_verified:
        vet.is_email_verified = True
        vet.save()
        print(f"Auto-verified vet: {vet.email}")

print("\nAll existing users have been auto-verified!")
print("New signups will require email verification.")
