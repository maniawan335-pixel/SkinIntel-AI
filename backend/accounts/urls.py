from django.urls import path
from .views import signup, login, vet_signup, vet_login, verify_email

urlpatterns = [
    path('signup/', signup, name='signup'),
    path('login/', login, name='login'),
    path('vet/signup/', vet_signup, name='vet_signup'),
    path('vet/login/', vet_login, name='vet_login'),
    path('verify-email/<str:token>/', verify_email, name='verify_email'),
]

