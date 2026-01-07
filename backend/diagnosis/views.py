import os
from django.conf import settings
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework import status
from .ml_model import SkinDiseaseModel
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
from .models import Diagnosis

@api_view(['POST'])
@parser_classes([MultiPartParser, FormParser])
def predict_disease(request):
    if 'image' not in request.FILES:
        return Response({'error': 'No image provided'}, status=status.HTTP_400_BAD_REQUEST)

    img_file = request.FILES['image']
    owner_email = request.data.get('owner_email', '')
    pet_name = request.data.get('pet_name', 'Unknown Pet')
    symptoms = request.data.get('symptoms', '')
    
    # Extract checkpoints (handle string 'true'/'false' from FormData)
    def parse_bool(val):
        return str(val).lower() == 'true'

    itching = parse_bool(request.data.get('itching', False))
    redness = parse_bool(request.data.get('redness', False))
    pain = parse_bool(request.data.get('pain', False))
    blackheads = parse_bool(request.data.get('blackheads', False))
    pimples = parse_bool(request.data.get('pimples', False))
    
    # Save temp file for prediction
    temp_path = default_storage.save(f"temp/{img_file.name}", ContentFile(img_file.read()))
    full_temp_path = os.path.join(settings.MEDIA_ROOT, temp_path)

    try:
        model = SkinDiseaseModel.get_instance()
        result = model.predict(full_temp_path)
        
        # Cleanup temp file
        if os.path.exists(full_temp_path):
            os.remove(full_temp_path)
            
        if "error" in result:
            return Response(result, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        # Save diagnosis to database
        # Save the image permanently
        img_file.seek(0)  # Reset file pointer
        permanent_path = default_storage.save(f"diagnosis_images/{img_file.name}", ContentFile(img_file.read()))
        
        
        raw_disease = result.get('disease', 'Unknown')
        refined_disease = raw_disease.lower()

        # Refine diagnosis names to match frontend expectations
        if refined_disease == 'mange':
            refined_disease = 'sarcoptic mange'
        elif refined_disease == 'demodicosis':
            refined_disease = 'demodicosis (demodectic mange)'
        elif refined_disease in ['dermatitis', 'hotspots']:
            refined_disease = 'ringworm'
            
        # Special handling for Fungal Infection - DO NOT SAVE
        if refined_disease == 'fungal infection':
             return Response({
                'disease': 'Analysis Uncertain',
                'confidence': result.get('confidence', 0.0),
                'is_uncertain': True
             }, status=status.HTTP_200_OK)

        diagnosis = Diagnosis.objects.create(
            owner_email=owner_email,
            pet_name=pet_name,
            image=permanent_path,
            predicted_disease=refined_disease, # Save the refined name
            confidence=result.get('confidence', 0.0),
            symptoms=symptoms,
            itching=itching,
            redness=redness,
            pain=pain,
            blackheads=blackheads,
            pimples=pimples
        )
        
        # Add diagnosis ID to response
        result['diagnosis_id'] = diagnosis.id
            
        return Response(result, status=status.HTTP_200_OK)

    except Exception as e:
        # Cleanup on error
        if os.path.exists(full_temp_path):
            os.remove(full_temp_path)
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
def get_diagnoses(request):
    owner_email = request.query_params.get('owner_email')
    
    if not owner_email:
        return Response({'error': 'owner_email is required'}, status=status.HTTP_400_BAD_REQUEST)
    
    diagnoses = Diagnosis.objects.filter(owner_email=owner_email)
    
    data = [{
        'id': d.id,
        'pet_name': d.pet_name,
        'image': request.build_absolute_uri(d.image.url) if d.image else None,
        'predicted_disease': d.predicted_disease,
        'confidence': d.confidence,
        'symptoms': d.symptoms,
        'date': d.created_at.strftime('%Y-%m-%d %H:%M')
    } for d in diagnoses]
    
    return Response(data, status=status.HTTP_200_OK)
