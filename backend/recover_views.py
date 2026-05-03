import os

def append_lost_views():
    file_path = r'C:\Users\SILICON\Desktop\new\backend\accounts\views.py'
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # ensure imports exist
    if 'from .models import' not in content:
        content = content.replace('from .serializers import UserSerializer', 'from .serializers import UserSerializer\nfrom .models import User, Vet, Appointment')
    
    if 'Appointment' not in content:
        content = content.replace('from .models import User', 'from .models import User, Vet, Appointment')

    append_str = """

@api_view(['GET'])
def get_all_vets(request):
    vets = Vet.objects.all()
    data = [{
        'id': v.id,
        'email': v.email,
        'full_name': v.full_name,
        'specialization': v.specialization,
        'experience': v.experience,
        'clinic_name': v.clinic_name,
        'clinic_address': v.clinic_address,
        'is_available': v.is_available,
        'phone': v.phone
    } for v in vets]
    return Response(data)

@api_view(['GET'])
def get_vet_profile(request):
    email = request.query_params.get('email')
    try:
        v = Vet.objects.get(email=email)
        return Response({
            'full_name': v.full_name,
            'email': v.email,
            'specialization': v.specialization,
            'experience': v.experience,
            'clinic_name': v.clinic_name,
            'clinic_address': v.clinic_address,
            'is_available': v.is_available,
            'phone': v.phone
        })
    except Vet.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

@api_view(['PUT'])
def update_vet_profile(request):
    email = request.data.get('email')
    try:
        v = Vet.objects.get(email=email)
        v.full_name = request.data.get('full_name', v.full_name)
        v.specialization = request.data.get('specialization', v.specialization)
        v.experience = request.data.get('experience', v.experience)
        v.clinic_name = request.data.get('clinic_name', v.clinic_name)
        v.clinic_address = request.data.get('clinic_address', v.clinic_address)
        if 'is_available' in request.data:
            v.is_available = request.data.get('is_available')
        v.save()
        return Response({'message': 'Profile updated'})
    except Vet.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

@api_view(['POST'])
def book_appointment(request):
    data = request.data
    Appointment.objects.create(
        user_email=data.get('user_email'),
        vet_email=data.get('vet_email'),
        pet_name=data.get('pet_name'),
        pet_type=data.get('pet_type', ''),
        appointment_type=data.get('appointment_type', 'Video Consultation'),
        date=data.get('date'),
        time=data.get('time', ''),
        condition=data.get('condition', ''),
        price=data.get('price', '')
    )
    return Response({'message': 'Appointment booked'})

@api_view(['GET'])
def get_appointments(request):
    email = request.query_params.get('email')
    role = request.query_params.get('role')
    if role == 'vet':
        apps = Appointment.objects.filter(vet_email=email)
    else:
        apps = Appointment.objects.filter(user_email=email)
    
    data = [{
        'id': a.id,
        'user_email': a.user_email,
        'vet_email': a.vet_email,
        'vet_full_name': Vet.objects.filter(email=a.vet_email).first().full_name if Vet.objects.filter(email=a.vet_email).exists() else a.vet_email,
        'pet_name': a.pet_name,
        'pet_type': a.pet_type,
        'appointment_type': a.appointment_type,
        'date': a.date,
        'time': a.time,
        'status': a.status,
        'condition': a.condition,
        'created_at': a.created_at
    } for a in apps]
    return Response(data)

@api_view(['GET'])
def get_appointment(request, pk):
    try:
        a = Appointment.objects.get(pk=pk)
        return Response({
            'id': a.id,
            'user_email': a.user_email,
            'vet_email': a.vet_email,
            'vet_full_name': Vet.objects.filter(email=a.vet_email).first().full_name if Vet.objects.filter(email=a.vet_email).exists() else a.vet_email,
            'pet_name': a.pet_name,
            'date': a.date,
            'status': a.status,
            'prescription_diagnosis': a.prescription_diagnosis,
            'prescription_medications': a.prescription_medications,
            'prescription_notes': a.prescription_notes,
            'prescription_date': a.prescription_date
        })
    except Appointment.DoesNotExist:
        return Response(status=404)

@api_view(['PUT'])
def update_appointment_status(request, pk):
    try:
        a = Appointment.objects.get(pk=pk)
        a.status = request.data.get('status', a.status)
        a.save()
        return Response({'message': 'Status updated', 'status': a.status})
    except Appointment.DoesNotExist:
        return Response(status=404)

@api_view(['POST'])
def issue_prescription(request, pk):
    try:
        a = Appointment.objects.get(pk=pk)
        a.prescription_diagnosis = request.data.get('diagnosis', '')
        a.prescription_medications = request.data.get('medications', [])
        a.prescription_notes = request.data.get('notes', '')
        a.prescription_date = request.data.get('date', '')
        a.status = 'completed'
        a.save()
        return Response({'message': 'Prescription issued'})
    except Appointment.DoesNotExist:
        return Response(status=404)
        
"""
    if 'def get_all_vets' not in content:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content + append_str)
            print("Successfully appended views.")
    else:
        print("Views already exist.")

if __name__ == '__main__':
    append_lost_views()
