# SkinIntel – AI-Powered Pet Healthcare Platform

SkinIntel is an AI-powered pet healthcare platform designed to help pet owners identify potential skin diseases in their pets and access veterinary care through a single application.

The platform combines deep learning, backend APIs, and veterinary consultation features to make preliminary pet healthcare guidance more accessible.

## Project Overview

Pet owners often struggle to identify skin-related health problems in their pets and find appropriate veterinary assistance. SkinIntel aims to simplify this process by providing an AI-based skin disease detection system alongside veterinary consultation and pet health management features.

Users can upload an image of their pet's skin condition to receive an AI-generated prediction. They can also connect with veterinarians, manage pet information, and access their consultation history.

## Key Features

### 1. AI-Based Skin Disease Detection
- Upload pet skin images for AI-based analysis.
- CNN-based deep learning model for skin disease classification.
- Classification across seven skin disease categories.
- Display prediction results and relevant treatment information.

### 2. Veterinary Consultation
- Verified veterinarian profiles.
- Online veterinary consultation.
- Real-time audio and video consultation using Agora.
- Chat functionality between pet owners and veterinarians.
- Prescription generation and downloadable prescriptions.

### 3. Pet Health Management
- Manage multiple pet profiles.
- Maintain pet health and consultation history.
- View previous AI predictions and veterinary consultations.
- Share relevant pet health information with veterinarians.

### 4. Veterinarian Dashboard
- Manage veterinarian profiles and professional credentials.
- Manage appointments and consultation history.
- Set consultation fees and availability.
- Provide prescriptions to pet owners.

### 5. Admin Dashboard
- User management.
- Veterinarian verification.
- Platform management and monitoring.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Tailwind CSS |
| Backend | Python, Django, Django REST Framework |
| Database | PostgreSQL |
| AI / Deep Learning | Python, TensorFlow, Keras |
| Model Architecture | MobileNetV2 |
| Real-Time Communication | Agora |
| API Communication | REST APIs |

## AI Model

SkinIntel uses a Convolutional Neural Network (CNN) for pet skin disease classification.

The model development process includes:

- Image dataset collection and organization.
- Image preprocessing and resizing.
- Data augmentation.
- Model training and validation.
- Class weighting to address class imbalance.
- Model evaluation and integration with the backend.

**Model details:**
- Classification categories: 7
- Dataset: 7,000+ images
- Model architecture explored: MobileNetV2 and other CNN architectures.
- Reported validation performance: approximately 80% in model experiments.

*Note: Model performance can vary depending on the dataset, training configuration, and evaluation conditions. AI predictions are intended as preliminary assistance and are not a replacement for professional veterinary diagnosis.*

## System Workflow

1. A pet owner registers and creates a pet profile.
2. The owner uploads an image of a suspected skin condition.
3. The backend processes the image and passes it to the trained CNN model.
4. The model generates a disease classification result.
5. Relevant treatment information is retrieved and displayed.
6. The pet owner can seek further assistance from a veterinarian.
7. Consultation details and prescriptions can be accessed through the platform.

## Project Structure

The project is organized into separate frontend and backend applications.

```text
SkinIntel/
│
├── frontend/
│   └── React application
│
├── backend/
│   ├── Django project
│   ├── Django applications
│   ├── AI model integration
│   └── API endpoints
│
├── README.md
└── .gitignore
```

*The structure above is a high-level representation. Actual directories may vary depending on the current repository organization.*

## Installation and Setup

### Prerequisites

- Python 3.10+
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/SkinIntel.git
cd SkinIntel
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate the virtual environment:

**Windows**
```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your PostgreSQL database and environment variables according to your local setup.

Run migrations:

```bash
python manage.py migrate
```

Start the Django development server:

```bash
python manage.py runserver
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

The frontend and backend should now be running locally using their configured development addresses.

## My Contributions

As a core developer of SkinIntel, my primary responsibilities include:

- Developing and training deep learning models for pet skin disease classification.
- Preprocessing image datasets and evaluating model performance.
- Integrating the trained AI model with the Django backend.
- Developing backend functionality and REST APIs.
- Working on database integration and application-level system integration.

## Project Information

**Project Name:** SkinIntel – PetCare AI  
**Project Type:** Final Year Project (FYP)  
**Domain:** Artificial Intelligence, Machine Learning, Deep Learning, and Web Development  
**Development:** Team Project

## Future Improvements

- Improved disease classification through additional training data.
- Enhanced model performance and generalization.
- Multilingual user support.
- Location-based discovery of nearby registered veterinarians.
- Additional pet health management capabilities.

## Disclaimer

SkinIntel is an academic software project developed to demonstrate the application of artificial intelligence in pet healthcare. Its predictions are intended for informational assistance and should not replace examination or diagnosis by a qualified veterinarian.

---

**SkinIntel – Making Pet Healthcare Smarter with AI.**
