import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Auth
export const signupUser = async (userData) => {
    try {
        const response = await api.post('/accounts/signup/', userData);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const loginUser = async (credentials) => {
    try {
        const response = await api.post('/accounts/login/', credentials);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const vetSignup = async (vetData) => {
    try {
        const response = await api.post('/accounts/vet/signup/', vetData);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const vetLogin = async (credentials) => {
    try {
        const response = await api.post('/accounts/vet/login/', credentials);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// Pets
export const getPets = async (email) => {
    try {
        const response = await api.get(`/pets/?email=${email}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching pets:", error);
        return []; // Return empty array on error to prevent crash
    }
};

export const addPet = async (petData) => {
    try {
        // petData should include owner_email
        // Verify if backend expects multipart or json. View says: @parser_classes([MultiPartParser, FormParser, JSONParser])
        // If sending image, it should be FormData.
        // Assuming petData is a flexible object, if it contains 'image' field as file.

        let config = {};
        let data = petData;

        if (petData instanceof FormData) {
            config = {
                headers: { 'Content-Type': 'multipart/form-data' }
            };
        }

        const response = await api.post('/pets/', data, config); // Backend url is /api/pets/ (from project urls) + pets/ (from app urls) -> /api/pets/pets/ ? 
        // Wait, main url: path('api/', include('pets.urls')) -> so /api/ + pets/ -> /api/pets/
        // Pets urls: path('pets/', pet_list) -> /api/pets/

        // CORRECTION:
        // Project urls: path('api/', include('pets.urls'))
        // Pets urls: path('pets/', pet_list)
        // Combined: /api/pets/

        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};


// Diagnosis
export const predictDisease = async (formData) => {
    try {
        const response = await api.post('/diagnosis/predict/', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getDiagnoses = async (email) => {
    try {
        const response = await api.get(`/diagnosis/history/?owner_email=${email}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching diagnoses:", error);
        return [];
    }
};

export default api;

