import React, { useState, useEffect } from 'react';
import {
    LogOut,
    Plus,
    Upload,
    Camera,
    Stethoscope,
    MapPin,
    History,
    User,
    ChevronDown,
    Video,
    Heart,
    Activity,
    TrendingUp,
    Star,
    Shield,
    Info,
    CheckCircle,
    Bell,
    Clock,
    AlertTriangle,
    Calendar,
    X,
    Pencil,
    Trash2,
    ShieldAlert,
    MessageCircle
} from 'lucide-react';
import BroadcastBanner from './BroadcastBanner';
import { translations } from '../utils/translations';
import AddPetModal from './AddPetModal';
import jsPDF from 'jspdf';
import DiagnosisReportModal from './DiagnosisReportModal';
import { generateDiagnosisPDF } from '../utils/generatePdf';
import { diseaseData } from '../utils/diseaseData';
import NotificationBell from './NotificationBell';
import { completeConsultation } from '../utils/api';

const Dashboard = ({ onLogout, userName = "John Smith", language = 'en', setLanguage, onNavigate, appointments = [], myPets = [], recentDiagnoses = [], onAddPet, onEditPet, onDeletePet, onJoinCall, onCancelAppointment, onAcceptAppointment, notifications = [], setNotifications, consultations = [], onPayConsultation, onJoinConsultation, onConsultationsUpdated, user }) => {
    const t = translations[language];
    const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
    const [isAddPetOpen, setIsAddPetOpen] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [editingPet, setEditingPet] = useState(null); // pet object being edited
    const [deletingPetId, setDeletingPetId] = useState(null); // pet id to confirm delete
    const unreadNotifications = notifications.filter(n => !n.read).length;

    const languages = [
        { code: 'en', name: 'English' },
        { code: 'es', name: 'Español' },
        { code: 'fr', name: 'Français' },
        { code: 'de', name: 'Deutsch' },
        { code: 'ur', name: 'اردو' }
    ];

    const currentLangName = languages.find(l => l.code === language)?.name || 'English';

    const quickActions = [
        {
            id: 'add_pet',
            icon: <Plus className="w-6 h-6 text-blue-600" />,
            bg: "bg-blue-100",
            title: t.actions.addPet.title,
            desc: t.actions.addPet.desc
        },
        {
            id: 'upload',
            icon: <Upload className="w-6 h-6 text-green-600" />,
            bg: "bg-green-100",
            title: t.actions.upload.title,
            desc: t.actions.upload.desc
        },

        {
            id: 'consultation',
            icon: <Stethoscope className="w-6 h-6 text-orange-600" />,
            bg: "bg-orange-100",
            title: t.actions.consultation.title,
            desc: t.actions.consultation.desc
        },
        {
            id: 'find_vets',
            icon: <MapPin className="w-6 h-6 text-red-600" />,
            bg: "bg-red-100",
            title: t.actions.findVets.title,
            desc: t.actions.findVets.desc
        },
        {
            id: 'history',
            icon: <History className="w-6 h-6 text-yellow-600" />,
            bg: "bg-yellow-100",
            title: t.actions.history.title,
            desc: t.actions.history.desc
        },
        {
            id: 'profile',
            icon: <User className="w-6 h-6 text-indigo-600" />,
            bg: "bg-indigo-100",
            title: t.profile.title,
            desc: t.profile.subtitle
        },
        {
            id: 'support',
            icon: <MessageCircle className="w-6 h-6 text-purple-600" />,
            bg: "bg-purple-100",
            title: 'Support Center',
            desc: 'File or track complaints'
        }
    ];

    const handleQuickAction = (actionId) => {
        if (actionId === 'add_pet') {
            setIsAddPetOpen(true);
        } else if (actionId === 'upload') {
            if (onNavigate) onNavigate('diagnosis');
        } else if (actionId === 'find_vets') {
            if (onNavigate) onNavigate('find-vet');
        } else if (actionId === 'consultation') {
            if (onNavigate) onNavigate('book_consultation');
        } else if (actionId === 'history') {
            if (onNavigate) onNavigate('medical-history');
        } else if (actionId === 'profile') {
            if (onNavigate) onNavigate('profile');
        } else if (actionId === 'support') {
            if (onNavigate) onNavigate('support');
        }
    };

    // myPets and onAddPet received from props

    const handleAddPetWrapper = (petData) => {
        if (onAddPet) onAddPet(petData);
        setIsAddPetOpen(false);
    };

    const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);

    const handleViewReport = (diagnosis) => {
        let diseaseKey = diagnosis.predicted_disease?.toLowerCase();

        // Legacy Support
        if (diseaseKey === 'mange') {
            diseaseKey = 'sarcoptic mange';
        }

        const enrichedDiagnosis = {
            ...diagnosis,
            ...diseaseData[diseaseKey],
            condition: diseaseKey === 'sarcoptic mange' ? 'Sarcoptic Mange' : diagnosis.predicted_disease
        };
        setSelectedDiagnosis(enrichedDiagnosis);
        setIsReportModalOpen(true);
    };

    const handleDownloadReport = (diagnosis) => {
        let diseaseKey = diagnosis.predicted_disease?.toLowerCase();

        // Legacy Support
        if (diseaseKey === 'mange') {
            diseaseKey = 'sarcoptic mange';
        }

        const enrichedDiagnosis = {
            ...diagnosis,
            ...diseaseData[diseaseKey],
            condition: diseaseKey === 'sarcoptic mange' ? 'Sarcoptic Mange' : diagnosis.predicted_disease
        };
        const pet = myPets.find(p => p.name === diagnosis.pet_name) || { name: diagnosis.pet_name };
        generateDiagnosisPDF(enrichedDiagnosis, pet);
    };







    const [dailyTip, setDailyTip] = useState(null);
    const [funFact, setFunFact] = useState(null);

    // Data for dynamic content
    const healthTips = t.dashboard?.tips || [
        "Regular grooming not only improves your pet's appearance but also helps you spot skin issues early.",
        "Brush your pet's teeth daily to prevent dental disease and bad breath.",
        "Keep your pet at a healthy weight to reduce the risk of diabetes and joint problems.",
        "Ensure your pet has access to fresh water at all times to stay hydrated.",
        "Regular exercise is crucial for your pet's physical and mental well-being.",
        "Check your pet's ears regularly for signs of infection or mites.",
        "Keep toxic foods like chocolate, grapes, and onions away from your pets."
    ];

    const funFacts = t.dashboard?.facts || [
        "Dogs' sense of smell is at least 40x better than ours.",
        "Cats spend 70% of their lives sleeping.",
        "A dog's nose print is unique, much like a human's fingerprint.",
        "Cats can rotate their ears 180 degrees.",
        "Dogs can learn over 100 words and gestures.",
        "A group of kittens is called a kindle, and a group of cats is called a clowder.",
        "Dalmatians are born completely white."
    ];

    useEffect(() => {
        // Select random content on mount or language change
        setDailyTip(healthTips[Math.floor(Math.random() * healthTips.length)]);
        setFunFact(funFacts[Math.floor(Math.random() * funFacts.length)]);
    }, [language]);

    const handleSearchFact = () => {
        if (funFact) {
            window.open(`https://www.google.com/search?q=${encodeURIComponent(funFact + ' pet fact')}`, '_blank');
        }
    };

    return (
        <div className={`min-h-screen bg-[#FFF7ED] relative ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
            
            
            {/* Dashboard Navbar */}

            {/* Dashboard Navbar */}
            <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-md">
                            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                            </svg>
                        </div>
                        <span className="font-bold text-xl text-orange-500">Skin Intel</span>
                        <span className="text-sm text-gray-400 mt-1">PetCare AI</span>
                    </div>

                    <div className="flex items-center gap-4">
                    {/* Notification Bell (DB-backed, polls every 30s) */}
                        <NotificationBell
                            user={user}
                            userRole="owner"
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
                            <button
                                onClick={() => onNavigate && onNavigate('profile')}
                                className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-orange-500 transition-all duration-200 cursor-pointer hover:bg-gray-300"
                            >
                                {user?.profile_photo ? (
                                    <img
                                        src={user.profile_photo.startsWith('http') ? user.profile_photo : `http://127.0.0.1:8000${user.profile_photo}`}
                                        alt="Profile"
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(userName) + '&background=random';
                                        }}
                                    />
                                ) : (
                                    <User className="w-6 h-6 text-gray-500" />
                                )}
                            </button>
                            <span className="text-sm font-bold text-gray-700 hidden sm:block capitalize">
                                {userName}
                            </span>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content Container */}
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start h-full">

                    {/* Left Sidebar - Health Tips & Fun Facts */}
                    <div className="hidden xl:flex xl:col-span-3 flex-col gap-6 sticky top-28 h-fit">
                        {/* Daily Health Tip - Featured */}
                        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex-shrink-0">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-rose-100 rounded-full flex items-center justify-center text-rose-500">
                                    <Heart size={20} />
                                </div>
                                <h3 className="font-bold text-gray-900">{t.dashboard?.widgets?.healthTipTitle || "Health Tip of the Day"}</h3>
                            </div>
                            <p className="text-gray-600 text-sm leading-relaxed mb-4">
                                "{dailyTip}"
                            </p>
                            <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-rose-500 w-2/3"></div>
                            </div>
                        </div>

                        {/* Quick Care Guide - List to fill space */}
                        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex-shrink-0">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-500">
                                    <CheckCircle size={20} />
                                </div>
                                <h3 className="font-bold text-gray-900">{t.dashboard?.widgets?.dailyEssentialsTitle || "Daily Care Essentials"}</h3>
                            </div>
                            <ul className="space-y-4">
                                <li className="flex gap-3 text-sm text-gray-600 bg-gray-50 p-3 rounded-xl hover:bg-orange-50 transition-colors">
                                    <div className="w-2 h-2 mt-1.5 rounded-full bg-orange-400 flex-shrink-0"></div>
                                    <span>{t.dashboard?.widgets?.essential1 || "Ensure fresh water is available 24/7 to prevent dehydration."}</span>
                                </li>
                                <li className="flex gap-3 text-sm text-gray-600 bg-gray-50 p-3 rounded-xl hover:bg-orange-50 transition-colors">
                                    <div className="w-2 h-2 mt-1.5 rounded-full bg-orange-400 flex-shrink-0"></div>
                                    <span>{t.dashboard?.widgets?.essential2 || "Check paws for ticks or thorns after outdoor walks."}</span>
                                </li>
                            </ul>
                        </div>

                        {/* Fun Fact / Did You Know */}
                        <div className="bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] flex-shrink-0 mb-4">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white">
                                    <Shield size={20} />
                                </div>
                                <h3 className="font-bold">{t.dashboard?.widgets?.didYouKnowTitle || "Did you know?"}</h3>
                            </div>
                            <p className="text-orange-50 text-sm leading-relaxed mb-4">
                                {funFact}
                            </p>
                            <button
                                onClick={handleSearchFact}
                                className="text-xs font-bold bg-white text-orange-600 px-4 py-2 rounded-lg hover:bg-orange-50 transition-colors w-full"
                            >
                                {t.dashboard?.widgets?.readMore || "Read More"}
                            </button>
                        </div>
                    </div>

                    {/* Middle Column - Main Dashboard Content */}
                    <div className="xl:col-span-9 space-y-6">
                        <BroadcastBanner userRole="owner" />
                        {/* Welcome Banner */}
                        <div className="bg-orange-600 rounded-2xl p-8 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
                            <div>
                                <h1 className="text-3xl font-bold mb-2 capitalize">{t.welcome}, {userName}!</h1>
                                <p className="text-orange-100 text-lg">{t.subtitle}</p>
                            </div>
                            <button
                                onClick={onLogout}
                                className="flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 rounded-xl transition-all duration-200 border border-orange-400 font-medium hover:shadow-lg hover:scale-[1.02]"
                            >
                                <LogOut size={20} />
                                {t.logout}
                            </button>
                        </div>

                        {/* Quick Actions */}
                        <div>
                            <div className="mb-6">
                                <h2 className="text-xl font-bold text-gray-900">{t.quickActions}</h2>
                                <p className="text-gray-500">{t.quickActionsSubtitle}</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {quickActions.map((action, index) => (
                                    <div
                                        key={index}
                                        onClick={() => handleQuickAction(action.id)}
                                        className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-xl hover:border-orange-200 transition-all duration-300 cursor-pointer flex flex-col items-start gap-4 hover:scale-[1.02]"
                                    >
                                        <div className={`w-12 h-12 ${action.bg} rounded-xl flex items-center justify-center`}>
                                            {action.icon}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg text-gray-900 mb-1">{action.title}</h3>
                                            <p className="text-sm text-gray-500">{action.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ── My Pets & Recent Diagnosis ──────────────── */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-2">
                            {/* My Pets */}
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-xl font-bold text-gray-900">{t.myPets}</h2>
                                    <button
                                        onClick={() => setIsAddPetOpen(true)}
                                        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold text-gray-700 hover:bg-orange-50 hover:border-orange-300 hover:text-orange-600 transition-all duration-200"
                                    >
                                        <Plus size={18} />
                                        {t.addPet}
                                    </button>
                                </div>
                                <div className="space-y-4 h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                    {myPets.length === 0 ? (
                                        <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center flex flex-col items-center justify-center h-full">
                                            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <svg className="w-8 h-8 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                            </div>
                                            <p className="text-gray-500 font-medium mb-2">{t.dashboard?.noPets || "No Pets Added Yet"}</p>
                                            <p className="text-sm text-gray-400 mb-4">{t.dashboard?.addPetHelp || "Add your furry friends to manage their health"}</p>
                                            <button
                                                onClick={() => setIsAddPetOpen(true)}
                                                className="px-6 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all duration-200 shadow-md hover:shadow-lg"
                                            >
                                                {t.addPet}
                                            </button>
                                        </div>
                                    ) : (
                                        myPets.map((pet, index) => (
                                            <div key={index} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-4 hover:shadow-lg hover:border-orange-200 transition-all duration-300 group">
                                                <img src={pet.image} alt={pet.name} className="w-16 h-16 rounded-full object-cover flex-shrink-0" />
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-bold text-lg text-gray-900">{pet.name}</h3>
                                                    <p className="text-sm text-gray-500">{pet.details}</p>
                                                </div>
                                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                                    <button
                                                        onClick={() => setEditingPet(pet)}
                                                        title="Edit Pet"
                                                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                                                    >
                                                        <Pencil size={15} />
                                                    </button>
                                                    <button
                                                        onClick={() => setDeletingPetId(pet.id)}
                                                        title="Delete Pet"
                                                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Recent AI Diagnosis */}
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 mb-3">{t.recentDiagnosis}</h2>
                                <div className="space-y-4 h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                    {recentDiagnoses.length === 0 ? (
                                        <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center">
                                            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <svg className="w-8 h-8 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                            </div>
                                            <p className="text-gray-500 font-medium mb-2">{t.dashboard?.noDiagnoses || "No AI Diagnoses Yet"}</p>
                                            <p className="text-sm text-gray-400">{t.dashboard?.startDiagnosisHelp || "Upload a pet image to get started"}</p>
                                        </div>
                                    ) : (
                                        recentDiagnoses.map((diagnosis, index) => (
                                            <div key={index} className="bg-white border border-gray-100 rounded-2xl p-4 hover:shadow-lg hover:border-orange-200 transition-all duration-300">
                                                <div className="flex gap-4 mb-4">
                                                    <img src={diagnosis.image} alt={diagnosis.predicted_disease} className="w-20 h-20 rounded-xl object-cover" />
                                                    <div>
                                                        <div className="flex items-center gap-3 mb-1">
                                                            <h3 className="font-bold text-lg text-gray-900">{diagnosis.predicted_disease}</h3>
                                                            <span className={`px-2 py-0.5 rounded text-xs font-bold text-white ${diagnosis.confidence > 85 ? 'bg-red-500' : 'bg-orange-500'}`}>
                                                                {t.confidence}: {diagnosis.confidence}%
                                                            </span>
                                                            <span className={`px-2 py-0.5 rounded text-xs font-bold text-white uppercase ${diagnosis.confidence > 85 ? 'bg-red-500' : 'bg-orange-500'}`}>
                                                                {diagnosis.confidence > 85 ? t.diagnosis?.high || 'High' : t.diagnosis?.medium || 'Medium'}
                                                            </span>
                                                        </div>
                                                        <p className="text-sm text-gray-500 leading-relaxed">{t.dashboard?.pet || "Pet"}: {diagnosis.pet_name} • {diagnosis.date}</p>
                                                        {diagnosis.symptoms && <p className="text-xs text-gray-400 mt-1">{t.diagnosis?.symptoms || "Symptoms:"} {diagnosis.symptoms}</p>}
                                                        {!diagnosis.symptoms && <p className="text-xs text-italics text-gray-300 mt-1">{t.dashboard?.noSymptoms || "No symptoms recorded"}</p>}
                                                    </div>
                                                </div>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleViewReport({
                                                            ...diagnosis,
                                                            condition: diagnosis.predicted_disease,
                                                            confidenceLevel: diagnosis.confidence > 85 ? 'high' : 'medium'
                                                        })}
                                                        className="flex-1 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all duration-200 hover:shadow-md hover:scale-[1.02]"
                                                    >
                                                        {t.viewReport}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDownloadReport({
                                                            ...diagnosis,
                                                            condition: diagnosis.predicted_disease,
                                                            confidenceLevel: diagnosis.confidence > 85 ? 'high' : 'medium'
                                                        })}
                                                        className="flex-1 py-2 border border-gray-200 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 hover:shadow-sm"
                                                    >
                                                        {t.downloadReport}
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* ── Sessions & Requests Grid ────────────────── */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* My Appointments Section - only shown AFTER payment */}
                            <div>
                                <div className="mb-3">
                                    <h2 className="text-xl font-bold text-gray-900">My Upcoming Sessions</h2>
                                    <p className="text-gray-500">Confirmed sessions ready to join — payment completed</p>
                                </div>

                                {(() => {
                                    // Only show consultations that are paid / in_session / confirmed (post-payment)
                                    const upcomingSessions = consultations.filter(
                                        c => c.status === 'paid' || c.status === 'in_session' || c.status === 'confirmed'
                                    );
                                    return upcomingSessions.length === 0 ? (
                                    <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center h-[400px] flex flex-col items-center justify-center">
                                        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Calendar className="w-8 h-8 text-orange-500" />
                                        </div>
                                        <p className="text-gray-500 font-medium mb-2">No Upcoming Sessions</p>
                                        <p className="text-sm text-gray-400 mb-4 text-center px-4">Book a consultation and complete payment to see your sessions here</p>
                                        <button
                                            onClick={() => onNavigate && onNavigate('veterinarians')}
                                            className="px-6 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all duration-200 shadow-md hover:shadow-lg"
                                        >
                                            Find a Vet
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-4 h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                        {upcomingSessions.map((c) => (
                                            <div key={c.id} className="bg-white border border-green-200 rounded-2xl p-5 hover:shadow-lg transition-all duration-300">
                                                <div className="flex items-start justify-between mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                                                            <CheckCircle className="w-5 h-5 text-green-600" />
                                                        </div>
                                                        <div>
                                                            <h3 className="font-bold text-gray-900">Dr. {c.vet_name}</h3>
                                                            <p className="text-xs text-gray-500">{c.pet_name} • {c.pet_type}</p>
                                                        </div>
                                                    </div>
                                                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                                                        {c.status === 'in_session' ? '🎥 In Session' : '✅ Ready to Join'}
                                                    </span>
                                                </div>

                                                {c.condition && (
                                                    <p className="text-sm text-gray-500 mb-3 bg-gray-50 rounded-lg px-3 py-2">
                                                        <span className="font-medium">Condition:</span> {c.condition}
                                                    </p>
                                                )}

                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="font-bold text-gray-900">PKR {c.total_amount}</span>
                                                    <span className="text-xs text-gray-400">
                                                        {new Date(c.created_at).toLocaleDateString()}
                                                    </span>
                                                </div>

                                                <button
                                                    onClick={() => onJoinConsultation && onJoinConsultation(c)}
                                                    className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-orange-500/20 hover:scale-[1.02]"
                                                >
                                                    <Video size={16} /> Join Session
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                );
                                })()}
                            </div>

                            {/* ── My Consultation Requests ─────────────────────── */}
                            <div>
                                <div className="mb-3">
                                    <h2 className="text-xl font-bold text-gray-900">My Consultation Requests</h2>
                                    <p className="text-gray-500">Requests awaiting vet response</p>
                                </div>

                                {(() => {
                                    const prePaymentConsultations = consultations.filter(
                                        c => c.status === 'pending' || c.status === 'accepted' || c.status === 'rejected'
                                    );
                                    return prePaymentConsultations.length === 0 ? (
                                        <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center h-[400px] flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <Stethoscope className="w-8 h-8 text-orange-500" />
                                            </div>
                                            <p className="text-gray-500 font-medium mb-2">No Pending Requests</p>
                                            <p className="text-sm text-gray-400 mb-4 text-center px-4">Send a consultation request to a vet to get started</p>
                                            <button
                                                onClick={() => onNavigate && onNavigate('veterinarians')}
                                                className="px-6 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all duration-200"
                                            >
                                                Find a Vet
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-4 h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                            {prePaymentConsultations.map((c) => {
                                                const statusConfig = {
                                                    pending:  { label: 'Waiting for vet…',    badge: 'bg-yellow-100 text-yellow-700', icon: '⏳' },
                                                    accepted: { label: 'Accepted — Pay Now!', badge: 'bg-blue-100 text-blue-700',    icon: '✅' },
                                                    rejected: { label: 'Request Rejected',    badge: 'bg-red-100 text-red-700',      icon: '❌' },
                                                };
                                                const cfg = statusConfig[c.status] || statusConfig.pending;
                                                return (
                                                    <div key={c.id} className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-lg transition-all">
                                                        <div className="flex items-start justify-between mb-3">
                                                            <div>
                                                                <h3 className="font-bold text-gray-900">Dr. {c.vet_name}</h3>
                                                                <p className="text-xs text-gray-500">{c.pet_name} • {c.pet_type}</p>
                                                            </div>
                                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${cfg.badge}`}>
                                                                {cfg.icon} {cfg.label}
                                                            </span>
                                                        </div>

                                                        {c.condition && (
                                                            <p className="text-sm text-gray-500 mb-3 bg-gray-50 rounded-lg px-3 py-2">
                                                                <span className="font-medium">Condition:</span> {c.condition}
                                                            </p>
                                                        )}

                                                        <div className="flex items-center justify-between mb-3">
                                                            <span className="font-bold text-gray-900">PKR {c.total_amount}</span>
                                                            <span className="text-xs text-gray-400">
                                                                {new Date(c.created_at).toLocaleDateString()}
                                                            </span>
                                                        </div>

                                                        {/* Actions */}
                                                        <div className="flex gap-2">
                                                            {c.status === 'accepted' && (
                                                                <button
                                                                    onClick={() => onPayConsultation && onPayConsultation(c)}
                                                                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl text-sm transition-all shadow-lg shadow-blue-200"
                                                                >
                                                                    💳 Pay Now
                                                                </button>
                                                            )}
                                                            {c.status === 'pending' && (
                                                                <button
                                                                    onClick={() => onCancelAppointment && onCancelAppointment(c.id, 'consultation')}
                                                                    className="flex-1 bg-white border border-red-200 text-red-600 font-bold py-2 rounded-xl text-sm hover:bg-red-50 transition-all flex items-center justify-center gap-1"
                                                                >
                                                                    <X size={14} /> Cancel Request
                                                                </button>
                                                            )}
                                                            {c.status === 'rejected' && (
                                                                <>
                                                                    <button
                                                                        onClick={() => onNavigate && onNavigate('veterinarians')}
                                                                        className="flex-1 bg-gray-100 text-gray-600 font-bold py-2 rounded-xl text-sm hover:bg-gray-200 transition-all"
                                                                    >
                                                                        Try Another Vet
                                                                    </button>
                                                                    <button
                                                                        onClick={() => onCancelAppointment && onCancelAppointment(c.id, 'consultation')}
                                                                        className="flex-1 bg-white border border-red-200 text-red-600 font-bold py-2 rounded-xl text-sm hover:bg-red-50 transition-all flex items-center justify-center gap-1"
                                                                        title="Remove this request"
                                                                    >
                                                                        <X size={14} /> Remove
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    );
                                })()}
                            </div>
                        </div>


                        {/* Upcoming Appointments Section Removed */}
                    </div>
                </div>
            </div>

            {/* Modals */}
            <AddPetModal
                isOpen={isAddPetOpen}
                onClose={() => setIsAddPetOpen(false)}
                onAddPet={handleAddPetWrapper}
                language={language}
            />

            {/* Edit Pet Modal */}
            {editingPet && (
                <EditPetModal
                    pet={editingPet}
                    language={language}
                    onClose={() => setEditingPet(null)}
                    onSave={(petData) => {
                        if (onEditPet) onEditPet(editingPet.id, petData);
                        setEditingPet(null);
                    }}
                />
            )}

            {/* Delete Pet Confirmation Modal */}
            {deletingPetId !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in duration-200">
                        <div className="text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-8 h-8 text-red-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Remove Pet?</h3>
                            <p className="text-gray-500 text-sm mb-6">This will permanently remove this pet profile. This action cannot be undone.</p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => {
                                        if (onDeletePet) onDeletePet(deletingPetId);
                                        setDeletingPetId(null);
                                    }}
                                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-all duration-200"
                                >
                                    Yes, Remove
                                </button>
                                <button
                                    onClick={() => setDeletingPetId(null)}
                                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3 rounded-xl transition-all duration-200"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <DiagnosisReportModal
                isOpen={isReportModalOpen}
                onClose={() => setIsReportModalOpen(false)}
                diagnosis={selectedDiagnosis}
                onDownload={() => handleDownloadReport(selectedDiagnosis)}
                text={t.diagnosis || {}}
            />
        </div>
    );
};

// ─── Edit Pet Modal ──────────────────────────────────────────────────────────
const EditPetModal = ({ pet, language = 'en', onClose, onSave }) => {
    const [formData, setFormData] = useState({
        name: pet.name || '',
        breed: pet.breed || '',
        age: pet.age || '',
        gender: pet.gender || 'Male',
        pet_type: pet.pet_type || 'Dog'
    });
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(pet.image || null);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ ...formData, image: imageFile });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-900">Edit Pet Profile</h2>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                            <X size={24} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Photo */}
                        <div className="flex flex-col items-center mb-2">
                            <label className="cursor-pointer relative group">
                                <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-300 hover:border-orange-500 transition-all overflow-hidden">
                                    {imagePreview
                                        ? <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                                        : <div className="text-center"><span className="text-xs text-gray-500">Upload Photo</span></div>
                                    }
                                </div>
                                <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                                <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                                    Change
                                </div>
                            </label>
                        </div>

                        {/* Pet Type */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Pet Type</label>
                            <select
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all bg-white"
                                value={formData.pet_type}
                                onChange={(e) => setFormData({ ...formData, pet_type: e.target.value })}
                            >
                                <option value="Dog">Dog</option>
                                <option value="Cat">Cat</option>
                                <option value="Cow">Cow</option>
                                <option value="Goat">Goat</option>
                                <option value="Buffalo">Buffalo</option>
                                <option value="Fox">Fox</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        {/* Name */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Pet Name</label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Enter pet name"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all"
                            />
                        </div>

                        {/* Breed */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Breed</label>
                            <input
                                type="text"
                                required
                                value={formData.breed}
                                onChange={(e) => setFormData({ ...formData, breed: e.target.value })}
                                placeholder="Enter breed"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all"
                            />
                        </div>

                        {/* Age & Gender */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Age</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.age}
                                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                                    placeholder="e.g. 2 years"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Gender</label>
                                <select
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all bg-white"
                                    value={formData.gender}
                                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                >
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button
                                type="submit"
                                className="flex-1 bg-orange-500 text-white font-bold py-3.5 rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/30"
                            >
                                Save Changes
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-6 bg-white border border-gray-200 text-gray-700 font-bold py-3.5 rounded-xl hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
