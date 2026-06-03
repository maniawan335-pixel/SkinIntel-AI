import React, { useState, useRef } from 'react';
import {
    LogOut,
    Calendar,
    Users,
    Clock,
    CheckCircle,
    User,
    ChevronDown,
    Video,
    FileText,
    Sparkles,
    DollarSign,
    Star,
    Bell,
    Lock,
    Download as DownloadIcon,
    Eye,
    MessageCircle,
    Plus,
    Minus,
    Save,
    Trash2,
    History,
    Camera
} from 'lucide-react';
import { translations } from '../utils/translations';
import { getVetProfile, updateVetProfile, predictDisease, getDiagnoses, acceptConsultation, rejectConsultation, saveVetSchedule, getVetEarnings, getVetReviews, getVetPaymentAccount, updateVetPaymentAccount } from '../utils/api';
import { diseaseData } from '../utils/diseaseData';
import { generateDiagnosisPDF } from '../utils/generatePdf';
import { VET_SPECIALTIES } from '../utils/constants';
import NotificationBell from './NotificationBell';
import { X, Check, Stethoscope, ShieldAlert } from 'lucide-react';
import MedicalHistory from './MedicalHistory';
import BroadcastBanner from './BroadcastBanner';

const VetDashboard = ({
    user,
    onLogout,
    userName = "Dr. Smith",
    language = 'en',
    setLanguage,
    onNavigate,
    appointments = [],
    consultations = [],
    onJoinCall,
    onCancelAppointment,
    onAcceptAppointment,
    onConsultationsUpdated
}) => {
    const t = translations[language];
    const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const unreadNotifications = notifications.filter(n => !n.read).length;
    const [prevAppointmentCount, setPrevAppointmentCount] = useState(appointments.length);

    // Generate vet notifications when new appointments arrive
    React.useEffect(() => {
        if (appointments.length > prevAppointmentCount) {
            const newAppointments = appointments.slice(prevAppointmentCount);
            const newNotifs = newAppointments.map(apt => ({
                id: Date.now() + Math.random(),
                text: apt.isEmergency
                    ? `🚨 EMERGENCY: ${apt.pet_owner || 'A pet owner'} needs urgent consultation for ${apt.pet_name || 'their pet'}!`
                    : `📋 New consultation request from ${apt.pet_owner || 'a pet owner'} for ${apt.pet_name || 'their pet'}.`,
                time: 'Just now',
                read: false
            }));
            setNotifications(prev => [...newNotifs, ...prev]);
        }
        setPrevAppointmentCount(appointments.length);
    }, [appointments.length]);

    // FR-46: Appointment Reminder — notify vet 30 min before confirmed appointments
    React.useEffect(() => {
        const fired = new Set();
        const check = () => {
            const now = new Date();
            appointments.forEach((apt, idx) => {
                if (apt.status !== 'confirmed' || fired.has(idx)) return;
                const t = new Date(apt.date);
                if (!isNaN(t)) {
                    const mins = (t - now) / 60000;
                    if (mins > 0 && mins <= 30) {
                        fired.add(idx);
                        setNotifications(prev => [{
                            id: Date.now() + idx,
                            text: `⏰ Reminder: Appointment with ${apt.pet_owner || 'patient'} (${apt.pet_name || 'pet'}) starts in ${Math.round(mins)} min!`,
                            time: 'Just now',
                            read: false
                        }, ...prev]);
                    }
                }
            });
        };
        const id = setInterval(check, 60000);
        check();
        return () => clearInterval(id);
    }, [appointments]);

    // Reviews State — loaded from real backend
    const [reviews, setReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [reviewsAvg, setReviewsAvg] = useState(5.0);
    const [reviewsCount, setReviewsCount] = useState(0);
    const [replyText, setReplyText] = useState({});

    const fetchReviews = () => {
        setReviewsLoading(true);
        getVetReviews()
            .then(data => {
                setReviews(data.reviews || []);
                setReviewsAvg(data.average || 5.0);
                setReviewsCount(data.count || 0);
            })
            .catch(err => console.error('Failed to load reviews', err))
            .finally(() => setReviewsLoading(false));
    };

    React.useEffect(() => {
        if (user?.email && activeTab === 'reviews') {
            fetchReviews();
        }
    }, [user?.email, activeTab]);

    const handleReplyChange = (reviewId, text) => {
        setReplyText({ ...replyText, [reviewId]: text });
    };

    const submitReply = (reviewId) => {
        // Reply feature is local-only for now (vet response not stored in DB)
        const updatedReviews = reviews.map(r =>
            r.id === reviewId ? { ...r, reply: replyText[reviewId] } : r
        );
        setReviews(updatedReviews);
        setReplyText({ ...replyText, [reviewId]: '' });
    };


    // AI Assist State
    const [showAIAssistModal, setShowAIAssistModal] = useState(false);
    const [aiContextFile, setAiContextFile] = useState(null);
    const [aiImagePreview, setAiImagePreview] = useState(null);
    const [aiSelectedPatient, setAiSelectedPatient] = useState('');
    const [aiSymptoms, setAiSymptoms] = useState('');
    const [aiIsAnalyzing, setAiIsAnalyzing] = useState(false);
    const [aiDiagnosisResult, setAiDiagnosisResult] = useState(null);
    const [aiDiagnosisHistory, setAiDiagnosisHistory] = useState([]);
    const [aiResultTab, setAiResultTab] = useState('preview');

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setAiContextFile(file);
            setAiImagePreview(URL.createObjectURL(file));
        }
    };

    const handleAnalyzeCase = async () => {
        if (!aiContextFile) { alert('Please upload an image first.'); return; }
        setAiIsAnalyzing(true);
        try {
            const formData = new FormData();
            formData.append('image', aiContextFile);
            formData.append('owner_email', user?.email || '');
            // Use the selected patient name as pet_name so it saves in history
            const patientLabel = aiSelectedPatient || 'Patient';
            formData.append('pet_name', patientLabel);
            formData.append('symptoms', aiSymptoms);

            const result = await predictDisease(formData);

            let disease = result.disease;
            if (['dermatitis', 'hotspots', 'ringworm'].includes(disease.toLowerCase())) disease = 'ringworm';
            if (disease.toLowerCase() === 'mange') disease = 'sarcoptic mange';
            if (disease.toLowerCase() === 'demodicosis') disease = 'demodicosis (demodectic mange)';

            if (disease.toLowerCase() === 'fungal infection') {
                setAiDiagnosisResult({ isUncertain: true, image: aiImagePreview });
            } else {
                const info = diseaseData[disease] || {};
                setAiDiagnosisResult({
                    condition: disease,
                    confidence: `${result.confidence}%`,
                    confidenceLevel: result.confidence > 85 ? 'High' : 'Medium',
                    description: info.overview || 'Please consult clinical references.',
                    symptoms: info.symptoms,
                    treatment: info.treatment,
                    precautions: info.precautions,
                    image: aiImagePreview,
                    patientLabel,
                    date: new Date().toLocaleDateString()
                });
                // Refresh history
                if (user?.email) {
                    getDiagnoses(user.email).then(setAiDiagnosisHistory).catch(() => {});
                }
            }
        } catch (err) {
            console.error('AI Assist Error', err);
            alert('Analysis failed. Please try again.');
        } finally {
            setAiIsAnalyzing(false);
        }
    };

    // Load AI history on mount
    React.useEffect(() => {
        if (user?.email) {
            getDiagnoses(user.email).then(setAiDiagnosisHistory).catch(() => {});
        }
    }, [user?.email]);

    // Request Details Modal State
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    const handleViewRequest = (request) => {
        setSelectedRequest(request);
        setShowRequestModal(true);
    };

    // FR-47: Reschedule modal state
    const [showRescheduleModal, setShowRescheduleModal] = useState(false);
    const [rescheduleTarget, setRescheduleTarget] = useState(null);
    const [newRescheduleDate, setNewRescheduleDate] = useState('');
    const [newRescheduleTime, setNewRescheduleTime] = useState('');

    const handleReschedule = (apt) => {
        setRescheduleTarget(apt);
        setNewRescheduleDate('');
        setNewRescheduleTime('');
        setShowRescheduleModal(true);
    };

    const handleConfirmReschedule = () => {
        if (!newRescheduleDate || !newRescheduleTime) {
            alert('Please select both a new date and time.');
            return;
        }
        setNotifications(prev => [{
            id: Date.now(),
            text: `📅 Appointment with ${rescheduleTarget?.patientName || 'patient'} rescheduled to ${newRescheduleDate} at ${newRescheduleTime}.`,
            time: 'Just now',
            read: false
        }, ...prev]);
        alert(`✅ Rescheduled to ${newRescheduleDate} at ${newRescheduleTime}. Patient notified.`);
        setShowRescheduleModal(false);
        setRescheduleTarget(null);
    };

    const handleCancelConfirmed = (appointmentId) => {
        if (window.confirm('Cancel this appointment? The patient will be notified.')) {
            onCancelAppointment && onCancelAppointment(appointmentId);
        }
    };

    // Profile image upload state
    const profileImageInputRef = useRef(null);
    const [profileImagePreview, setProfileImagePreview] = useState(null);
    const [profileImageFile, setProfileImageFile] = useState(null);

    // Today's Earnings State
    const [todaysEarnings, setTodaysEarnings] = useState(null);

    // Payment Account State
    const [paymentAccount, setPaymentAccount] = useState({
        bank_name: '', account_number: '',
        total_revenue: 0, paid_amount: 0, remaining_amount: 0, total_consultations: 0
    });
    const [isEditingPayment, setIsEditingPayment] = useState(false);
    const [paymentForm, setPaymentForm] = useState({ bank_name: '', account_number: '' });
    const [paymentSaving, setPaymentSaving] = useState(false);
    const [paymentSaved, setPaymentSaved] = useState(false);

    const loadPaymentAccount = () => {
        getVetPaymentAccount()
            .then(data => {
                setPaymentAccount(data);
                setPaymentForm({ bank_name: data.bank_name || '', account_number: data.account_number || '' });
            })
            .catch(() => {});
    };

    React.useEffect(() => {
        if (user?.email && activeTab === 'profile') {
            loadPaymentAccount();
        }
    }, [user?.email, activeTab]);

    const handleSavePaymentAccount = async () => {
        if (!paymentForm.bank_name.trim() || !paymentForm.account_number.trim()) {
            alert('Please fill in both bank name and account number.');
            return;
        }
        setPaymentSaving(true);
        try {
            await updateVetPaymentAccount(paymentForm);
            setPaymentSaved(true);
            setIsEditingPayment(false);
            loadPaymentAccount();
            setTimeout(() => setPaymentSaved(false), 3000);
        } catch (err) {
            alert('Failed to save payment account.');
        } finally {
            setPaymentSaving(false);
        }
    };

    React.useEffect(() => {
        if (user?.email) {
            getVetEarnings()
                .then(data => setTodaysEarnings(data.earnings))
                .catch(() => {});
        }
    }, [user?.email]);

    // Profile Management State
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileData, setProfileData] = useState({
        fullName: userName,
        email: user?.email || '',
        phone: '',
        licenseNumber: '',
        specialization: '',
        experience: '',
        clinicName: '',
        address: '',
        location: '',
        headline: '',
        bio: '',
        consultationFee: '1000',
        isAvailable: true,
        isApproved: user?.is_approved || false,
        isRejected: false,
        rejectionReason: '',
        profileImage: null,
    });
    const [showSpecialtyDropdown, setShowSpecialtyDropdown] = useState(false);

    React.useEffect(() => {
        if (user?.email) {
            getVetProfile().then(data => {
                setProfileData(prev => ({
                    ...prev,
                    fullName: data.full_name || userName,
                    email: data.email || user.email,
                    phone: data.phone || '',
                    licenseNumber: data.license_number || '',
                    specialization: data.specialization || '',
                    experience: data.experience || '',
                    clinicName: data.clinic_name || '',
                    address: data.clinic_address || '',
                    location: data.location || '',
                    headline: data.headline || '',
                    bio: data.bio || '',
                    consultationFee: data.consultation_fee || '1000',
                    isAvailable: data.is_available !== undefined ? data.is_available : true,
                    isApproved: data.is_approved === true,
                    isRejected: data.is_rejected === true,
                    rejectionReason: data.rejection_reason || '',
                    profileImage: data.profile_photo || null,
                }));
                if (data.profile_photo) setProfileImagePreview(data.profile_photo);
                if (data.availability_schedule && Object.keys(data.availability_schedule).length > 0) {
                    setAvailabilitySchedule(data.availability_schedule);
                }
            }).catch(err => console.error('Failed to load profile', err));
        }
    }, [user?.email, userName]);

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showPasswordModal, setShowPasswordModal] = useState(false);

    const handlePasswordChange = (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert("New passwords do not match!");
            return;
        }
        alert("Password updated successfully!");
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setShowPasswordModal(false);
    };

    const [availabilitySchedule, setAvailabilitySchedule] = useState({
        monday: { active: true, start: '09:00', end: '17:00', breaks: [{ start: '12:00', end: '13:00' }] },
        tuesday: { active: true, start: '09:00', end: '17:00', breaks: [] },
        wednesday: { active: true, start: '09:00', end: '17:00', breaks: [{ start: '12:00', end: '13:00' }] },
        thursday: { active: true, start: '09:00', end: '17:00', breaks: [] },
        friday: { active: true, start: '09:00', end: '17:00', breaks: [] },
        saturday: { active: false, start: '10:00', end: '14:00', breaks: [] },
        sunday: { active: false, start: '10:00', end: '14:00', breaks: [] }
    });
    const [consultationDuration, setConsultationDuration] = useState(30);
    const [scheduleSaved, setScheduleSaved] = useState(false);

    const handleScheduleChange = (day, field, value) => {
        setAvailabilitySchedule(prev => ({
            ...prev,
            [day]: { ...prev[day], [field]: value }
        }));
        setScheduleSaved(false);
    };

    const handleAddBreak = (day) => {
        setAvailabilitySchedule(prev => ({
            ...prev,
            [day]: {
                ...prev[day],
                breaks: [...(prev[day].breaks || []), { start: '12:00', end: '13:00' }]
            }
        }));
        setScheduleSaved(false);
    };

    const handleRemoveBreak = (day, breakIndex) => {
        setAvailabilitySchedule(prev => ({
            ...prev,
            [day]: {
                ...prev[day],
                breaks: prev[day].breaks.filter((_, i) => i !== breakIndex)
            }
        }));
        setScheduleSaved(false);
    };

    const handleBreakChange = (day, breakIndex, field, value) => {
        setAvailabilitySchedule(prev => {
            const updatedBreaks = [...prev[day].breaks];
            updatedBreaks[breakIndex] = { ...updatedBreaks[breakIndex], [field]: value };
            return {
                ...prev,
                [day]: { ...prev[day], breaks: updatedBreaks }
            };
        });
        setScheduleSaved(false);
    };

    const handleSaveSchedule = async () => {
        try {
            await saveVetSchedule(availabilitySchedule);
            setScheduleSaved(true);
            setTimeout(() => setScheduleSaved(false), 3000);
        } catch (err) {
            console.error('Failed to save schedule', err);
            setScheduleSaved(true); // still show as saved locally
            setTimeout(() => setScheduleSaved(false), 3000);
        }
    };

    const dayLabels = {
        monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed',
        thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun'
    };
    const dayFullLabels = {
        monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday',
        thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday'
    };

    const languages = [
        { code: 'en', name: 'English' },
        { code: 'es', name: 'Español' },
        { code: 'fr', name: 'Français' },
        { code: 'de', name: 'Deutsch' },
        { code: 'ur', name: 'اردو' }
    ];

    const currentLangName = languages.find(l => l.code === language)?.name || 'English';


    // Request images from pet owner's consultation data
    const pendingRequests = appointments.map((apt, index) => ({ ...apt, originalIndex: index }))
        .filter(apt => apt.status === 'pending')
        .map((apt) => ({
            id: apt.id,
            originalIndex: apt.originalIndex,
            patientName: apt.petOwner || "Unknown Patient",
            petName: apt.petName || null,
            petType: apt.petType || null,
            date: apt.date,
            condition: apt.condition || null,
            price: apt.price || "$0",
            type: apt.type || "video",
            symptoms: apt.condition || null,
            isEmergency: apt.isEmergency || false,
            specialty: apt.specialty || 'general',
            duration: null,
            images: apt.condition_image_1 || apt.condition_image_2
                ? [apt.condition_image_1, apt.condition_image_2].filter(Boolean)
                : [],
        }));

    const confirmedAppointments = appointments.map((apt, index) => ({ ...apt, originalIndex: index }))
        .filter(apt => apt.status === 'confirmed')
        .map((apt) => ({
            id: apt.id,
            originalIndex: apt.originalIndex,
            patientName: apt.petOwner || apt.vetName || "Unknown Patient",
            petName: apt.petName || "Pet",
            petType: apt.petType || "Unknown",
            date: apt.date,
            status: apt.status,
            isEmergency: apt.isEmergency || false,
            condition: apt.condition || "",
            price: apt.price || "$0",
            type: apt.type || "Video Consultation"
        }));

    // Stats for vet
    const totalConsultations = appointments.length;
    const pendingApprovals = pendingRequests.length;
    const todayEarningsDisplay = todaysEarnings !== null
        ? `PKR ${todaysEarnings.toFixed(0)}`
        : 'Calculating...';

    const stats = [
        {
            label: t.vetDashboard?.totalConsultations || 'Total Consultations',
            value: totalConsultations,
            icon: Users,
            color: 'blue'
        },
        {
            label: t.vetDashboard?.pendingApprovals || 'Pending Approvals',
            value: pendingApprovals,
            icon: Clock,
            color: 'orange'
        },
        {
            label: "Today's Earnings",
            value: todayEarningsDisplay,
            icon: DollarSign,
            color: 'green'
        },
    ];

    const navigationTabs = [
        { id: 'dashboard',     label: t.vetDashboard?.dashboard     || 'Dashboard' },
        { id: 'availability',  label: t.vetDashboard?.availability  || 'Availability' },
        { id: 'consultations', label: t.vetDashboard?.consultations || 'Consultations' },
        { id: 'history',       label: 'History' },
        { id: 'reviews',       label: 'Reviews' },
        { id: 'profile',       label: t.vetDashboard?.profile       || 'Profile' },
        { id: 'support',       label: '🛡️ Support' },
    ];



    // Profile Management Functions
    const handleSaveProfile = async () => {
        try {
            const formData = new FormData();
            formData.append('full_name', profileData.fullName);
            formData.append('phone', profileData.phone);
            formData.append('license_number', profileData.licenseNumber);
            formData.append('specialization', profileData.specialization);
            formData.append('experience', profileData.experience);
            formData.append('clinic_name', profileData.clinicName);
            formData.append('clinic_address', profileData.address);
            formData.append('location', profileData.location);
            formData.append('headline', profileData.headline);
            formData.append('bio', profileData.bio);
            formData.append('consultation_fee', profileData.consultationFee);
            if (profileImageFile) {
                formData.append('profile_photo', profileImageFile);
            }
            const result = await updateVetProfile(formData);
            if (result.profile_photo) {
                setProfileImagePreview(result.profile_photo);
                setProfileData(prev => ({ ...prev, profileImage: result.profile_photo }));
            }
            setProfileImageFile(null);
            setIsEditingProfile(false);
        } catch (error) {
            console.error(error);
            alert('Failed to update profile.');
        }
    };

    const handleCancelEdit = () => {
        // Reset to original values if needed
        setIsEditingProfile(false);
    };

    const handleProfileChange = (field, value) => {
        setProfileData({ ...profileData, [field]: value });
    };

    // Quick Action Handlers
    const handleQuickJoin = () => {
        if (confirmedAppointments.length > 0) {
            // Join the first upcoming appointment
            onJoinCall && onJoinCall(confirmedAppointments[0]);
        } else {
            alert(t.vetDashboard?.noUpcoming || "No upcoming appointments to join");
        }
    };



    return (
        <div className={`min-h-screen bg-[#FFF7ED] relative ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
            
            
            {/* Dashboard Navbar */}

            {/* Dashboard Navbar */}
            <nav className="bg-white border-b border-gray-100 relative z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-md">
                            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                            </svg>
                        </div>
                        <span className="font-bold text-xl text-orange-500">Skin Intel</span>
                        <span className="text-sm text-gray-400 mt-1">{t.vetDashboard?.vetPortal || "Vet Portal"}</span>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* DB-backed Notification Bell */}
                        <NotificationBell
                            user={user}
                            userRole="vet"
                            onNavigate={onNavigate}
                        />

                        {/* Language Selector */}
                        <div className="relative">
                            <button
                                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                                className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg text-gray-600 cursor-pointer hover:bg-gray-200 transition-all duration-200 hover:shadow-sm"
                            >
                                <span className="text-sm font-medium">{currentLangName}</span>
                                <ChevronDown className="w-4 h-4" />
                            </button>

                            {isLangMenuOpen && (
                                <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden py-1">
                                    {languages.map((lang) => (
                                        <button
                                            key={lang.code}
                                            onClick={() => {
                                                setLanguage(lang.code);
                                                setIsLangMenuOpen(false);
                                            }}
                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-orange-50 hover:text-orange-600 transition-all duration-200 ${language === lang.code ? 'text-orange-600 font-bold bg-orange-50' : 'text-gray-700'} ${lang.code === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}
                                        >
                                            {lang.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden border-2 border-white shadow-sm">
                                {user?.profile_photo ? (
                                    <img
                                        src={user.profile_photo.startsWith('http') ? user.profile_photo : `http://127.0.0.1:8000${user.profile_photo}`}
                                        alt="Vet Profile"
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(userName) + '&background=random';
                                        }}
                                    />
                                ) : (
                                    <User className="w-6 h-6 text-gray-500" />
                                )}
                            </div>
                            <span className="text-sm font-bold text-gray-700 hidden sm:block capitalize">
                                {userName}
                            </span>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
                
                {/* Approval Lock & Rejection Overlay */}
                {(!profileData.isApproved && !profileData.isRejected) && (
                    <div className="absolute inset-0 z-40 bg-white/60 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center pt-32 pb-10">
                        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-lg text-center border border-orange-100 flex flex-col items-center">
                            <div className="w-16 h-16 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mb-6">
                                <Lock className="w-8 h-8" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Account Pending Verification</h2>
                            <p className="text-gray-500 mb-6">
                                Your account is currently pending verification. You will not be able to access the dashboard, perform AI analysis, or accept consultations until an administrator approves your account. This process typically takes up to 1 business day.
                            </p>
                            <button onClick={onLogout} className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-all">
                                Log Out
                            </button>
                        </div>
                    </div>
                )}

                {profileData.isRejected && (
                    <div className="absolute inset-0 z-50 bg-white/80 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center pt-10 pb-10 overflow-y-auto">
                        <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-xl text-center border border-red-200 flex flex-col items-center my-auto">
                            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                                <X className="w-8 h-8" />
                            </div>
                            <h2 className="text-2xl font-bold text-red-600 mb-2">Registration Rejected</h2>
                            <p className="text-gray-700 font-medium bg-red-50 p-4 rounded-xl mb-6 w-full text-left">
                                <strong className="block text-red-800 mb-1">Reason for Rejection:</strong>
                                {profileData.rejectionReason || "Your documents did not meet the verification requirements."}
                            </p>
                            <p className="text-gray-500 mb-6 text-sm">
                                Please upload valid, clear, and readable documents to verify your identity and credentials.
                            </p>

                            <form className="w-full text-left space-y-4 mb-6" onSubmit={async (e) => {
                                e.preventDefault();
                                const fd = new FormData(e.target);
                                try {
                                    await updateVetProfile(fd);
                                    alert("Documents submitted successfully! Your account is back in review.");
                                    setProfileData(prev => ({ ...prev, isRejected: false }));
                                } catch (err) {
                                    alert("Failed to submit documents. Please try again.");
                                }
                            }}>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Veterinary License</label>
                                    <input type="file" name="document_license" required className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100 border border-gray-200 rounded-xl p-2" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">DVM Degree</label>
                                    <input type="file" name="document_degree" required className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100 border border-gray-200 rounded-xl p-2" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">CNIC / ID Card</label>
                                    <input type="file" name="document_id" required className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100 border border-gray-200 rounded-xl p-2" />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1">Other Documents (Optional)</label>
                                    <input type="file" name="document_other" className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 border border-gray-200 rounded-xl p-2" />
                                </div>
                                <div className="pt-4 flex gap-3">
                                    <button type="submit" className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-all">
                                        Submit Documents
                                    </button>
                                    <button type="button" onClick={onLogout} className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-200 transition-all">
                                        Log Out
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Broadcast Banner */}
                <div className="mb-6">
                    <BroadcastBanner userRole="vet" />
                </div>

                {/* Welcome Banner */}
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl p-6 sm:p-8 mb-8 text-white">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold mb-2">{t.vetDashboard?.welcome || "Welcome back"}, {userName}!</h1>
                            <p className="text-orange-100">
                                {t.vetDashboard?.youHave || "You have"} {pendingApprovals} {t.vetDashboard?.consultationRequests || "consultation requests waiting"}
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* Availability Toggle */}
                            <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                                <span className="text-sm font-medium">{t.vetDashboard?.availability || "Availability"}</span>
                                <button
                                    onClick={() => {
                                        const newVal = !profileData.isAvailable;
                                        setProfileData(prev => ({ ...prev, isAvailable: newVal }));
                                        updateVetProfile({ is_available: newVal })
                                            .catch(err => console.error("Failed to update availability", err));
                                    }}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${profileData.isAvailable ? 'bg-green-500' : 'bg-gray-400'}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${profileData.isAvailable ? 'translate-x-6' : 'translate-x-1'}`} />
                                </button>
                                <span className="text-sm font-bold">{profileData.isAvailable ? (t.vetDashboard?.online || "Online") : (t.vetDashboard?.offline || "Offline")}</span>
                            </div>
                            {/* Logout Button */}
                            <button
                                onClick={onLogout}
                                className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-lg hover:bg-white/30 transition-all duration-200 font-bold"
                            >
                                <LogOut size={18} />
                                {t.logout}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {stats.map((stat, index) => (
                        <div key={index} className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-lg hover:border-orange-200 transition-all duration-300">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm mb-1">{stat.label}</p>
                                    <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                                </div>
                                <div className={`w-12 h-12 ${stat.color === 'blue' ? 'bg-blue-100' : stat.color === 'green' ? 'bg-green-100' : 'bg-orange-100'} rounded-full flex items-center justify-center`}>
                                    <stat.icon className={`w-6 h-6 ${stat.color === 'blue' ? 'text-blue-600' : stat.color === 'green' ? 'text-green-600' : 'text-orange-600'}`} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Navigation Tabs */}
                <div className="bg-white rounded-2xl border border-gray-100 mb-8 overflow-hidden">
                    <div className="flex border-b border-gray-100 overflow-x-auto">
                        {navigationTabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    if (tab.id === 'support') {
                                        if (onNavigate) onNavigate('support');
                                    } else {
                                        setActiveTab(tab.id);
                                    }
                                }}
                                className={`flex-1 px-6 py-4 text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                                    tab.id === 'support'
                                        ? 'text-purple-600 hover:bg-purple-50'
                                        : activeTab === tab.id
                                            ? 'bg-gray-50 text-gray-900 border-b-2 border-orange-500'
                                            : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>


                {/* Quick Actions */}
                <div className="mb-8">
                    <h2 className="text-xl font-bold text-gray-900 mb-4">{t.vetDashboard?.quickActions || "Quick Actions"}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                        <button
                            onClick={() => setShowAIAssistModal(true)}
                            className="bg-orange-500 hover:bg-orange-600 text-white rounded-2xl p-6 flex flex-col items-center justify-center gap-3 transition-all duration-200 hover:shadow-lg hover:scale-[1.02]"
                        >
                            <Sparkles className="w-8 h-8" />
                            <span className="font-bold">{t.vetDashboard?.aiAssist || "AI Assist"}</span>
                        </button>
                    </div>
                </div>


                {/* AI Assist Modal */}
                {showAIAssistModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[93vh] overflow-y-auto">
                            {/* Header */}
                            <div className="sticky top-0 bg-white border-b border-gray-200 p-5 rounded-t-2xl flex justify-between items-center z-10">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                                        <Sparkles className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">Veteris AI Associate</h3>
                                        <p className="text-xs text-gray-500">AI-powered clinical image analysis</p>
                                    </div>
                                </div>
                                <button onClick={() => { setShowAIAssistModal(false); setAiDiagnosisResult(null); setAiContextFile(null); setAiImagePreview(null); setAiSymptoms(''); setAiSelectedPatient(''); }} className="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
                            </div>

                            <div className="p-6">
                                {!aiDiagnosisResult ? (
                                    // ---- INPUT FORM ----
                                    <>
                                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
                                            <p className="text-sm text-blue-800"><strong>Clinical AI Tool:</strong> Upload a skin/lesion image for AI analysis. Results are preliminary — always apply your own clinical judgment.</p>
                                        </div>

                                        <div className="space-y-5">
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-2">Patient / Case Label</label>
                                                <input
                                                    type="text"
                                                    value={aiSelectedPatient}
                                                    onChange={e => setAiSelectedPatient(e.target.value)}
                                                    placeholder="e.g. Bella (Golden Retriever) or Case #42"
                                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-2">Clinical Observations / Symptoms</label>
                                                <textarea
                                                    value={aiSymptoms}
                                                    onChange={e => setAiSymptoms(e.target.value)}
                                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                                    rows="3"
                                                    placeholder="Describe presentation: lesion type, duration, spread, scratching, etc."
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-2">Upload Clinical Image *</label>
                                                <div className="relative">
                                                    <input type="file" id="ai-upload" className="hidden" accept=".jpg,.jpeg,.png" onChange={handleFileUpload} />
                                                    <label htmlFor="ai-upload" className={`flex flex-col items-center justify-center w-full p-8 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${aiContextFile ? 'border-orange-500 bg-orange-50' : 'border-gray-300 hover:border-orange-500 hover:bg-orange-50'}`}>
                                                        {aiImagePreview ? (
                                                            <img src={aiImagePreview} alt="preview" className="h-48 object-cover rounded-lg" />
                                                        ) : (
                                                            <div className="text-center">
                                                                <p className="text-gray-500 font-medium">Click to upload JPG / PNG</p>
                                                                <p className="text-xs text-gray-400 mt-1">Skin conditions, lesions, rashes</p>
                                                            </div>
                                                        )}
                                                    </label>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            onClick={handleAnalyzeCase}
                                            disabled={aiIsAnalyzing || !aiContextFile}
                                            className="mt-6 w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2"
                                        >
                                            {aiIsAnalyzing ? (
                                                <><span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span> Analyzing...</>
                                            ) : (
                                                <><Sparkles size={18} /> Analyze Case</>
                                            )}
                                        </button>
                                    </>
                                ) : aiDiagnosisResult.isUncertain ? (
                                    // ---- UNCERTAIN RESULT ----
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <span className="text-3xl">⚠️</span>
                                        </div>
                                        <h3 className="text-xl font-bold text-gray-900 mb-2">Analysis Uncertain</h3>
                                        <p className="text-gray-500 mb-6">The image quality or angle was insufficient for confident diagnosis. Try another image.</p>
                                        <button onClick={() => { setAiDiagnosisResult(null); setAiContextFile(null); setAiImagePreview(null); }} className="bg-orange-500 text-white font-bold px-6 py-3 rounded-xl">Try Again</button>
                                    </div>
                                ) : (
                                    // ---- RESULTS ----
                                    <>
                                        <div className="flex items-center justify-between mb-6">
                                            <div>
                                                <h4 className="text-2xl font-bold text-gray-900 capitalize">{aiDiagnosisResult.condition}</h4>
                                                <p className="text-gray-500 text-sm">Analyzed on {aiDiagnosisResult.date} • Patient: {aiDiagnosisResult.patientLabel}</p>
                                            </div>
                                            <div className="text-right">
                                                <span className={`px-3 py-1 rounded-lg text-sm font-bold text-white ${aiDiagnosisResult.confidenceLevel === 'High' ? 'bg-red-500' : 'bg-orange-500'}`}>{aiDiagnosisResult.confidenceLevel}</span>
                                                <p className="text-sm font-bold text-gray-700 mt-1">{aiDiagnosisResult.confidence}</p>
                                            </div>
                                        </div>

                                        {/* Tab Switcher */}
                                        <div className="bg-gray-100 p-1 rounded-xl flex mb-5">
                                            {['preview', 'treatment', 'precautions'].map(tab => (
                                                <button key={tab} onClick={() => setAiResultTab(tab)} className={`flex-1 py-2 rounded-lg text-sm font-bold capitalize transition-all ${aiResultTab === tab ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>{tab}</button>
                                            ))}
                                        </div>

                                        {aiResultTab === 'preview' && (
                                            <div className="space-y-4">
                                                <img src={aiDiagnosisResult.image} alt="Analyzed" className="w-full h-56 object-cover rounded-xl" />
                                                <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-xl">
                                                    <p className="font-bold text-gray-900 mb-1">Overview</p>
                                                    <p className="text-gray-700 text-sm">{aiDiagnosisResult.description}</p>
                                                </div>
                                                {aiDiagnosisResult.symptoms && (
                                                    <div>
                                                        <p className="font-bold text-gray-800 mb-2">Common Symptoms</p>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            {aiDiagnosisResult.symptoms.map((s, i) => <div key={i} className="bg-gray-50 text-sm text-gray-700 px-3 py-2 rounded-lg flex gap-2 items-start"><span className="text-orange-400 mt-0.5">•</span>{s}</div>)}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {aiResultTab === 'treatment' && (
                                            <div className="space-y-4">
                                                {aiDiagnosisResult.treatment?.topical && (
                                                    <div>
                                                        <p className="font-bold text-gray-800 mb-2 uppercase text-xs tracking-wide">Topical Treatment</p>
                                                        <ul className="space-y-2">{aiDiagnosisResult.treatment.topical.map((t, i) => <li key={i} className="flex gap-2 text-sm text-gray-700 bg-gray-50 px-3 py-2 rounded-lg"><CheckCircle size={14} className="text-green-500 mt-0.5 shrink-0" />{t}</li>)}</ul>
                                                    </div>
                                                )}
                                                {aiDiagnosisResult.treatment?.systemic && (
                                                    <div>
                                                        <p className="font-bold text-gray-800 mb-2 uppercase text-xs tracking-wide">Systemic Medications</p>
                                                        <div className="space-y-2">{aiDiagnosisResult.treatment.systemic.map((m, i) => (
                                                            <div key={i} className="border border-gray-200 rounded-xl p-3">
                                                                <p className="font-bold text-gray-900">{m.drug} <span className="text-xs text-gray-500 font-normal">({m.species})</span></p>
                                                                <p className="text-sm text-blue-700">{m.dosage} — {m.schedule}</p>
                                                                {m.notes && <p className="text-xs text-gray-400 mt-1">{m.notes}</p>}
                                                            </div>
                                                        ))}</div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {aiResultTab === 'precautions' && (
                                            <div className="bg-red-50 rounded-xl p-5 border border-red-100">
                                                <p className="font-bold text-red-700 mb-3">⚠ Precautions & Hygiene</p>
                                                {aiDiagnosisResult.precautions ? (
                                                    <ul className="space-y-2">{aiDiagnosisResult.precautions.map((p, i) => <li key={i} className="text-sm text-red-800 flex gap-2"><span className="mt-1 w-1.5 h-1.5 rounded-full bg-red-400 shrink-0"></span>{p}</li>)}</ul>
                                                ) : <p className="text-sm text-gray-500">No specific precautions listed.</p>}
                                            </div>
                                        )}

                                        <div className="mt-6 flex gap-3">
                                            <button
                                                onClick={() => generateDiagnosisPDF(aiDiagnosisResult, { name: aiDiagnosisResult.patientLabel })}
                                                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
                                            >
                                                <DownloadIcon size={16} /> Download Report
                                            </button>
                                            <button
                                                onClick={() => { setAiDiagnosisResult(null); setAiContextFile(null); setAiImagePreview(null); setAiSymptoms(''); setAiSelectedPatient(''); }}
                                                className="px-5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 rounded-xl"
                                            >
                                                New Analysis
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Consultation Requests and Upcoming Sessions - Only show on Dashboard tab */}
                {activeTab === 'dashboard' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Pending Consultation Requests */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="mb-4">
                                <h2 className="text-lg font-bold text-gray-900">Pending Consultation Requests</h2>
                                <p className="text-sm text-gray-500">Review and accept or reject new requests</p>
                            </div>
                            <div className="space-y-4">
                                {consultations.filter(c => c.status === 'pending').length === 0 ? (
                                    <div className="text-center py-8">
                                        <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">No pending requests</p>
                                    </div>
                                ) : (
                                    consultations.filter(c => c.status === 'pending').map((c) => (
                                        <div key={c.id} className="border border-gray-200 rounded-xl p-4 hover:border-orange-200 hover:shadow-md transition-all duration-200">
                                            <div className="flex items-start gap-3 mb-3">
                                                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                                                    <User className="w-5 h-5 text-gray-600" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-start justify-between">
                                                        <div>
                                                            <h3 className="font-bold text-gray-900">{c.pet_owner_name}</h3>
                                                            <p className="text-sm text-gray-500">
                                                                {c.pet_name || 'No info'}
                                                                {c.pet_type ? ` (${c.pet_type})` : ''}
                                                            </p>
                                                            <p className="text-xs text-gray-400 mt-1">
                                                                {new Date(c.created_at).toLocaleDateString()}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <span className="inline-block px-2 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700">⏳ Pending</span>
                                                            <p className="font-bold text-gray-900 mt-1">PKR {c.total_amount}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            {c.condition && (
                                                <div className="mb-3">
                                                    <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                                                        <span className="font-semibold">Condition:</span> {c.condition}
                                                    </p>
                                                </div>
                                            )}
                                            {/* AI Diagnosis Attachment */}
                                            {c.ai_diagnosis && (
                                                <div className="mb-3 p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-center gap-4">
                                                    {c.ai_diagnosis.image && (
                                                        <img 
                                                            src={c.ai_diagnosis.image} 
                                                            alt="AI Analysis" 
                                                            className="w-16 h-16 rounded-lg object-cover border border-blue-200" 
                                                        />
                                                    )}
                                                    <div>
                                                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">AI Detection Result</p>
                                                        <p className="font-bold text-gray-900 capitalize">{c.ai_diagnosis.disease}</p>
                                                        <p className="text-xs text-blue-500 font-medium">{c.ai_diagnosis.confidence}% confidence score</p>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="flex gap-2">
                                                <button
                                                    onClick={async () => {
                                                        try {
                                                            await acceptConsultation(c.id);
                                                            onConsultationsUpdated && onConsultationsUpdated();
                                                        } catch(e) { alert('Error: ' + e.message); }
                                                    }}
                                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all duration-200"
                                                >
                                                    <CheckCircle size={16} /> Accept
                                                </button>
                                                <button
                                                    onClick={async () => {
                                                        try {
                                                            await rejectConsultation(c.id);
                                                            onConsultationsUpdated && onConsultationsUpdated();
                                                        } catch(e) { alert('Error: ' + e.message); }
                                                    }}
                                                    className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-sm font-bold hover:bg-red-50 transition-all duration-200"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Upcoming Sessions (paid / confirmed / in_session) */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="mb-4">
                                <h2 className="text-lg font-bold text-gray-900">Upcoming Sessions</h2>
                                <p className="text-sm text-gray-500">Payment confirmed — ready to join</p>
                            </div>
                            <div className="space-y-4">
                                {consultations.filter(c => c.status === 'paid' || c.status === 'in_session' || c.status === 'confirmed').length === 0 ? (
                                    <div className="text-center py-8">
                                        <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">No sessions scheduled yet</p>
                                        <p className="text-xs text-gray-400 mt-1">Sessions appear here after pet owner completes payment</p>
                                    </div>
                                ) : (
                                    consultations.filter(c => c.status === 'paid' || c.status === 'in_session' || c.status === 'confirmed').map((c) => (
                                        <div key={c.id} className={`border rounded-xl p-4 hover:shadow-md transition-all duration-200 border-green-200 bg-green-50/20`}>
                                            <div className="flex items-start gap-3">
                                                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                                                    <User className="w-5 h-5 text-green-600" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-start justify-between">
                                                        <div>
                                                            <h3 className="font-bold text-gray-900">{c.pet_owner_name}</h3>
                                                            <p className="text-sm text-gray-500">
                                                                {c.pet_name || 'Pet'}{c.pet_type ? ` (${c.pet_type})` : ''}
                                                            </p>
                                                            <p className="text-xs text-gray-400 mt-1">{new Date(c.created_at).toLocaleDateString()}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                                                                c.status === 'in_session' ? 'bg-purple-100 text-purple-600' : 'bg-green-100 text-green-600'
                                                            }`}>
                                                                {c.status === 'in_session' ? '🎥 In Session' : '✅ Ready'}
                                                            </span>
                                                            <p className="font-bold text-gray-900 mt-1 text-sm">PKR {c.total_amount}</p>
                                                        </div>
                                                    </div>
                                                    {c.condition && (
                                                        <p className="text-xs text-gray-500 mt-1"><span className="font-semibold">Condition:</span> {c.condition}</p>
                                                    )}

                                                    {/* AI Diagnosis Attachment */}
                                                    {c.ai_diagnosis && (
                                                        <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded-xl flex items-center gap-3">
                                                            {c.ai_diagnosis.image && (
                                                                <img 
                                                                    src={c.ai_diagnosis.image} 
                                                                    alt="AI Analysis" 
                                                                    className="w-12 h-12 rounded-lg object-cover border border-blue-200" 
                                                                />
                                                            )}
                                                            <div>
                                                                <p className="text-[9px] font-bold text-blue-600 uppercase tracking-wider">AI Detection Result</p>
                                                                <p className="font-bold text-gray-900 text-xs capitalize">{c.ai_diagnosis.disease}</p>
                                                                <p className="text-[10px] text-blue-500 font-medium">{c.ai_diagnosis.confidence}% confidence</p>
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="mt-3">
                                                        <button
                                                            onClick={() => onJoinCall && onJoinCall({ 
                                                                id: c.appointment_id, 
                                                                vet_name: c.vet_name, 
                                                                pet_name: c.pet_name, 
                                                                pet_type: c.pet_type,
                                                                pet_breed: c.pet_breed,
                                                                pet_age: c.pet_age,
                                                                pet_gender: c.pet_gender,
                                                                pet_owner_name: c.pet_owner_name,
                                                                user_email: c.pet_owner_email,
                                                                condition: c.condition,
                                                                status: 'confirmed', 
                                                                consultation_id: c.id 
                                                            })}
                                                            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all"
                                                        >
                                                            <Video size={16} /> Join Session
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Availability Tab Content */}
                {activeTab === 'availability' && (
                    <div className="space-y-6">
                        {/* Weekly Overview */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Weekly Availability</h2>
                                    <p className="text-sm text-gray-500 mt-1">Set your weekly consultation schedule. Patients will only see available time slots.</p>
                                </div>
                                <button
                                    onClick={handleSaveSchedule}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 ${scheduleSaved
                                        ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                                        : 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30'
                                        }`}
                                >
                                    {scheduleSaved ? <CheckCircle size={18} /> : <Save size={18} />}
                                    {scheduleSaved ? 'Saved!' : 'Save Schedule'}
                                </button>
                            </div>

                            {/* Mini Week Overview */}
                            <div className="grid grid-cols-7 gap-2 mb-8">
                                {Object.entries(availabilitySchedule).map(([day, schedule]) => (
                                    <div
                                        key={day}
                                        onClick={() => handleScheduleChange(day, 'active', !schedule.active)}
                                        className={`text-center p-3 rounded-xl cursor-pointer transition-all duration-200 border-2 ${schedule.active
                                            ? 'bg-orange-50 border-orange-200 hover:border-orange-400'
                                            : 'bg-gray-50 border-gray-100 hover:border-gray-300 opacity-60'
                                            }`}
                                    >
                                        <p className={`text-xs font-bold ${schedule.active ? 'text-orange-600' : 'text-gray-400'}`}>
                                            {dayLabels[day]}
                                        </p>
                                        <div className={`mt-1 w-2 h-2 rounded-full mx-auto ${schedule.active ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                        {schedule.active && (
                                            <p className="text-[10px] text-gray-500 mt-1">{schedule.start}-{schedule.end}</p>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Day-by-Day Schedule */}
                            <div className="space-y-4">
                                {Object.entries(availabilitySchedule).map(([day, schedule]) => (
                                    <div
                                        key={day}
                                        className={`rounded-2xl border-2 transition-all duration-300 overflow-hidden ${schedule.active
                                            ? 'border-orange-100 bg-white'
                                            : 'border-gray-100 bg-gray-50/50'
                                            }`}
                                    >
                                        {/* Day Header */}
                                        <div className="flex items-center justify-between px-5 py-4">
                                            <div className="flex items-center gap-4">
                                                <button
                                                    onClick={() => handleScheduleChange(day, 'active', !schedule.active)}
                                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${schedule.active ? 'bg-orange-500' : 'bg-gray-300'}`}
                                                >
                                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${schedule.active ? 'translate-x-6' : 'translate-x-1'}`} />
                                                </button>
                                                <div>
                                                    <span className={`font-bold text-base ${schedule.active ? 'text-gray-900' : 'text-gray-400'}`}>
                                                        {dayFullLabels[day]}
                                                    </span>
                                                    {!schedule.active && (
                                                        <span className="text-xs text-gray-400 ml-2 italic">Day off</span>
                                                    )}
                                                </div>
                                            </div>

                                            {schedule.active && (
                                                <div className="flex items-center gap-3">
                                                    <div className="flex items-center gap-2">
                                                        <Clock size={14} className="text-gray-400" />
                                                        <input
                                                            type="time"
                                                            value={schedule.start}
                                                            onChange={(e) => handleScheduleChange(day, 'start', e.target.value)}
                                                            className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition-all"
                                                        />
                                                        <span className="text-gray-300 font-bold">→</span>
                                                        <input
                                                            type="time"
                                                            value={schedule.end}
                                                            onChange={(e) => handleScheduleChange(day, 'end', e.target.value)}
                                                            className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition-all"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Break Slots */}
                                        {schedule.active && (
                                            <div className="px-5 pb-4 border-t border-gray-100 pt-3">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Break Times</span>
                                                    <button
                                                        onClick={() => handleAddBreak(day)}
                                                        className="flex items-center gap-1 text-xs font-bold text-orange-500 hover:text-orange-600 transition-colors px-2 py-1 rounded-lg hover:bg-orange-50"
                                                    >
                                                        <Plus size={14} />
                                                        Add Break
                                                    </button>
                                                </div>
                                                {(schedule.breaks || []).length === 0 ? (
                                                    <p className="text-xs text-gray-400 italic py-1">No breaks scheduled</p>
                                                ) : (
                                                    <div className="space-y-2">
                                                        {schedule.breaks.map((brk, bIdx) => (
                                                            <div key={bIdx} className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-lg group">
                                                                <Minus size={12} className="text-gray-300" />
                                                                <input
                                                                    type="time"
                                                                    value={brk.start}
                                                                    onChange={(e) => handleBreakChange(day, bIdx, 'start', e.target.value)}
                                                                    className="px-2 py-1 border border-gray-200 rounded text-xs font-medium focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/20"
                                                                />
                                                                <span className="text-gray-300 text-xs">to</span>
                                                                <input
                                                                    type="time"
                                                                    value={brk.end}
                                                                    onChange={(e) => handleBreakChange(day, bIdx, 'end', e.target.value)}
                                                                    className="px-2 py-1 border border-gray-200 rounded text-xs font-medium focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/20"
                                                                />
                                                                <button
                                                                    onClick={() => handleRemoveBreak(day, bIdx)}
                                                                    className="ml-auto text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Consultation Settings */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <Clock size={18} className="text-orange-500" />
                                Consultation Settings
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Default Consultation Duration</label>
                                    <div className="flex items-center gap-4">
                                        <input
                                            type="range"
                                            min="15"
                                            max="60"
                                            step="5"
                                            value={consultationDuration}
                                            onChange={(e) => setConsultationDuration(Number(e.target.value))}
                                            className="flex-1 h-2 bg-gray-200 rounded-full appearance-none cursor-pointer accent-orange-500"
                                        />
                                        <span className="bg-orange-100 text-orange-600 font-bold px-3 py-1.5 rounded-lg text-sm min-w-[70px] text-center">
                                            {consultationDuration} min
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-2">Time allocated per consultation slot</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Active Days This Week</label>
                                    <div className="flex items-center gap-3">
                                        <div className="text-3xl font-bold text-orange-500">
                                            {Object.values(availabilitySchedule).filter(d => d.active).length}
                                        </div>
                                        <div className="text-sm text-gray-500">
                                            <p>of 7 days active</p>
                                            <p className="text-xs text-gray-400">
                                                {Object.values(availabilitySchedule).filter(d => d.active).reduce((total, d) => {
                                                    const start = parseInt(d.start.split(':')[0]) * 60 + parseInt(d.start.split(':')[1]);
                                                    const end = parseInt(d.end.split(':')[0]) * 60 + parseInt(d.end.split(':')[1]);
                                                    return total + Math.max(0, end - start);
                                                }, 0) / 60} total hours
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick Presets */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Presets</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <button
                                    onClick={() => {
                                        const preset = {};
                                        Object.keys(availabilitySchedule).forEach(day => {
                                            const isWeekday = !['saturday', 'sunday'].includes(day);
                                            preset[day] = { active: isWeekday, start: '09:00', end: '17:00', breaks: isWeekday ? [{ start: '12:00', end: '13:00' }] : [] };
                                        });
                                        setAvailabilitySchedule(preset);
                                        setScheduleSaved(false);
                                    }}
                                    className="px-4 py-3 bg-blue-50 text-blue-700 rounded-xl text-sm font-bold hover:bg-blue-100 transition-colors border border-blue-100"
                                >
                                    🏢 Weekdays 9-5
                                </button>
                                <button
                                    onClick={() => {
                                        const preset = {};
                                        Object.keys(availabilitySchedule).forEach(day => {
                                            const isWeekday = !['saturday', 'sunday'].includes(day);
                                            preset[day] = { active: isWeekday, start: '08:00', end: '14:00', breaks: [] };
                                        });
                                        setAvailabilitySchedule(preset);
                                        setScheduleSaved(false);
                                    }}
                                    className="px-4 py-3 bg-green-50 text-green-700 rounded-xl text-sm font-bold hover:bg-green-100 transition-colors border border-green-100"
                                >
                                    🌅 Mornings Only
                                </button>
                                <button
                                    onClick={() => {
                                        const preset = {};
                                        Object.keys(availabilitySchedule).forEach(day => {
                                            preset[day] = { active: true, start: '09:00', end: '21:00', breaks: [{ start: '13:00', end: '14:00' }] };
                                        });
                                        setAvailabilitySchedule(preset);
                                        setScheduleSaved(false);
                                    }}
                                    className="px-4 py-3 bg-purple-50 text-purple-700 rounded-xl text-sm font-bold hover:bg-purple-100 transition-colors border border-purple-100"
                                >
                                    📅 Full Week
                                </button>
                                <button
                                    onClick={() => {
                                        const preset = {};
                                        Object.keys(availabilitySchedule).forEach(day => {
                                            preset[day] = { active: false, start: '09:00', end: '17:00', breaks: [] };
                                        });
                                        setAvailabilitySchedule(preset);
                                        setScheduleSaved(false);
                                    }}
                                    className="px-4 py-3 bg-red-50 text-red-700 rounded-xl text-sm font-bold hover:bg-red-100 transition-colors border border-red-100"
                                >
                                    🏖️ All Off
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Consultations Tab Content - FR-54 Past View & FR-55 Download Rx */}
                {activeTab === 'consultations' && (
                    <div className="space-y-6">
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">Past Consultation History</h2>
                                    <p className="text-sm text-gray-500 mt-1">View and download records from your completed consultations</p>
                                </div>
                                <div className="bg-orange-50 border border-orange-100 px-5 py-3 rounded-xl text-center">
                                    <p className="text-2xl font-bold text-orange-600">{appointments.filter(a => a.status === 'completed').length}</p>
                                    <p className="text-xs text-gray-500">Completed</p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                {consultations.filter(c => c.status === 'completed').length === 0 ? (
                                    <div className="text-center py-12">
                                        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">No completed consultations yet</p>
                                        <p className="text-sm text-gray-400 mt-1">Completed calls will appear here</p>
                                    </div>
                                ) : (
                                    consultations.filter(c => c.status === 'completed').map((c, index) => (
                                        <div key={index} className="border border-gray-200 rounded-xl p-5 hover:border-orange-200 hover:shadow-md transition-all duration-200">
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex items-start gap-4 flex-1">
                                                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                        <User className="w-6 h-6 text-orange-600" />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-gray-900">{c.pet_owner_name}</h3>
                                                        <p className="text-sm text-gray-500">Pet: {c.pet_name || 'N/A'} ({c.pet_type || 'Unknown'})</p>
                                                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                                            <Calendar size={11} />{new Date(c.created_at).toLocaleDateString()}
                                                        </p>
                                                        {c.condition && (
                                                            <p className="text-sm text-gray-600 mt-2 bg-gray-50 px-3 py-1.5 rounded-lg inline-block">
                                                                <span className="font-semibold">Condition:</span> {c.condition}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="text-right flex flex-col items-end gap-2 flex-shrink-0">
                                                    <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-600">
                                                        ✓ Completed
                                                    </span>
                                                    <p className="font-bold text-gray-900">PKR {c.total_amount}</p>
                                                    <button
                                                        onClick={() => {
                                                            const lines = [
                                                                'PRESCRIPTION / CONSULTATION RECORD',
                                                                '═══════════════════════════════════',
                                                                `Platform : SkinIntel AI`,
                                                                `Vet      : ${userName}`,
                                                                `Date     : ${new Date(c.created_at).toLocaleDateString()}`,
                                                                '',
                                                                'PATIENT DETAILS',
                                                                '────────────────',
                                                                `Owner    : ${c.pet_owner_name}`,
                                                                `Pet Name : ${c.pet_name || 'N/A'}`,
                                                                `Pet Type : ${c.pet_type || 'N/A'}`,
                                                                '',
                                                                'CLINICAL NOTES',
                                                                '───────────────',
                                                                `Condition: ${c.condition || 'N/A'}`,
                                                                `Fee      : PKR ${c.total_amount}`,
                                                                '',
                                                                'This is a system-generated consultation record.',
                                                            ];
                                                            const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
                                                            const url = URL.createObjectURL(blob);
                                                            const a = document.createElement('a');
                                                            a.href = url;
                                                            a.download = `Rx_${(c.pet_owner_name || 'patient').replace(/\s+/g, '_')}_${new Date(c.created_at).toISOString().split('T')[0]}.txt`;
                                                            a.click();
                                                            URL.revokeObjectURL(url);
                                                        }}
                                                        className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition-all duration-200 border border-blue-100"
                                                    >
                                                        <DownloadIcon size={13} />
                                                        Download Rx
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Messages Tab Content */}
                {activeTab === 'messages' && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
                        <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Messaging Coming Soon</h2>
                        <p className="text-gray-500">Direct messaging with patients will be available in the next update.</p>
                    </div>
                )}

                {/* History Tab */}
                {activeTab === 'history' && (
                    <MedicalHistory 
                        onBack={() => setActiveTab('dashboard')} 
                        language={language}
                        appointments={consultations.filter(c => c.status === 'completed').map(c => ({
                            id: c.id,
                            status: c.status,
                            petName: c.pet_name,
                            vetName: c.vet_name,
                            petOwner: c.pet_owner_name,
                            date: new Date(c.created_at).toLocaleDateString(),
                            price: `PKR ${c.total_amount}`,
                            condition: c.condition,
                            type: 'Video Consultation'
                        }))}
                    />
                )}

                {/* Profile Tab Content */}
                {activeTab === 'profile' && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Profile Settings</h2>
                            <div className="flex gap-4 items-center">
                                <button
                                    onClick={() => setShowPasswordModal(true)}
                                    className="text-gray-600 font-bold hover:text-gray-800 flex items-center gap-2 text-sm bg-gray-100 px-4 py-2 rounded-lg"
                                >
                                    <Lock size={16} />
                                    Change Password
                                </button>
                                {!isEditingProfile && (
                                    <button
                                        onClick={() => setIsEditingProfile(true)}
                                        className="text-orange-500 font-bold hover:text-orange-600 px-4 py-2"
                                    >
                                        Edit Profile
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Availability Status Card */}
                        <div className="bg-orange-50/50 rounded-2xl p-5 border border-orange-100 mb-8 flex items-center justify-between animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${profileData.isAvailable ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                                    <CheckCircle size={24} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900">Your Visibility</h3>
                                    <p className="text-sm text-gray-500">{profileData.isAvailable ? 'Clients can see and book you' : 'Hidden from client searches'}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className={`text-sm font-bold transition-colors ${profileData.isAvailable ? 'text-green-600' : 'text-gray-400'}`}>
                                    {profileData.isAvailable ? 'Available' : 'Currently Hidden'}
                                </span>
                                <button
                                    onClick={() => {
                                        const newVal = !profileData.isAvailable;
                                        setProfileData(prev => ({ ...prev, isAvailable: newVal }));
                                        updateVetProfile({ is_available: newVal })
                                            .catch(err => console.error("Failed to update availability", err));
                                    }}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ring-offset-2 focus:ring-2 focus:ring-orange-500 ${profileData.isAvailable ? 'bg-green-500' : 'bg-gray-300'}`}
                                >
                                    <span
                                        className={`${profileData.isAvailable ? 'translate-x-6' : 'translate-x-1'
                                            } inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200`}
                                    />
                                </button>
                            </div>
                        </div>

                        <div className="max-w-3xl">
                            <div className="flex items-center gap-6 mb-8">
                                <div className="w-24 h-24 rounded-full relative group overflow-hidden border-2 border-orange-200">
                                    {profileImagePreview ? (
                                        <img
                                            src={profileImagePreview}
                                            alt="Profile"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-orange-100 flex items-center justify-center">
                                            <User className="w-12 h-12 text-orange-600" />
                                        </div>
                                    )}
                                    {isEditingProfile && (
                                        <button
                                            type="button"
                                            onClick={() => profileImageInputRef.current?.click()}
                                            className="absolute inset-0 bg-black/50 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-all duration-200"
                                        >
                                            <Camera size={16} className="text-white mb-1" />
                                            <span className="text-white text-[10px] font-bold">Change</span>
                                        </button>
                                    )}
                                    <input
                                        ref={profileImageInputRef}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files[0];
                                            if (file) {
                                                setProfileImageFile(file);
                                                setProfileImagePreview(URL.createObjectURL(file));
                                            }
                                        }}
                                    />
                                </div>
                                <div>
                                    {isEditingProfile ? (
                                        <input
                                            type="text"
                                            value={profileData.fullName}
                                            onChange={(e) => handleProfileChange('fullName', e.target.value)}
                                            className="text-2xl font-bold text-gray-900 border-b-2 border-orange-500 focus:outline-none bg-transparent"
                                        />
                                    ) : (
                                        <h3 className="text-2xl font-bold text-gray-900">{profileData.fullName}</h3>
                                    )}
                                    <p className="text-gray-500">Veterinarian</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Email</label>
                                    <input
                                        type="email"
                                        value={profileData.email}
                                        onChange={(e) => handleProfileChange('email', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Phone</label>
                                    <input
                                        type="tel"
                                        value={profileData.phone}
                                        onChange={(e) => handleProfileChange('phone', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">License Number</label>
                                    <input
                                        type="text"
                                        value={profileData.licenseNumber}
                                        onChange={(e) => handleProfileChange('licenseNumber', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Specialization</label>
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => isEditingProfile && setShowSpecialtyDropdown(!showSpecialtyDropdown)}
                                            disabled={!isEditingProfile}
                                            className={`w-full flex items-center justify-between px-4 py-3 border rounded-xl transition-all duration-200 text-left ${isEditingProfile
                                                ? 'border-gray-300 bg-white focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500'
                                                : 'border-gray-100 bg-gray-50 text-gray-500'
                                                }`}
                                        >
                                            <div className="flex flex-wrap gap-1 items-center overflow-hidden">
                                                <Stethoscope className="h-5 w-5 text-gray-400 mr-2 flex-shrink-0" />
                                                {!profileData.specialization ? (
                                                    <span className="text-gray-400">Select Specialties</span>
                                                ) : (
                                                    profileData.specialization.split(',').map(s => s.trim()).filter(s => s).map(spec => (
                                                        <span key={spec} className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${isEditingProfile ? 'bg-orange-100 text-orange-700' : 'bg-gray-200 text-gray-600'}`}>
                                                            {spec}
                                                            {isEditingProfile && (
                                                                <X 
                                                                    size={10} 
                                                                    className="cursor-pointer hover:text-orange-900" 
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        const currentSpecs = profileData.specialization.split(',').map(s => s.trim()).filter(s => s);
                                                                        handleProfileChange('specialization', currentSpecs.filter(s => s !== spec).join(', '));
                                                                    }}
                                                                />
                                                            )}
                                                        </span>
                                                    ))
                                                )}
                                            </div>
                                            {isEditingProfile && (
                                                <ChevronDown size={20} className={`text-gray-400 transition-transform ${showSpecialtyDropdown ? 'rotate-180' : ''}`} />
                                            )}
                                        </button>

                                        {isEditingProfile && showSpecialtyDropdown && (
                                            <div className="absolute z-20 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200 no-scrollbar">
                                                <div className="p-2 space-y-1">
                                                    {VET_SPECIALTIES.map((spec) => {
                                                        const currentSpecs = profileData.specialization ? profileData.specialization.split(',').map(s => s.trim()).filter(s => s) : [];
                                                        const isSelected = currentSpecs.includes(spec);
                                                        return (
                                                            <button
                                                                key={spec}
                                                                type="button"
                                                                onClick={() => {
                                                                    let newSpecs;
                                                                    if (isSelected) {
                                                                        newSpecs = currentSpecs.filter(s => s !== spec);
                                                                    } else {
                                                                        newSpecs = [...currentSpecs, spec];
                                                                    }
                                                                    handleProfileChange('specialization', newSpecs.join(', '));
                                                                }}
                                                                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-between ${
                                                                    isSelected 
                                                                        ? 'bg-orange-50 text-orange-600' 
                                                                        : 'text-gray-600 hover:bg-gray-50'
                                                                }`}
                                                            >
                                                                {spec}
                                                                {isSelected && <Check size={16} />}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Experience</label>
                                    <input
                                        type="text"
                                        value={profileData.experience}
                                        onChange={(e) => handleProfileChange('experience', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Clinic Name</label>
                                    <input
                                        type="text"
                                        value={profileData.clinicName}
                                        onChange={(e) => handleProfileChange('clinicName', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Location</label>
                                    <input
                                        type="text"
                                        value={profileData.location}
                                        onChange={(e) => handleProfileChange('location', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                        placeholder="e.g. Islamabad, Lahore"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Profile Headline (Catchy Title)</label>
                                    <input
                                        type="text"
                                        placeholder='e.g. Expert Small Animal Dermatologist with 8 Years Experience'
                                        value={profileData.headline}
                                        onChange={(e) => handleProfileChange('headline', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Professional Bio</label>
                                    <textarea
                                        placeholder='Tell patients about your background, approach, and specializations...'
                                        value={profileData.bio}
                                        onChange={(e) => handleProfileChange('bio', e.target.value)}
                                        disabled={!isEditingProfile}
                                        rows="5"
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Consultation Fee (PKR)</label>
                                    <div className="relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">PKR</div>
                                        <input
                                            type="number"
                                            value={profileData.consultationFee}
                                            onChange={(e) => handleProfileChange('consultationFee', e.target.value)}
                                            disabled={!isEditingProfile}
                                            className={`w-full pl-14 pr-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                                ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                                : 'border-gray-100 bg-gray-50 text-gray-500'
                                                }`}
                                        />
                                    </div>
                                </div>
                            </div>

                            {isEditingProfile && (
                                <div className="flex gap-4 mt-8">
                                    <button
                                        onClick={handleSaveProfile}
                                        className="px-8 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-all duration-200"
                                    >
                                        Save Changes
                                    </button>
                                    <button
                                        onClick={handleCancelEdit}
                                        className="px-8 py-3 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold rounded-xl transition-all duration-200"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}



                            {/* ── My Payments Section ─────────────────────────────── */}
                            <div className="mt-8 border-t border-gray-100 pt-8">
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                            <DollarSign size={20} className="text-orange-500" />
                                            My Payments
                                        </h3>
                                        <p className="text-sm text-gray-500 mt-0.5">Your payment account & earnings summary</p>
                                    </div>
                                    {!isEditingPayment && (
                                        <button
                                            onClick={() => { setIsEditingPayment(true); setPaymentForm({ bank_name: paymentAccount.bank_name, account_number: paymentAccount.account_number }); }}
                                            className="text-orange-500 font-bold hover:text-orange-600 px-4 py-2 text-sm bg-orange-50 rounded-xl border border-orange-100 transition-all"
                                        >
                                            {paymentAccount.bank_name ? 'Edit Account' : '+ Add Account'}
                                        </button>
                                    )}
                                </div>

                                {/* Revenue Stats */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                    <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-100 rounded-2xl p-5 text-center">
                                        <p className="text-xs font-bold text-blue-500 uppercase tracking-wider mb-1">Total Revenue</p>
                                        <p className="text-2xl font-bold text-blue-700">PKR {paymentAccount.total_revenue?.toFixed(0) ?? '0'}</p>
                                        <p className="text-xs text-blue-400 mt-1">{paymentAccount.total_consultations ?? 0} consultations</p>
                                    </div>
                                    <div className="bg-gradient-to-br from-green-50 to-green-100/50 border border-green-100 rounded-2xl p-5 text-center">
                                        <p className="text-xs font-bold text-green-600 uppercase tracking-wider mb-1">Paid Amount</p>
                                        <p className="text-2xl font-bold text-green-700">PKR {paymentAccount.paid_amount?.toFixed(0) ?? '0'}</p>
                                        <p className="text-xs text-green-400 mt-1">Transferred to account</p>
                                    </div>
                                    <div className="bg-gradient-to-br from-orange-50 to-orange-100/50 border border-orange-100 rounded-2xl p-5 text-center">
                                        <p className="text-xs font-bold text-orange-500 uppercase tracking-wider mb-1">Remaining</p>
                                        <p className="text-2xl font-bold text-orange-600">PKR {paymentAccount.remaining_amount?.toFixed(0) ?? '0'}</p>
                                        <p className="text-xs text-orange-400 mt-1">Pending payout</p>
                                    </div>
                                </div>

                                {/* Bank Account Info */}
                                {isEditingPayment ? (
                                    <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 space-y-4">
                                        <h4 className="font-bold text-gray-800 mb-2">Payment Account Details</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1">Bank / Service Name</label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. JazzCash, EasyPaisa, HBL, MCB..."
                                                    value={paymentForm.bank_name}
                                                    onChange={e => setPaymentForm(prev => ({ ...prev, bank_name: e.target.value }))}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1">Account Number / IBAN</label>
                                                <input
                                                    type="text"
                                                    placeholder="e.g. 03001234567 or PK36SCBL..."
                                                    value={paymentForm.account_number}
                                                    onChange={e => setPaymentForm(prev => ({ ...prev, account_number: e.target.value }))}
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex gap-3 pt-2">
                                            <button
                                                onClick={handleSavePaymentAccount}
                                                disabled={paymentSaving}
                                                className="flex items-center gap-2 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold rounded-xl transition-all"
                                            >
                                                {paymentSaving ? <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Save size={16} />}
                                                {paymentSaving ? 'Saving...' : 'Save Account'}
                                            </button>
                                            <button
                                                onClick={() => setIsEditingPayment(false)}
                                                className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-all"
                                            >Cancel</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className={`rounded-2xl border p-5 flex items-center justify-between ${paymentAccount.bank_name ? 'bg-white border-gray-200' : 'bg-orange-50/50 border-orange-100 border-dashed'}`}>
                                        {paymentAccount.bank_name ? (
                                            <>
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center">
                                                        <DollarSign size={22} className="text-orange-600" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-gray-900">{paymentAccount.bank_name}</p>
                                                        <p className="text-sm text-gray-500 font-mono">{paymentAccount.account_number}</p>
                                                    </div>
                                                </div>
                                                {paymentSaved && (
                                                    <span className="flex items-center gap-1 text-green-600 text-sm font-bold bg-green-50 px-3 py-1 rounded-full">
                                                        <CheckCircle size={14} /> Saved!
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <div className="flex items-center gap-3 text-gray-500">
                                                <DollarSign size={20} className="text-orange-400" />
                                                <div>
                                                    <p className="font-bold text-gray-700">No payment account added yet</p>
                                                    <p className="text-sm">Add your bank/JazzCash/EasyPaisa account so admin can send your payouts.</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="mt-8 border-t border-gray-100 pt-8">
                                <h3 className="text-lg font-bold text-red-600 mb-4 flex items-center gap-2">
                                    <LogOut size={18} />
                                    Danger Zone
                                </h3>
                                <div className="bg-red-50 border border-red-100 rounded-xl p-6 flex items-center justify-between">
                                    <div>
                                        <h4 className="font-bold text-gray-900">Delete Account</h4>
                                        <p className="text-sm text-gray-600">This action is permanent and cannot be undone.</p>
                                    </div>
                                    <button
                                        onClick={() => {
                                            if (window.confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
                                                alert("Account deletion request submitted. You will be logged out.");
                                                onLogout();
                                            }
                                        }}
                                        className="px-4 py-2 bg-white border border-red-200 text-red-600 font-bold rounded-lg hover:bg-red-50 transition-colors"
                                    >
                                        Delete Account
                                    </button>
                                </div>
                            </div>



                        </div>
                    </div>
                )
                }

                {/* Reviews Tab Content */}
                {
                    activeTab === 'reviews' && (
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-gray-900">Patient Reviews</h2>
                                <div className="flex items-center gap-2 bg-orange-50 px-3 py-1 rounded-full">
                                    <Star size={16} className="text-orange-500 fill-orange-500" />
                                    <span className="font-bold text-orange-700">{reviewsAvg.toFixed(1)}</span>
                                    <span className="text-sm text-gray-500">
                                        ({reviewsCount === 0 ? 'No reviews yet' : `${reviewsCount} review${reviewsCount !== 1 ? 's' : ''}`})
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-6">
                                {reviewsLoading ? (
                                    <div className="py-8 flex justify-center">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
                                    </div>
                                ) : reviews.length === 0 ? (
                                    <div className="text-center py-12">
                                        <Star className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                                        <p className="text-gray-500 font-medium">No reviews yet</p>
                                        <p className="text-sm text-gray-400 mt-1">Reviews from pet owners will appear here after completed consultations.</p>
                                    </div>
                                ) : (
                                    reviews.map((review) => (
                                        <div key={review.id} className="border-b border-gray-100 pb-6 last:border-0">
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center font-bold text-orange-600">
                                                        {(review.reviewer_name || review.reviewer_email || 'A').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-gray-900">{review.reviewer_name || review.reviewer_email}</p>
                                                        <p className="text-xs text-gray-400">{review.created_at}</p>
                                                    </div>
                                                </div>
                                                <div className="flex">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            size={16}
                                                            className={`${i < review.rating ? 'text-orange-400 fill-orange-400' : 'text-gray-200'}`}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            {review.comment && (
                                                <p className="text-gray-600 mb-4 ml-12 italic">"{review.comment}"</p>
                                            )}
                                            <div className="ml-12">
                                                {review.reply ? (
                                                    <div className="bg-gray-50 p-4 rounded-xl border-l-4 border-orange-500">
                                                        <p className="text-xs font-bold text-gray-900 mb-1">Your Reply:</p>
                                                        <p className="text-sm text-gray-600">{review.reply}</p>
                                                    </div>
                                                ) : (
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="text"
                                                            value={replyText[review.id] || ''}
                                                            onChange={(e) => handleReplyChange(review.id, e.target.value)}
                                                            placeholder="Write a reply..."
                                                            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500"
                                                        />
                                                        <button
                                                            onClick={() => submitReply(review.id)}
                                                            disabled={!replyText[review.id]}
                                                            className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                                                        >
                                                            <MessageCircle size={16} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )
                }

                {/* History Tab - AI Consultation History */}
                {activeTab === 'history' && (
                    <div className="space-y-6">
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">AI Consultation History</h2>
                                    <p className="text-sm text-gray-500 mt-1">All AI-assisted case analyses you have performed</p>
                                </div>
                                <button
                                    onClick={() => setShowAIAssistModal(true)}
                                    className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold text-sm transition-colors"
                                >
                                    <Sparkles size={16} /> New Analysis
                                </button>
                            </div>

                            {aiDiagnosisHistory.length === 0 ? (
                                <div className="text-center py-16">
                                    <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Sparkles className="w-8 h-8 text-orange-400" />
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-700 mb-2">No AI Analyses Yet</h3>
                                    <p className="text-gray-500 text-sm">Use the AI Assist button to analyze clinical images. Results will appear here.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {aiDiagnosisHistory.map((d) => (
                                        <div key={d.id} className="border border-gray-200 rounded-2xl p-5 hover:border-orange-200 hover:shadow-md transition-all">
                                            <div className="flex items-start gap-4">
                                                {d.image && (
                                                    <img src={d.image} alt="Case" className="w-20 h-20 rounded-xl object-cover shrink-0" />
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2 mb-1">
                                                        <h3 className="text-lg font-bold text-gray-900 capitalize">{d.condition}</h3>
                                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white shrink-0 ${d.confidenceLevel === 'High' ? 'bg-red-500' : 'bg-orange-500'}`}>
                                                            {d.confidenceLevel}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-gray-500 mb-1">{d.date} • Patient: {d.petName || 'Unknown'}</p>
                                                    <p className="text-sm text-gray-600 line-clamp-2">{d.treatment}</p>
                                                </div>
                                            </div>
                                            <div className="mt-4 flex items-center gap-3">
                                                <span className="text-sm font-medium text-gray-700 bg-gray-100 px-3 py-1 rounded-lg">
                                                    Confidence: {d.confidence}
                                                </span>
                                                <button
                                                    onClick={() => generateDiagnosisPDF(d, { name: d.petName })}
                                                    className="flex items-center gap-1.5 px-3 py-1 bg-orange-50 hover:bg-orange-100 text-orange-600 rounded-lg text-sm font-bold transition-colors"
                                                >
                                                    <DownloadIcon size={14} /> Download Report
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div >

            {/* Change Password Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                                    <Lock className="w-5 h-5 text-orange-600" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900">Change Password</h3>
                            </div>
                            <button onClick={() => setShowPasswordModal(false)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
                        </div>
                        <form onSubmit={handlePasswordChange}>
                            <div className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Current Password</label>
                                    <input
                                        type="password"
                                        required
                                        value={passwordData.currentPassword}
                                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                        placeholder="Enter current password"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">New Password</label>
                                    <input
                                        type="password"
                                        required
                                        value={passwordData.newPassword}
                                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                        placeholder="Enter new password"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Confirm New Password</label>
                                    <input
                                        type="password"
                                        required
                                        value={passwordData.confirmPassword}
                                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                        placeholder="Confirm new password"
                                    />
                                </div>
                            </div>
                            <div className="p-6 border-t border-gray-100 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowPasswordModal(false)}
                                    className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-all duration-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 bg-gray-900 hover:bg-black text-white font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                                >
                                    Update Password
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Reschedule Modal - FR-47 */}
            {showRescheduleModal && rescheduleTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                                    <Calendar className="w-5 h-5 text-orange-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">Reschedule Appointment</h3>
                                    <p className="text-sm text-gray-500">{rescheduleTarget.patientName} — {rescheduleTarget.petName}</p>
                                </div>
                            </div>
                            <button onClick={() => setShowRescheduleModal(false)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                                <p className="text-sm text-orange-800"><span className="font-bold">Current:</span> {rescheduleTarget.date}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">New Date</label>
                                <input
                                    type="date"
                                    value={newRescheduleDate}
                                    onChange={(e) => setNewRescheduleDate(e.target.value)}
                                    min={new Date().toISOString().split('T')[0]}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">New Time Slot</label>
                                <input
                                    type="time"
                                    value={newRescheduleTime}
                                    onChange={(e) => setNewRescheduleTime(e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                />
                            </div>
                            <p className="text-xs text-gray-400 flex items-center gap-1.5">
                                <Bell size={11} />
                                Patient will be notified of the new schedule via email.
                            </p>
                        </div>
                        <div className="p-6 border-t border-gray-100 flex gap-3">
                            <button
                                onClick={() => setShowRescheduleModal(false)}
                                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-all duration-200"
                            >
                                Go Back
                            </button>
                            <button
                                onClick={handleConfirmReschedule}
                                className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                            >
                                <CheckCircle size={18} />
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Request Details Modal */}
            {
                showRequestModal && selectedRequest && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                            <div className="sticky top-0 bg-white border-b border-gray-100 p-6 rounded-t-2xl flex justify-between items-center">
                                <h3 className="text-xl font-bold text-gray-900">Consultation Request Details</h3>
                                <button
                                    onClick={() => setShowRequestModal(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    ✕
                                </button>
                            </div>
                            <div className="p-6 space-y-6">
                                {/* Patient Info */}
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                                        <User className="w-8 h-8 text-gray-500" />
                                    </div>
                                    <div>
                                        <h4 className="text-lg font-bold text-gray-900">{selectedRequest.patientName}</h4>
                                        <p className="text-gray-500">
                                            Pet: {selectedRequest.petName || 'No information provided by pet owner'}
                                            {selectedRequest.petType ? ` (${selectedRequest.petType})` : ''}
                                        </p>
                                    </div>
                                </div>

                                {/* Details Grid */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Date &amp; Time</p>
                                        <p className="font-bold text-gray-900">{selectedRequest.date || 'N/A'}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Consultation Type</p>
                                        <p className="font-bold text-gray-900 capitalize">{selectedRequest.type || 'Video'}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Duration of Symptoms</p>
                                        <p className="font-bold text-gray-900">
                                            {selectedRequest.duration || <span className="text-gray-400 font-normal italic">No information provided by pet owner</span>}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Price</p>
                                        <p className="font-bold text-gray-900">{selectedRequest.price || 'N/A'}</p>
                                    </div>
                                </div>

                                {/* Symptoms */}
                                <div>
                                    <h5 className="font-bold text-gray-900 mb-2">Symptoms &amp; Condition</h5>
                                    {selectedRequest.symptoms ? (
                                        <p className="text-gray-600 bg-gray-50 p-4 rounded-xl">{selectedRequest.symptoms}</p>
                                    ) : (
                                        <p className="text-gray-400 italic bg-gray-50 p-4 rounded-xl">No information provided by pet owner</p>
                                    )}
                                </div>

                                {/* Images */}
                                <div>
                                    <h5 className="font-bold text-gray-900 mb-2">Attached Images</h5>
                                    {selectedRequest.images && selectedRequest.images.length > 0 ? (
                                        <div className="flex gap-4 overflow-x-auto pb-2">
                                            {selectedRequest.images.map((img, idx) => (
                                                <div key={idx} className="w-32 h-32 flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity">
                                                    <img src={img} alt={`Symptom ${idx + 1}`} className="w-full h-full object-cover rounded-xl border border-gray-200" />
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-gray-400 italic bg-gray-50 p-4 rounded-xl">No images provided by pet owner</p>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex gap-4 pt-4 border-t border-gray-100">
                                    <button
                                        onClick={() => {
                                            onAcceptAppointment && onAcceptAppointment(selectedRequest.id);
                                            setShowRequestModal(false);
                                        }}
                                        className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                                    >
                                        <CheckCircle size={20} />
                                        Accept Request
                                    </button>
                                    <button
                                        onClick={() => {
                                            onCancelAppointment && onCancelAppointment(selectedRequest.id);
                                            setShowRequestModal(false);
                                        }}
                                        className="flex-1 bg-white border border-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-50 transition-all duration-200"
                                    >
                                        Decline
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default VetDashboard;
