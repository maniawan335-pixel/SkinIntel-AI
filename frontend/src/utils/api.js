import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request Interceptor
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response Interceptor
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid
            localStorage.removeItem('petCareUser');
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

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
        let config = {};
        if (vetData instanceof FormData) {
            config = { headers: { 'Content-Type': 'multipart/form-data' } };
        }
        const response = await api.post('/accounts/vet/signup/', vetData, config);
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

export const getVeterinarians = async () => {
    try {
        const response = await api.get('/accounts/vets/');
        return response.data;
    } catch (error) {
        console.error("Error fetching veterinarians:", error);
        return [];
    }
};

export const getVetProfile = async () => {
    try {
        const response = await api.get(`/accounts/vet/profile/me/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const updateVetProfile = async (profileData) => {
    try {
        // Support FormData (multipart) for profile image uploads
        let config = {};
        if (profileData instanceof FormData) {
            config = { headers: { 'Content-Type': 'multipart/form-data' } };
        }
        const response = await api.put(`/accounts/vet/profile/update/`, profileData, config);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const saveVetSchedule = async (schedule) => {
    try {
        const response = await api.put('/accounts/vet/schedule/', { schedule });
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getVetEarnings = async () => {
    try {
        const response = await api.get('/accounts/vet/earnings/');
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getVetPublicProfile = async (email) => {
    try {
        const response = await api.get(`/accounts/vet/profile/${email}/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getVetReviewsPublic = async (email) => {
    try {
        const response = await api.get(`/accounts/vet/reviews/public/?email=${email}`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getVetReviews = async () => {
    try {
        const response = await api.get(`/accounts/vet/reviews/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const submitVetReview = async (payload) => {
    // payload: { vet_email, rating, comment, appointment_id }
    try {
        const response = await api.post('/accounts/vet/reviews/', payload);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// Pets
export const getPets = async (ownerEmail = '') => {
    try {
        const url = ownerEmail ? `/pets/?owner_email=${ownerEmail}` : '/pets/';
        const response = await api.get(url);
        return response.data;
    } catch (error) {
        console.error("Error fetching pets:", error);
        return [];
    }
};

export const getPetByName = async (ownerEmail, petName) => {
    try {
        const response = await api.get(`/pets/get-by-name/?owner_email=${ownerEmail}&pet_name=${petName}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching pet by name:", error);
        return null;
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
export const updateProfile = async (profileData) => {
    try {
        let config = {};
        let data = profileData;
        if (profileData instanceof FormData) {
            config = { headers: { 'Content-Type': 'multipart/form-data' } };
        }
        const response = await api.put(`accounts/profile/`, data, config);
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

// Consultations / Appointments
export const bookAppointment = async (appointmentData) => {
    try {
        const response = await api.post('/accounts/appointments/book/', appointmentData);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getAppointments = async () => {
    try {
        const response = await api.get(`/accounts/appointments/`);
        return response.data;
    } catch (error) {
        console.error("Error fetching appointments:", error);
        return [];
    }
};

export const updateAppointmentStatus = async (id, status) => {
    try {
        const response = await api.put(`/accounts/appointments/${id}/status/`, { status });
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

export const getDiagnoses = async () => {
    try {
        const response = await api.get(`/diagnosis/history/`);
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

export const getAppointment = async (id) => {
    try {
        const response = await api.get(`/accounts/appointments/${id}/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const issuePrescription = async (id, prescriptionData) => {
    try {
        const response = await api.post(`/accounts/appointments/${id}/prescription/`, prescriptionData);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// ─── Agora Video SDK ──────────────────────────────────────────────────────────
/**
 * Get Agora RTC + RTM tokens from the backend in one call.
 * Returns: { rtcToken, rtmToken, appId, channelName, uid, rtmUid }
 *
 * @param {string} channelName - e.g. "skintel-apt-42"
 * @param {number} uid         - 1 = vet, 2 = owner
 * @param {string} rtmUid      - e.g. "vet_42" or "owner_42"
 */
export const getAgoraToken = async (channelName, uid, rtmUid) => {
    try {
        const response = await api.post('/accounts/agora/token/', {
            channelName,
            uid,
            rtmUid,
        });
        return response.data; // { rtcToken, rtmToken, appId, channelName, uid, rtmUid }
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// ─── Payments / Safepay ───────────────────────────────────────────────────────
export const createPayment = async (paymentData) => {
    try {
        const response = await api.post('/payment/create/', paymentData);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const executePayment = async (paymentData) => {
    try {
        const response = await api.post('/payment/execute/', paymentData);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const verifyPayment = async (tracker) => {
    try {
        const response = await api.get(`/payment/verify/?tracker=${tracker}`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getAdminBookings = async (paymentStatus = '') => {
    try {
        const response = await api.get(`/admin/bookings/${paymentStatus ? `?payment_status=${paymentStatus}` : ''}`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const releasePayment = async (bookingId) => {
    try {
        const response = await api.patch(`/admin/bookings/${bookingId}/release/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const disputePayment = async (bookingId) => {
    try {
        const response = await api.patch(`/admin/bookings/${bookingId}/dispute/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// ─── Admin Consultations ──────────────────────────────────────────────────────
export const getAdminConsultations = async (statusFilter = '') => {
    try {
        const url = statusFilter ? `/admin/consultations/?status=${statusFilter}` : '/admin/consultations/';
        const response = await api.get(url);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const adminReleaseConsultation = async (id) => {
    try {
        const response = await api.patch(`/admin/consultation/${id}/release/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const adminDisputeConsultation = async (id) => {
    try {
        const response = await api.patch(`/admin/consultation/${id}/dispute/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// ─── Consultation Requests ────────────────────────────────────────────────────
export const requestConsultation = async (data) => {
    try {
        const response = await api.post('/consultation/request/', data);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const acceptConsultation = async (id) => {
    try {
        const response = await api.patch(`/consultation/${id}/accept/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const rejectConsultation = async (id) => {
    try {
        const response = await api.patch(`/consultation/${id}/reject/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const cancelConsultation = async (id) => {
    try {
        const response = await api.patch(`/consultation/${id}/cancel/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const startConsultation = async (id) => {
    try {
        const response = await api.patch(`/consultation/${id}/start/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const completeConsultation = async (id) => {
    try {
        const response = await api.patch(`/consultation/${id}/complete/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getConsultations = async (statusFilter = '') => {
    try {
        let url = `/consultations/`;
        if (statusFilter) url += `?status=${statusFilter}`;
        const response = await api.get(url);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const getNotifications = async () => {
    try {
        const response = await api.get(`/notifications/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const markNotificationRead = async (id) => {
    try {
        const response = await api.patch(`/notifications/${id}/read/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getUnreadCount = async () => {
    try {
        const response = await api.get(`/notifications/unread-count/`);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

// ─── Vet Payment Account ──────────────────────────────────────────────────────
export const getVetPaymentAccount = async () => {
    try {
        const response = await api.get('/accounts/vet/payment-account/');
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const updateVetPaymentAccount = async (data) => {
    try {
        const response = await api.put('/accounts/vet/payment-account/', data);
        return response.data;
    } catch (error) {
        throw new Error(JSON.stringify(error.response?.data || error.message));
    }
};

export const getBroadcasts = async (target) => {
    try {
        const url = target ? `/admin/broadcasts/?target=${target}` : '/admin/broadcasts/';
        const response = await api.get(url);
        return response.data;
    } catch (error) {
        console.error("Error fetching broadcasts:", error);
        return [];
    }
};

export default api;
