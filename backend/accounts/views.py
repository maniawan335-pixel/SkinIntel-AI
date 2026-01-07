from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .serializers import UserSerializer
from django.core.mail import send_mail
from django.conf import settings
import uuid
from django.utils import timezone
from datetime import timedelta

@api_view(['POST'])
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
def verify_email(request, token):
    from .models import User, Vet
    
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
def login(request):
    from django.contrib.auth.hashers import check_password
    from .models import User

    email = request.data.get('email')
    password = request.data.get('password')

    if not email or not password:
        return Response({'error': 'Please provide both email and password'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
        
        # Email verification temporarily disabled
        # if not user.is_email_verified:
        #     return Response({
        #         'error': 'Please verify your email before logging in. Check your inbox for the verification link.',
        #         'email_not_verified': True
        #     }, status=status.HTTP_403_FORBIDDEN)
        
        if check_password(password, user.password):
            return Response({
                'message': 'Login successful',
                'user': {
                    'email': user.email,
                    'full_name': user.full_name,
                    'phone': user.phone
                }
            }, status=status.HTTP_200_OK)
        else:
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
    except User.DoesNotExist:
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

@api_view(['POST'])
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
def vet_login(request):
    from django.contrib.auth.hashers import check_password
    from .models import Vet

    email = request.data.get('email')
    password = request.data.get('password')

    if not email or not password:
        return Response({'error': 'Please provide both email and password'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        vet = Vet.objects.get(email=email)
        
        # Email verification temporarily disabled
        # if not vet.is_email_verified:
        #     return Response({
        #         'error': 'Please verify your email before logging in. Check your inbox for the verification link.',
        #         'email_not_verified': True
        #     }, status=status.HTTP_403_FORBIDDEN)
        
        if check_password(password, vet.password):
            return Response({
                'message': 'Login successful',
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

