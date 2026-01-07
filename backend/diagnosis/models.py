from django.db import models

class Diagnosis(models.Model):
    owner_email = models.EmailField()
    pet_name = models.CharField(max_length=100)
    image = models.ImageField(upload_to='diagnosis_images/')
    predicted_disease = models.CharField(max_length=200)
    confidence = models.FloatField()
    symptoms = models.TextField(blank=True, null=True)
    # Checkpoints
    itching = models.BooleanField(default=False)
    redness = models.BooleanField(default=False)
    pain = models.BooleanField(default=False)
    blackheads = models.BooleanField(default=False)
    pimples = models.BooleanField(default=False) # Daany
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.pet_name} - {self.predicted_disease} ({self.created_at.strftime('%Y-%m-%d')})"
