import React, { useState } from 'react';
import {
    LogOut,
    Calendar,
    Users,
    Stethoscope,
    Clock,
    CheckCircle,
    XCircle,
    User,
    ChevronDown,
    Video
} from 'lucide-react';
import { translations } from '../utils/translations';

const VetDashboard = ({ onLogout, userName = "Dr. Smith", language = 'en', setLanguage, onNavigate, appointments = [], onJoinCall, onCancelAppointment, onAcceptAppointment }) => {
    const t = translations[language];
    const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);

    const languages = [
        { code: 'en', name: 'English' },
        { code: 'es', name: 'Español' },
        { code: 'fr', name: 'Français' },
        { code: 'de', name: 'Deutsch' },
        { code: 'ur', name: 'اردو' }
    ];

    const currentLangName = languages.find(l => l.code === language)?.name || 'English';

    // Stats for vet
    const stats = [
        { label: t.vetDashboard?.todaysAppointments || 'Today\'s Appointments', value: appointments.filter(a => a.date.includes('Today')).length, icon: Calendar },
        { label: t.vetDashboard?.pendingRequests || 'Pending Requests', value: appointments.filter(a => a.status === 'pending').length, icon: Clock },
        { label: t.confirmed || 'Confirmed', value: appointments.filter(a => a.status === 'confirmed').length, icon: CheckCircle },
    ];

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

                        <button
                            onClick={onLogout}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all duration-200 font-bold hover:shadow-md"
                        >
                            <LogOut size={18} />
                            {t.logout}
                        </button>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Welcome Banner */}
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl p-8 mb-8 text-white">
                    <h1 className="text-3xl font-bold mb-2">{t.vetDashboard?.welcome || "Welcome back"}, {userName}! 👋</h1>
                    <p className="text-orange-100">{t.vetDashboard?.subtitle || "Manage your appointments and consultations"}</p>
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
                                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                                    <stat.icon className="w-6 h-6 text-orange-600" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Appointments */}
                <div>
                    <h2 className="text-xl font-bold text-gray-900 mb-6">{t.upcomingAppointments}</h2>
                    <div className="space-y-4">
                        {appointments.length === 0 ? (
                            <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center">
                                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                <p className="text-gray-500">{t.vetDashboard?.noAppointments || "No appointments scheduled"}</p>
                            </div>
                        ) : (
                            appointments.map((apt, index) => (
                                <div key={index} className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-lg hover:border-orange-200 transition-all duration-300">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
                                                <Users size={24} />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-lg text-gray-900">{apt.type}</h3>
                                                <p className="text-sm text-gray-500">{apt.date}</p>
                                                <p className="text-xs text-gray-400 mt-1">{t.vetDashboard?.patient || "Patient"}: {apt.petOwner || t.vetDashboard?.unknown || 'Unknown'}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white mb-2 uppercase ${apt.status === 'confirmed' ? 'bg-green-500' : 'bg-gray-400'}`}>
                                                    {apt.status === 'confirmed' ? t.confirmed : t.pending}
                                                </span>
                                                <div className="font-bold text-gray-900">{apt.price}</div>
                                            </div>
                                            <div className="flex flex-col gap-2">
                                                {apt.status === 'confirmed' ? (
                                                    <button
                                                        onClick={() => onJoinCall && onJoinCall(apt)}
                                                        className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-all duration-200 hover:shadow-md hover:scale-[1.02]"
                                                    >
                                                        <Video size={16} />
                                                        {t.joinCall || "Join Call"}
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button
                                                            onClick={() => onAcceptAppointment && onAcceptAppointment(index)}
                                                            className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-bold hover:bg-green-600 transition-all duration-200 hover:shadow-md"
                                                        >
                                                            {t.vetDashboard?.accept || "Accept"}
                                                        </button>
                                                        <button
                                                            onClick={() => onCancelAppointment && onCancelAppointment(index)}
                                                            className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-bold hover:bg-red-600 transition-all duration-200 hover:shadow-md"
                                                        >
                                                            {t.vetDashboard?.decline || "Decline"}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VetDashboard;
