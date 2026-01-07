from django.urls import path
from .views import predict_disease, get_diagnoses

urlpatterns = [
    path('predict/', predict_disease, name='predict_disease'),
    path('history/', get_diagnoses, name='get_diagnoses'),
]
