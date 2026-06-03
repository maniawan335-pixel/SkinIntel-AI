from django.urls import path
from . import views

urlpatterns = [
    path('dashboard-stats/', views.dashboard_stats, name='dashboard-stats'),
    path('ai-feed/', views.ai_feed, name='ai-feed'),
    path('ai-feed/<int:pk>/resolve/', views.resolve_ai_diagnosis, name='resolve-ai-diagnosis'),
    path('vets/', views.get_vets, name='get-vets'),
    path('vets/pending/', views.get_pending_vets, name='get-pending-vets'),
    path('vets/<int:vet_id>/status/', views.update_vet_status, name='update-vet-status'),
    path('owners/', views.get_owners, name='get-owners'),
    path('owners/<int:owner_id>/status/', views.update_owner_status, name='update-owner-status'),
    path('consultations/', views.get_consultations, name='get-consultations'),
    path('complaints/', views.get_complaints, name='get-complaints'),
    path('complaints/<int:complaint_id>/status/', views.update_complaint_status, name='update-complaint-status'),
    path('complaints/<int:complaint_id>/respond/', views.respond_to_complaint, name='respond-to-complaint'),
    path('complaints/responses/<int:response_id>/', views.manage_complaint_response, name='manage-complaint-response'),
    path('payments/', views.get_payments, name='get-payments'),
    path('payments/paid/', views.get_paid_payments, name='get-paid-payments'),
    path('payments/<int:payment_id>/pay/', views.pay_vet, name='pay-vet'),
    path('payments/bulk-pay/', views.bulk_pay, name='bulk-pay'),
    path('activities/', views.get_activities, name='get-activities'),
    path('settings/', views.system_settings, name='system-settings'),
    path('logs/', views.system_logs, name='system-logs'),
    path('broadcasts/', views.manage_broadcasts, name='manage-broadcasts'),
]
