import os
import tensorflow as tf
from tensorflow.keras.models import load_model

# Manual path since settings might not be available in standalone script
MODEL_PATH = r"C:\Users\SILICON\Desktop\new\models\pet_skin_disease_10_classes.h5"

try:
    print(f"Loading model from {MODEL_PATH}...")
    model = load_model(MODEL_PATH)
    print("Model loaded.")
    
    print(f"Input Shape: {model.input_shape}")
    print(f"Output Shape: {model.output_shape}")
    
    # Check last layer units
    output_units = model.output_shape[-1]
    print(f"Number of output classes: {output_units}")

except Exception as e:
    print(f"Error: {e}")
