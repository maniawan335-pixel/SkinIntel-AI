import React, { useState } from 'react';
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
    Trash2
} from 'lucide-react';
import { translations } from '../utils/translations';

const VetDashboard = ({
    onLogout,
    userName = "Dr. Smith",
    language = 'en',
    setLanguage,
    onNavigate,
    appointments = [],
    onJoinCall,
    onCancelAppointment,
    onAcceptAppointment
}) => {
    const t = translations[language];
    const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
    const [isOnline, setIsOnline] = useState(true);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [notifications, setNotifications] = useState([
        { id: 1, text: "New consultation request from Sarah", time: "2 mins ago", read: false },
        { id: 2, text: "Appointment with Max starting in 15 mins", time: "1 hour ago", read: false },
        { id: 3, text: "System maintenance scheduled for tonight", time: "5 hours ago", read: true }
    ]);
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
                    ? `🚨 EMERGENCY: ${apt.petOwner || 'A pet owner'} needs urgent consultation for ${apt.petName || 'their pet'}!`
                    : `📋 New consultation request from ${apt.petOwner || 'a pet owner'} for ${apt.petName || 'their pet'}.`,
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
                            text: `⏰ Reminder: Appointment with ${apt.petOwner || 'patient'} (${apt.petName || 'pet'}) starts in ${Math.round(mins)} min!`,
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

    // Reviews State
    const [reviews, setReviews] = useState([
        { id: 1, author: "Sarah Jenkins", rating: 5, date: "2024-02-12", text: "Dr. Smith was amazing with Bella! Very thorough and kind.", reply: "" },
        { id: 2, author: "Mike Ross", rating: 4, date: "2024-02-10", text: "Good consultation, but connection was a bit unstable.", reply: "Thank you for the feedback, Mike. We are working on improving our connection quality." },
        { id: 3, author: "Emily Chen", rating: 5, date: "2024-02-05", text: "Best vet ever! Solved the issue in one call.", reply: "" }
    ]);
    const [replyText, setReplyText] = useState({});

    const handleReplyChange = (reviewId, text) => {
        setReplyText({ ...replyText, [reviewId]: text });
    };

    const submitReply = (reviewId) => {
        const updatedReviews = reviews.map(r =>
            r.id === reviewId ? { ...r, reply: replyText[reviewId] } : r
        );
        setReviews(updatedReviews);
        setReplyText({ ...replyText, [reviewId]: '' });
        alert("Reply posted successfully!");
    };



    // AI Assist State
    const [showAIAssistModal, setShowAIAssistModal] = useState(false);
    const [aiContextFile, setAiContextFile] = useState(null);

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setAiContextFile(file);
        }
    };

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

    // Profile Management State
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileData, setProfileData] = useState({
        fullName: userName,
        email: 'vet@example.com',
        phone: '+1 234 567 8900',
        licenseNumber: 'VET12345',
        specialization: 'Dermatology',
        experience: '5 years',
        clinicName: 'Pet Care Clinic',
        address: '123 Main Street, City, State'
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const handlePasswordChange = (e) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert("New passwords do not match!");
            return;
        }
        alert("Password updated successfully!");
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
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

    const handleSaveSchedule = () => {
        // In real app, this would save to backend
        setScheduleSaved(true);
        setTimeout(() => setScheduleSaved(false), 3000);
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


    // Use real appointments data from props instead of mock data
    // IMPORTANT: Track originalIndex so accept/decline affects the correct appointment
    const pendingRequests = appointments.map((apt, index) => ({ ...apt, originalIndex: index }))
        .filter(apt => apt.status === 'pending')
        .map((apt) => ({
            id: apt.originalIndex,
            patientName: apt.petOwner || "Unknown Patient",
            petName: apt.petName || "Pet",
            petType: apt.petType || "Unknown",
            date: apt.date,
            condition: apt.condition || "No condition specified",
            price: apt.price || "$0",
            type: apt.type || "video",
            symptoms: apt.condition || "Excessive scratching, redness behind ears.",
            isEmergency: apt.isEmergency || false,
            specialty: apt.specialty || 'general',
            duration: "3 days",
            images: [
                "https://images.unsplash.com/photo-1576201836106-db1758fd1c97?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
                "https://images.unsplash.com/photo-1548767797-d8c844163c4c?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80"
            ]
        }));

    const confirmedAppointments = appointments.map((apt, index) => ({ ...apt, originalIndex: index }))
        .filter(apt => apt.status === 'confirmed')
        .map((apt) => ({
            id: apt.originalIndex,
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
    const todaysEarnings = "$645"; // This can be calculated from appointments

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
            label: t.vetDashboard?.todaysEarnings || "Today's Earnings",
            value: todaysEarnings,
            icon: DollarSign,
            color: 'green'
        },
    ];

    const navigationTabs = [
        { id: 'dashboard', label: t.vetDashboard?.dashboard || 'Dashboard' },
        { id: 'availability', label: t.vetDashboard?.availability || 'Availability' },
        { id: 'consultations', label: t.vetDashboard?.consultations || 'Consultations' },

        { id: 'reviews', label: 'Reviews' },
        { id: 'profile', label: t.vetDashboard?.profile || 'Profile' }
    ];



    // Profile Management Functions
    const handleSaveProfile = () => {
        // Here you would typically save to backend
        setIsEditingProfile(false);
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
        <div className={`min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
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
                        {/* Notifications */}
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <Bell size={20} />
                                {unreadNotifications > 0 && (
                                    <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                                )}
                            </button>

                            {showNotifications && (
                                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                                    <div className="p-3 border-b border-gray-100 flex justify-between items-center">
                                        <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
                                        <span className="text-xs text-orange-500 cursor-pointer" onClick={() => {
                                            const updated = notifications.map(n => ({ ...n, read: true }));
                                            setNotifications(updated);
                                        }}>Mark all read</span>
                                    </div>
                                    <div className="max-h-64 overflow-y-auto">
                                        {notifications.length === 0 ? (
                                            <p className="text-center py-4 text-gray-500 text-sm">No notifications</p>
                                        ) : (
                                            notifications.map(n => (
                                                <div key={n.id} className={`p-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!n.read ? 'bg-orange-50/50' : ''}`}>
                                                    <p className="text-sm text-gray-800">{n.text}</p>
                                                    <p className="text-xs text-gray-400 mt-1">{n.time}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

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
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
                                    onClick={() => setIsOnline(!isOnline)}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isOnline ? 'translate-x-6' : 'translate-x-1'}`} />
                                </button>
                                <span className="text-sm font-bold">{isOnline ? (t.vetDashboard?.online || "Online") : (t.vetDashboard?.offline || "Offline")}</span>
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
                    <div className="flex border-b border-gray-100">
                        {navigationTabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 px-6 py-4 text-sm font-medium transition-all duration-200 ${activeTab === tab.id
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
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 rounded-t-2xl flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                                        <Sparkles className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-gray-900">Veteris AI Associate</h3>
                                </div>
                                <button
                                    onClick={() => setShowAIAssistModal(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="p-6">
                                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
                                    <p className="text-sm text-blue-800">
                                        <strong>Note:</strong> Used for preliminary analysis and suggestions. Always verify with your clinical judgment.
                                    </p>
                                </div>

                                <div className="space-y-4 mb-6">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Select Patient (Optional)</label>
                                        <select className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500">
                                            <option value="">Choose a patient...</option>
                                            {appointments.map((apt, idx) => (
                                                <option key={idx} value={apt.petOwner}>{apt.petOwner} - {apt.petName}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Symptoms / Clinical Signs</label>
                                        <textarea
                                            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                            rows="4"
                                            placeholder="Describe symptoms, vital signs, and observations..."
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Upload Image / Lab Report</label>
                                        <div className="relative">
                                            <input
                                                type="file"
                                                id="ai-upload"
                                                className="hidden"
                                                accept=".jpg,.jpeg,.png,.pdf"
                                                onChange={handleFileUpload}
                                            />
                                            <label
                                                htmlFor="ai-upload"
                                                className={`flex flex-col items-center justify-center w-full p-8 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${aiContextFile
                                                    ? 'border-orange-500 bg-orange-50'
                                                    : 'border-gray-300 hover:border-orange-500 hover:bg-orange-50'
                                                    }`}
                                            >
                                                {aiContextFile ? (
                                                    <div className="text-center">
                                                        <FileText className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                                                        <p className="text-sm font-bold text-gray-900">{aiContextFile.name}</p>
                                                        <p className="text-xs text-orange-600 mt-1">Click to change file</p>
                                                    </div>
                                                ) : (
                                                    <div className="text-center">
                                                        <p className="text-gray-500">Click to upload or drag and drop</p>
                                                        <p className="text-xs text-gray-400 mt-1">Supports JPG, PNG, PDF</p>
                                                    </div>
                                                )}
                                            </label>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        onClick={() => {
                                            alert("AI Analysis Started for: " + (aiContextFile ? aiContextFile.name : "Text only"));
                                            setShowAIAssistModal(false);
                                            setAiContextFile(null);
                                        }}
                                        className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                                    >
                                        <Sparkles size={18} />
                                        Analyze Case
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Consultation Requests and Appointments - Only show on Dashboard tab */}
                {activeTab === 'dashboard' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Pending Consultation Requests */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="mb-4">
                                <h2 className="text-lg font-bold text-gray-900">{t.vetDashboard?.pendingConsultationRequests || "Pending Consultation Requests"}</h2>
                                <p className="text-sm text-gray-500">{t.vetDashboard?.reviewApprove || "Review and approve consultation requests"}</p>
                            </div>
                            <div className="space-y-4">
                                {pendingRequests.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">No pending requests</p>
                                    </div>
                                ) : (
                                    pendingRequests.map((request) => (
                                        <div key={request.id} className="border border-gray-200 rounded-xl p-4 hover:border-orange-200 hover:shadow-md transition-all duration-200">
                                            <div className="flex items-start gap-3 mb-3">
                                                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                                    <User className="w-5 h-5 text-gray-600" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-start justify-between">
                                                        <div>
                                                            <h3 className="font-bold text-gray-900">{request.patientName}</h3>
                                                            <p className="text-sm text-gray-500">{request.petName} ({request.petType})</p>
                                                            <p className="text-xs text-gray-400 mt-1">{request.date}</p>
                                                        </div>
                                                        <div className="text-right">
                                                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold ${request.type === 'video' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                                                                {request.type === 'video' ? (t.vetDashboard?.video || 'video') : (t.vetDashboard?.inPerson || 'in-person')}
                                                            </span>
                                                            <p className="font-bold text-gray-900 mt-1">{request.price}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="mb-3">
                                                <p className="text-sm text-gray-600">
                                                    <span className="font-semibold">{t.vetDashboard?.condition || "Condition"}:</span> {request.condition}
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleViewRequest(request)}
                                                    className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold hover:bg-blue-100 transition-all duration-200"
                                                >
                                                    {t.vetDashboard?.viewDetails || "View Details"}
                                                </button>
                                                <button
                                                    onClick={() => onAcceptAppointment && onAcceptAppointment(request.id)}
                                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all duration-200"
                                                >
                                                    <CheckCircle size={16} />
                                                    {t.vetDashboard?.accept || "Accept"}
                                                </button>
                                                <button
                                                    onClick={() => onCancelAppointment && onCancelAppointment(request.id)}
                                                    className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-50 transition-all duration-200"
                                                >
                                                    {t.vetDashboard?.decline || "Decline"}
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Upcoming Appointments */}
                        <div className="bg-white rounded-2xl border border-gray-100 p-6">
                            <div className="mb-4">
                                <h2 className="text-lg font-bold text-gray-900">{t.vetDashboard?.upcomingAppointments || "Upcoming Appointments"}</h2>
                                <p className="text-sm text-gray-500">{t.vetDashboard?.yourConfirmed || "Your confirmed consultations"}</p>
                            </div>
                            <div className="space-y-4">
                                {confirmedAppointments.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">{t.vetDashboard?.noAppointments || "No appointments scheduled"}</p>
                                    </div>
                                ) : (
                                    confirmedAppointments.map((apt) => (
                                        <div key={apt.id} className={`border rounded-xl p-4 hover:shadow-md transition-all duration-200 ${apt.isEmergency ? 'border-red-200 bg-red-50/30' : 'border-gray-200 hover:border-orange-200'}`}>
                                            <div className="flex items-start gap-3">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${apt.isEmergency ? 'bg-red-100' : 'bg-gray-200'}`}>
                                                    <User className={`w-5 h-5 ${apt.isEmergency ? 'text-red-600' : 'text-gray-600'}`} />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-start justify-between">
                                                        <div>
                                                            <h3 className="font-bold text-gray-900">{apt.patientName}</h3>
                                                            <p className="text-sm text-gray-500">{t.vetDashboard?.pet || "Pet"}: {apt.petName} ({apt.petType})</p>
                                                            <p className="text-xs text-gray-400 mt-1">{apt.date}</p>
                                                            {apt.condition && (
                                                                <p className="text-xs text-gray-500 mt-1"><span className="font-semibold">Condition:</span> {apt.condition}</p>
                                                            )}
                                                        </div>
                                                        <div className="text-right">
                                                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${apt.isEmergency ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                                                {apt.isEmergency ? '🚨 Emergency' : (t.confirmed || "confirmed")}
                                                            </span>
                                                            <p className="font-bold text-gray-900 mt-1 text-sm">{apt.price}</p>
                                                        </div>
                                                    </div>
                                                    <div className="grid grid-cols-3 gap-2 mt-3">
                                                        <button
                                                            onClick={() => onJoinCall && onJoinCall(apt)}
                                                            className={`flex items-center justify-center gap-2 px-3 py-2 text-white rounded-lg text-sm font-bold transition-all duration-200 ${apt.isEmergency ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-orange-500 hover:bg-orange-600'}`}
                                                        >
                                                            <Video size={16} />
                                                            {apt.isEmergency ? 'Join Now!' : (t.vetDashboard?.join || "Join")}
                                                        </button>
                                                        <button
                                                            onClick={() => handleReschedule(apt)}
                                                            className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold hover:bg-blue-100 transition-all duration-200"
                                                        >
                                                            Reschedule
                                                        </button>
                                                        <button
                                                            onClick={() => handleCancelConfirmed(apt.id)}
                                                            className="px-3 py-2 bg-red-50 text-red-600 rounded-lg text-sm font-bold hover:bg-red-100 transition-all duration-200"
                                                        >
                                                            Cancel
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
                                    <p className="text-sm text-gray-500 mt-1">View and download records from your previous consultations</p>
                                </div>
                                <div className="bg-orange-50 border border-orange-100 px-5 py-3 rounded-xl text-center">
                                    <p className="text-2xl font-bold text-orange-600">{appointments.length}</p>
                                    <p className="text-xs text-gray-500">Total</p>
                                </div>
                            </div>
                            <div className="space-y-4">
                                {appointments.length === 0 ? (
                                    <div className="text-center py-12">
                                        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">No consultation history yet</p>
                                        <p className="text-sm text-gray-400 mt-1">Completed consultations will appear here</p>
                                    </div>
                                ) : (
                                    appointments.map((apt, index) => (
                                        <div key={index} className="border border-gray-200 rounded-xl p-5 hover:border-orange-200 hover:shadow-md transition-all duration-200">
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex items-start gap-4 flex-1">
                                                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                        <User className="w-6 h-6 text-orange-600" />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-gray-900">{apt.petOwner || 'Unknown Patient'}</h3>
                                                        <p className="text-sm text-gray-500">Pet: {apt.petName || 'N/A'} ({apt.petType || 'Unknown'})</p>
                                                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                                            <Calendar size={11} />{apt.date}
                                                        </p>
                                                        {apt.condition && (
                                                            <p className="text-sm text-gray-600 mt-2 bg-gray-50 px-3 py-1.5 rounded-lg inline-block">
                                                                <span className="font-semibold">Condition:</span> {apt.condition}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="text-right flex flex-col items-end gap-2 flex-shrink-0">
                                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${apt.status === 'confirmed' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                                                        {apt.status === 'confirmed' ? '✓ Completed' : '⏳ Pending'}
                                                    </span>
                                                    <p className="font-bold text-gray-900">{apt.price}</p>
                                                    <p className="text-xs text-gray-500">{apt.type}</p>
                                                    {apt.status === 'confirmed' && (
                                                        <button
                                                            onClick={() => {
                                                                const lines = [
                                                                    'PRESCRIPTION / CONSULTATION RECORD',
                                                                    '═══════════════════════════════════',
                                                                    `Platform : SkinIntel AI`,
                                                                    `Vet      : ${userName}`,
                                                                    `Date     : ${apt.date}`,
                                                                    '',
                                                                    'PATIENT DETAILS',
                                                                    '────────────────',
                                                                    `Owner    : ${apt.petOwner || 'N/A'}`,
                                                                    `Pet Name : ${apt.petName || 'N/A'}`,
                                                                    `Pet Type : ${apt.petType || 'N/A'}`,
                                                                    '',
                                                                    'CLINICAL NOTES',
                                                                    '───────────────',
                                                                    `Condition: ${apt.condition || 'N/A'}`,
                                                                    `Type     : ${apt.type || 'Video Call'}`,
                                                                    `Fee      : ${apt.price || 'N/A'}`,
                                                                    '',
                                                                    'This is a system-generated consultation record.',
                                                                    'Refer to your clinical notes for full prescription details.',
                                                                ];
                                                                const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
                                                                const url = URL.createObjectURL(blob);
                                                                const a = document.createElement('a');
                                                                a.href = url;
                                                                a.download = `Rx_${(apt.petOwner || 'patient').replace(/\s+/g, '_')}_${(apt.date || 'date').replace(/\s+/g, '_')}.txt`;
                                                                document.body.appendChild(a);
                                                                a.click();
                                                                document.body.removeChild(a);
                                                                URL.revokeObjectURL(url);
                                                            }}
                                                            className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition-all duration-200 border border-blue-100"
                                                        >
                                                            <DownloadIcon size={13} />
                                                            Download Rx
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}



                {/* Profile Tab Content */}
                {activeTab === 'profile' && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Profile Settings</h2>
                            {!isEditingProfile && (
                                <button
                                    onClick={() => setIsEditingProfile(true)}
                                    className="text-orange-500 font-bold hover:text-orange-600"
                                >
                                    Edit Profile
                                </button>
                            )}
                        </div>

                        <div className="max-w-3xl">
                            <div className="flex items-center gap-6 mb-8">
                                <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center relative group">
                                    <User className="w-12 h-12 text-orange-600" />
                                    {isEditingProfile && (
                                        <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-all duration-200">
                                            <span className="text-white text-xs font-bold">Change</span>
                                        </div>
                                    )}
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
                                    <input
                                        type="text"
                                        value={profileData.specialization}
                                        onChange={(e) => handleProfileChange('specialization', e.target.value)}
                                        disabled={!isEditingProfile}
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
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
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Clinic Address</label>
                                    <textarea
                                        value={profileData.address}
                                        onChange={(e) => handleProfileChange('address', e.target.value)}
                                        disabled={!isEditingProfile}
                                        rows="2"
                                        className={`w-full px-4 py-3 border rounded-xl transition-all duration-200 ${isEditingProfile
                                            ? 'border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20'
                                            : 'border-gray-100 bg-gray-50 text-gray-500'
                                            }`}
                                    />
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

                            <div className="mt-8 border-t border-gray-100 pt-8">
                                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Lock size={18} className="text-orange-500" />
                                    Security Settings
                                </h3>
                                <form onSubmit={handlePasswordChange} className="bg-gray-50 p-6 rounded-xl space-y-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-700 mb-2">Current Password</label>
                                        <input
                                            type="password"
                                            required
                                            value={passwordData.currentPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                            placeholder="Enter current password"
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">New Password</label>
                                            <input
                                                type="password"
                                                required
                                                value={passwordData.newPassword}
                                                onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
                                                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                                                placeholder="Confirm new password"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            className="px-6 py-2 bg-gray-900 text-white font-bold rounded-lg hover:bg-black transition-colors"
                                        >
                                            Update Password
                                        </button>
                                    </div>
                                </form>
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
                                    <span className="font-bold text-orange-700">4.8</span>
                                    <span className="text-sm text-gray-500">(24 reviews)</span>
                                </div>
                            </div>

                            <div className="space-y-6">
                                {reviews.map((review) => (
                                    <div key={review.id} className="border-b border-gray-100 pb-6 last:border-0">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-500">
                                                    {review.author.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-900">{review.author}</p>
                                                    <p className="text-xs text-gray-400">{review.date}</p>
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
                                        <p className="text-gray-600 mb-4 ml-12 italic">"{review.text}"</p>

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
                                ))}
                            </div>
                        </div>
                    )
                }
            </div >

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
                                        <p className="text-gray-500">Pet: {selectedRequest.petName} ({selectedRequest.petType})</p>
                                    </div>
                                </div>

                                {/* Details Grid */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Date & Time</p>
                                        <p className="font-bold text-gray-900">{selectedRequest.date}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Consultation Type</p>
                                        <p className="font-bold text-gray-900 capitalize">{selectedRequest.type}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Duration of Symptoms</p>
                                        <p className="font-bold text-gray-900">{selectedRequest.duration}</p>
                                    </div>
                                    <div className="bg-gray-50 p-4 rounded-xl">
                                        <p className="text-sm text-gray-500 mb-1">Price</p>
                                        <p className="font-bold text-gray-900">{selectedRequest.price}</p>
                                    </div>
                                </div>

                                {/* Symptoms */}
                                <div>
                                    <h5 className="font-bold text-gray-900 mb-2">Symptoms & Condition</h5>
                                    <p className="text-gray-600 bg-gray-50 p-4 rounded-xl">{selectedRequest.symptoms}</p>
                                </div>

                                {/* Images */}
                                <div>
                                    <h5 className="font-bold text-gray-900 mb-2">Attached Images</h5>
                                    <div className="flex gap-4 overflow-x-auto pb-2">
                                        {selectedRequest.images.map((img, idx) => (
                                            <div key={idx} className="w-32 h-32 flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity">
                                                <img src={img} alt={`Symptom ${idx + 1}`} className="w-full h-full object-cover rounded-xl border border-gray-200" />
                                            </div>
                                        ))}
                                    </div>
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
