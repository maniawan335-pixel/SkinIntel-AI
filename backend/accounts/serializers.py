from rest_framework import serializers
from .models import User, Vet

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['full_name', 'email', 'phone', 'password']
        extra_kwargs = {'password': {'write_only': True}}

class VetSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vet
        fields = ['full_name', 'email', 'phone', 'license_number', 'specialization', 'password']
        extra_kwargs = {'password': {'write_only': True}}
