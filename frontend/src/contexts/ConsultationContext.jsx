import React, { createContext, useContext, useState, useEffect } from 'react';
import { getAppointments, getConsultations, getDiagnoses } from '../utils/api';
import { useAuth } from './AuthContext';

const ConsultationContext = createContext();

export const ConsultationProvider = ({ children }) => {
    const [appointments, setAppointments] = useState([]);
    const [consultations, setConsultations] = useState([]);
    const [recentDiagnoses, setRecentDiagnoses] = useState([]);
    const [loading, setLoading] = useState(false);
    const { isLoggedIn, user, userRole, updateUser } = useAuth();

    const fetchAppointments = async () => {
        if (!isLoggedIn || !user?.email) return;
        try {
            const apts = await getAppointments();
            const mappedApts = apts.map(apt => ({
                id: apt.id,
                type: apt.appointment_type,
                date: apt.time ? `${apt.date} at ${apt.time}` : apt.date,
                status: apt.status,
                price: apt.price || '1000',
                vet_name: apt.vet_full_name || apt.vet_name,
                vet_full_name: apt.vet_full_name,
                vet_email: apt.vet_email,
                pet_owner: apt.user_full_name || apt.user_name,
                user_email: apt.user_email,
                pet_name: apt.pet_name || apt.petName,
                pet_type: apt.pet_type || apt.petType,
                pet_breed: apt.pet_breed || apt.petBreed || apt.breed,
                pet_age: apt.pet_age || apt.petAge || apt.age,
                pet_gender: apt.pet_gender || apt.petGender || apt.gender,
                condition: apt.condition,
                prescription_diagnosis: apt.prescription_diagnosis,
                prescription_medications: apt.prescription_medications,
                prescription_notes: apt.prescription_notes,
                prescription_date: apt.prescription_date,
                has_review: apt.has_review,
                isEmergency: false
            }));
            setAppointments(mappedApts);
        } catch (err) {
            console.error("Failed to load appointments:", err);
        }
    };

    const fetchConsultations = async () => {
        if (!isLoggedIn || !user?.email) return;
        try {
            const data = await getConsultations();
            setConsultations(data);
        } catch (err) {
            console.error("Failed to load consultations:", err);
        }
    };

    const fetchDiagnoses = async () => {
        if (!isLoggedIn || !user?.email) return;
        try {
            const data = await getDiagnoses();
            setRecentDiagnoses(data);
        } catch (err) {
            console.error("Failed to fetch diagnoses:", err);
        }
    };

    const fetchAll = async () => {
        setLoading(true);
        await Promise.all([fetchAppointments(), fetchConsultations(), fetchDiagnoses()]);
        setLoading(false);
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchAll();
        
        let ws;
        if (isLoggedIn && user?.email) {
            const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const apiBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
            const host = apiBase.replace('http://', '').replace('https://', '').replace('/api', '');
            const wsUrl = `${wsProtocol}//${host}/ws/appointments/${user.email}/`;
            
            ws = new WebSocket(wsUrl);
            
            ws.onopen = () => console.log('Connected to real-time appointments channel');
            
            ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.type === 'appointment_update') {
                        console.log('Real-time update received:', data.message);
                        
                        if (data.message.action === 'account_status_update') {
                            console.log('UPDATING ACCOUNT STATUS:', data.message.status);
                            updateUser({ account_status: data.message.status });
                        } else {
                            fetchAll();
                            window.dispatchEvent(new CustomEvent('appointment_update', { detail: data.message }));
                        }
                    }
                } catch (e) {
                    console.error('Error parsing websocket message', e);
                }
            };
            
            ws.onclose = () => console.log('Disconnected from real-time appointments channel');
        }

        return () => {
            if (ws) ws.close();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoggedIn, user]);

    return (
        <ConsultationContext.Provider value={{ 
            appointments, 
            consultations, 
            recentDiagnoses, 
            loading, 
            refreshAppointments: fetchAppointments,
            refreshConsultations: fetchConsultations,
            refreshDiagnoses: fetchDiagnoses,
            refreshAll: fetchAll
        }}>
            {children}
        </ConsultationContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useConsultation = () => useContext(ConsultationContext);
