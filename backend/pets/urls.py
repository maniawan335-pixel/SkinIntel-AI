from django.urls import path
from .views import pet_list

urlpatterns = [
    path('pets/', pet_list, name='pet_list'),
]
