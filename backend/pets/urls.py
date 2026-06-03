from django.urls import path
from .views import pet_list, get_pet_by_name

urlpatterns = [
    path('pets/', pet_list, name='pet_list'),
    path('pets/get-by-name/', get_pet_by_name, name='get_pet_by_name'),
]
