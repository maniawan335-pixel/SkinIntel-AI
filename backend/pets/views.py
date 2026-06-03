from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework import status
from .models import Pet
from .serializers import PetSerializer

@api_view(['GET', 'POST'])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def pet_list(request):
    if request.method == 'GET':
        email = request.query_params.get('owner_email') or request.user.email
        
        pets = Pet.objects.filter(owner_email=email)
        serializer = PetSerializer(pets, many=True)
        return Response(serializer.data)

    elif request.method == 'POST':
        data = request.data.copy()
        if 'owner_email' not in data:
            data['owner_email'] = request.user.email
            
        serializer = PetSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
@api_view(['GET'])
def get_pet_by_name(request):
    owner_email = request.query_params.get('owner_email')
    pet_name = request.query_params.get('pet_name')
    
    if not owner_email or not pet_name:
        return Response({'error': 'owner_email and pet_name are required'}, status=status.HTTP_400_BAD_REQUEST)
        
    try:
        pet = Pet.objects.get(owner_email=owner_email, name__iexact=pet_name)
        serializer = PetSerializer(pet)
        return Response(serializer.data)
    except Pet.DoesNotExist:
        return Response({'error': 'Pet not found'}, status=status.HTTP_404_NOT_FOUND)
