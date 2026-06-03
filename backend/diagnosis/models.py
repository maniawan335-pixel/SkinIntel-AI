import random
import string
from django.db import models


def _rand_suffix(n=6):
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=n))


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
    pimples = models.BooleanField(default=False)  # Daany

    # Unique diagnosis reference ID
    diagnosis_id = models.CharField(max_length=40, unique=True, blank=True, null=True)

    status = models.CharField(max_length=20, default='Awaiting Review')
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.diagnosis_id:
            pet_prefix = (self.pet_name or 'PET')[:4].upper().replace(' ', '')
            self.diagnosis_id = f'AIDIAG-O{self._get_owner_seq()}-{pet_prefix}-{_rand_suffix(6)}'
        super().save(*args, **kwargs)

    def _get_owner_seq(self):
        """Return a short numeric hash of owner_email for the ID."""
        return abs(hash(self.owner_email)) % 9999

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.pet_name} - {self.predicted_disease} ({self.created_at.strftime('%Y-%m-%d')})"
