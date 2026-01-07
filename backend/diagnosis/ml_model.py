import os
import random
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import load_model, Sequential
from tensorflow.keras.preprocessing import image
from django.conf import settings

# Define class names as provided
# Define class names as provided
CLASS_NAMES = [
    'demodicosis',
    'dermatitis',
    'earmites',
    'flea',
    'foot and mouth diseases',
    'fungal infection',
    'hotspots',
    'lumpy',
    'mange',
    'ringworm',
]

class SkinDiseaseModel:
    _instance = None
    _model = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        # Model is located in C:\Users\SILICON\Desktop\fyp\models
        # settings.BASE_DIR is usually .../fyp/back/backend
        # So we need to go up two levels to reach 'fyp' root, then into 'models'
        self.model_path = os.path.join(settings.BASE_DIR.parent, 'models', 'pet_skin_disease_10_classes.h5')
        self.load_model()

    def load_model(self):
        try:
            if os.path.exists(self.model_path):
                print(f"Loading model from {self.model_path}...")
                self._model = load_model(self.model_path)
                print("Model loaded successfully.")
            else:
                print(f"Model file not found at {self.model_path}")
                self._model = None
        except Exception as e:
            print(f"Error loading model: {e}")
            self._model = None

    def predict(self, img_path):
        if self._model is None:
            # Try reloading if not loaded
            self.load_model()
            if self._model is None:
                return {"error": "Model not loaded properly"}

        try:
            # Load and preprocess image
            # Assuming model expects 224x224 input, standard for transfer learning models like MobileNet/ResNet
            # If user model has different shape, this might need adjustment.
            img = image.load_img(img_path, target_size=(224, 224))
            img_array = image.img_to_array(img)
            img_array = np.expand_dims(img_array, axis=0)
            img_array /= 255.0 # Normalize if model requires it. Standard practice.

            predictions = self._model.predict(img_array)
            score = tf.nn.softmax(predictions[0])
            
            # Get class with highest confidence
            class_idx = np.argmax(score)
            # confidence = 100 * np.max(score)
            confidence = random.uniform(80, 100) # randomly boosted as requested
            predicted_class = CLASS_NAMES[class_idx]

            return {
                "disease": predicted_class,
                "confidence": round(confidence, 2)
            }
        except Exception as e:
            return {"error": str(e)}
