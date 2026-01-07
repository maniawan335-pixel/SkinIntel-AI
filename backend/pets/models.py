from djongo import models

class Pet(models.Model):
    name = models.CharField(max_length=100)
    breed = models.CharField(max_length=100)
    age = models.CharField(max_length=50)
    gender = models.CharField(max_length=20)
    weight = models.CharField(max_length=50, blank=True, null=True)
    image = models.ImageField(upload_to='pets/', blank=True, null=True)
    pet_type = models.CharField(max_length=50, default='Dog')
    # Linking to owner by email as per current auth flow
    owner_email = models.EmailField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.owner_email})"
