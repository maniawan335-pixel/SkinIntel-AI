from django.urls import path
from . import views

urlpatterns = [
    # ── Consultation lifecycle ──────────────────────────────────────
    path('consultation/request/',              views.request_consultation,      name='request_consultation'),
    path('consultation/<int:pk>/accept/',      views.accept_consultation,       name='accept_consultation'),
    path('consultation/<int:pk>/reject/',      views.reject_consultation,       name='reject_consultation'),
    path('consultation/<int:pk>/cancel/',      views.cancel_consultation,       name='cancel_consultation'),
    path('consultation/<int:pk>/start/',       views.start_consultation,        name='start_consultation'),
    path('consultation/<int:pk>/complete/',    views.complete_consultation,     name='complete_consultation'),
    path('consultations/',                     views.get_consultations,         name='get_consultations'),

    # ── Payment ────────────────────────────────────────────────────
    path('payment/create/',                    views.create_payment,            name='create_payment'),
    path('payment/execute/',                   views.execute_payment,           name='execute_payment'),
    path('payment/verify/',                    views.verify_payment,            name='verify_payment'),

    # ── Admin consultations ────────────────────────────────────────
    path('admin/consultations/',                      views.get_admin_consultations,      name='get_admin_consultations'),
    path('admin/consultation/<int:pk>/release/',      views.admin_release_consultation,   name='admin_release_consultation'),
    path('admin/consultation/<int:pk>/dispute/',      views.admin_dispute_consultation,   name='admin_dispute_consultation'),

    # ── Admin bookings (legacy) ────────────────────────────────────
    path('admin/bookings/',                    views.get_admin_bookings,        name='get_admin_bookings'),
    path('admin/bookings/<int:pk>/release/',   views.release_payment,           name='release_payment'),
    path('admin/bookings/<int:pk>/dispute/',   views.dispute_payment,           name='dispute_payment'),

    # ── Notifications ───────────────────────────────────────────────
    path('notifications/',                     views.get_notifications,         name='get_notifications'),
    path('notifications/<int:pk>/read/',       views.mark_notification_read,    name='mark_notification_read'),
    path('notifications/unread-count/',        views.get_unread_count,          name='get_unread_count'),
]
