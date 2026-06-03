from django.urls import path
from .views import (
    signup, login, vet_signup, vet_login, verify_email, 
    get_all_vets, get_vet_public_profile, get_vet_profile_auth, update_vet_profile,
    book_appointment, get_appointments, get_appointment,
    update_appointment_status, issue_prescription,
    get_agora_token,
    save_vet_schedule, get_vet_earnings, vet_reviews, get_vet_reviews_public,
    update_owner_profile, submit_complaint, my_complaints, vet_payment_account
)

urlpatterns = [
    path('complaint/', submit_complaint, name='submit_complaint'),
    path('complaints/mine/', my_complaints, name='my_complaints'),
    path('signup/', signup, name='signup'),
    path('login/', login, name='login'),
    path('vet/signup/', vet_signup, name='vet_signup'),
    path('vet/login/', vet_login, name='vet_login'),
    path('verify-email/<str:token>/', verify_email, name='verify_email'),
    path('vets/', get_all_vets, name='get_all_vets'),
    path('vet/profile/me/', get_vet_profile_auth, name='get_vet_profile_auth'),
    path('vet/profile/update/', update_vet_profile, name='update_vet_profile'),
    path('vet/profile/<str:email>/', get_vet_public_profile, name='get_vet_public_profile'),
    path('vet/schedule/', save_vet_schedule, name='save_vet_schedule'),
    path('vet/earnings/', get_vet_earnings, name='get_vet_earnings'),
    path('vet/reviews/', vet_reviews, name='vet_reviews'),
    path('vet/reviews/public/', get_vet_reviews_public, name='get_vet_reviews_public'),
    path('appointments/book/', book_appointment, name='book_appointment'),
    path('appointments/', get_appointments, name='get_appointments'),
    path('appointments/<int:pk>/', get_appointment, name='get_appointment'),
    path('appointments/<int:pk>/status/', update_appointment_status, name='update_appointment_status'),
    path('appointments/<int:pk>/prescription/', issue_prescription, name='issue_prescription'),
    path('agora/token/', get_agora_token, name='get_agora_token'),
    path('profile/', update_owner_profile, name='update_owner_profile'),
    path('profile', update_owner_profile),
    path('vet/payment-account/', vet_payment_account, name='vet_payment_account'),
]

