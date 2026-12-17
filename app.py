from flask import Flask, request, jsonify
from flask_cors import CORS
from tensorflow.keras.models import load_model
from PIL import Image, UnidentifiedImageError
from pathlib import Path
import numpy as np
import io

app = Flask(__name__)

# Allow React frontend to connect to Flask
CORS(app)

# Limit uploads to 10 MB
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

# Load saved CNN model
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "breast_cancer_final_model.keras"

model = load_model(str(MODEL_PATH), compile=False)

# Same class order used during training
class_names = ["Benign", "Malignant", "Normal"]


@app.route("/")
def home():
    return jsonify({
        "message": "Breast Cancer Detection Backend is Running!",
        "model_status": "CNN Model Loaded Successfully"
    })


@app.route("/api/predict", methods=["POST"])
def predict():

    # Check whether an image was uploaded
    if "image" not in request.files:
        return jsonify({
            "error": "Please upload an ultrasound image."
        }), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify({
            "error": "No image selected."
        }), 400

    try:
        # Read the uploaded image
        image_bytes = file.read()

        image = Image.open(io.BytesIO(image_bytes))

        # Convert to RGB
        image = image.convert("RGB")

        # Resize to the size used during training
        image = image.resize((128, 128))

        # Convert image to numerical array
        image_array = np.array(image, dtype=np.float32)

        # Normalize pixel values to 0–1
        image_array = image_array / 255.0

        # Add batch dimension
        image_array = np.expand_dims(image_array, axis=0)

        # CNN prediction
        predictions = model.predict(image_array, verbose=0)[0]

        # Find predicted category
        predicted_index = int(np.argmax(predictions))

        predicted_class = class_names[predicted_index]

        # Return result to React
        return jsonify({
            "prediction": predicted_class,
            "scores": {
                class_names[i]: round(float(predictions[i]) * 100, 2)
                for i in range(3)
            },
            "disclaimer": (
                "Experimental educational classification only. "
                "Not for medical diagnosis."
            )
        })

    except (UnidentifiedImageError, OSError, ValueError):
        return jsonify({
            "error": "Invalid or unsupported image file."
        }), 400


if __name__ == "__main__":
    app.run(debug=True, port=5000)