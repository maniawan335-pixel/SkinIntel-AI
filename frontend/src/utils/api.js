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

export const updatePet = async (petId, petData) => {
    try {
        let config = {};
        if (petData instanceof FormData) {
            config = { headers: { 'Content-Type': 'multipart/form-data' } };
        }
        const response = await api.put(`/pets/${petId}/`, petData, config);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const deletePet = async (petId) => {
    try {
        await api.delete(`/pets/${petId}/`);
        return true;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// User Profile
export const updateProfile = async (email, profileData) => {
    try {
        let config = {};
        let data = profileData;
        if (profileData instanceof FormData) {
            config = { headers: { 'Content-Type': 'multipart/form-data' } };
        }
        const response = await api.put(`/accounts/profile/?email=${email}`, data, config);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const changePassword = async (email, currentPassword, newPassword) => {
    try {
        const response = await api.post('/accounts/change-password/', {
            email,
            current_password: currentPassword,
            new_password: newPassword
        });
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const deleteAccount = async (email, password) => {
    try {
        const response = await api.post('/accounts/delete/', { email, password });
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

export const deleteDiagnosis = async (id) => {
    try {
        await api.delete(`/diagnosis/history/${id}/`);
        return true;
    } catch (error) {
        console.error("Error deleting diagnosis:", error);
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export default api;

