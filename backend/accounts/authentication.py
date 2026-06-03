from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed
from .models import User, Vet

class CustomJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        user_id = validated_token.get('user_id')
        role = validated_token.get('role')

        if not user_id:
            raise AuthenticationFailed('Invalid token payload', code='invalid_payload')

        # Allow Django superusers (admin) who don't have a specific role in their token
        if not role:
            from django.contrib.auth.models import User as AdminUser
            try:
                user = AdminUser.objects.get(id=user_id)
                return user
            except AdminUser.DoesNotExist:
                raise AuthenticationFailed('User not found', code='user_not_found')

        if role == 'owner':
            try:
                user = User.objects.get(id=user_id)
                # DRF requires request.user to have is_authenticated = True
                # We added this as a property on the model
                return user
            except User.DoesNotExist:
                raise AuthenticationFailed('User not found', code='user_not_found')
        elif role == 'vet':
            try:
                vet = Vet.objects.get(id=user_id)
                return vet
            except Vet.DoesNotExist:
                raise AuthenticationFailed('Vet not found', code='vet_not_found')

        raise AuthenticationFailed('Invalid role in token', code='invalid_role')
