import React, { createContext, useContext, useState, useEffect } from 'react';
import { getAppointments, getConsultations, getDiagnoses } from '../utils/api';
import { useAuth } from './AuthContext';

const ConsultationContext = createContext();

export const ConsultationProvider = ({ children }) => {
    const [appointments, setAppointments] = useState([]);
    const [consultations, setConsultations] = useState([]);
    const [recentDiagnoses, setRecentDiagnoses] = useState([]);
    const [loading, setLoading] = useState(false);
    const { isLoggedIn, user, userRole } = useAuth();

    const fetchAppointments = async () => {
        if (!isLoggedIn || !user?.email) return;
        try {
            const apts = await getAppointments();
            const mappedApts = apts.map(apt => ({
                id: apt.id,
                type: apt.appointment_type,
                date: apt.time ? `${apt.date} at ${apt.time}` : apt.date,
                status: apt.status,
                price: apt.price || '$45',
                vetName: apt.vet_full_name,
                vetEmail: apt.vet_email,
                petOwner: apt.user_full_name,
                userEmail: apt.user_email,
                petName: apt.pet_name,
                petType: apt.pet_type,
                condition: apt.condition,
                prescription_diagnosis: apt.prescription_diagnosis,
                prescription_medications: apt.prescription_medications,
                prescription_notes: apt.prescription_notes,
                prescription_date: apt.prescription_date,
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
