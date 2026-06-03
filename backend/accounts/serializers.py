from django.db.models import Avg
from rest_framework import serializers
from .models import User, Vet, Appointment, Review, Broadcast

class BroadcastSerializer(serializers.ModelSerializer):
    class Meta:
        model = Broadcast
        fields = '__all__'

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['full_name', 'email', 'phone', 'password']
        extra_kwargs = {'password': {'write_only': True}}

class VetSerializer(serializers.ModelSerializer):
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Vet
        fields = [
            'id', 'full_name', 'email', 'phone', 'cnic_number', 'license_number', 
            'specialization', 'experience', 'clinic_name', 'clinic_address', 'location', 
            'is_available', 'password', 'headline', 'bio', 'profile_photo', 
            'consultation_fee', 'average_rating', 'review_count',
            'document_license', 'document_degree', 'document_id', 'document_other'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'id': {'read_only': True}
        }

    def get_average_rating(self, obj):
        reviews = Review.objects.filter(vet_email=obj.email)
        if not reviews.exists():
            return 0
        return reviews.aggregate(Avg('rating'))['rating__avg']

    def get_review_count(self, obj):
        return Review.objects.filter(vet_email=obj.email).count()

class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = '__all__'

class AppointmentSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    vet_name = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = '__all__'

    def get_user_name(self, obj):
        try:
            user = User.objects.get(email=obj.user_email)
            return user.full_name
        except User.DoesNotExist:
            return obj.user_email

    def get_vet_name(self, obj):
        try:
            vet = Vet.objects.get(email=obj.vet_email)
            return vet.full_name
        except Vet.DoesNotExist:
            return obj.vet_email
