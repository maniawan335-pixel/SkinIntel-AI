import React, { useState } from 'react';
import { ArrowLeft, Camera, User, ChevronDown } from 'lucide-react';
import { translations } from '../utils/translations';

const Profile = ({ onBack, language = 'en', setLanguage, user }) => {
    const t = translations[language];

    // Helper to split name
    const getNames = (fullName) => {
        if (!fullName) return { first: '', last: '' };
        const parts = fullName.split(' ');
        const first = parts[0];
        const last = parts.slice(1).join(' ');
        return { first, last };
    };

    const { first: firstName, last: lastName } = getNames(user?.full_name);
    const email = user?.email || '';
    const phone = user?.phone || '';
    const profilePhoto = null; // No photo upload for now

    const profileText = {
        title: t.profile?.title || "Profile Settings",
        subtitle: t.profile?.subtitle || "Manage Your Account Information",
        backToDashboard: t.profile?.backToDashboard || "Back to Dashboard",
        changePhoto: t.profile?.changePhoto || "Profile Photo",
        photoFormat: t.profile?.photoFormat || "JPG, PNG Max 10MB",
        firstName: t.profile?.firstName || "First Name",
        lastName: t.profile?.lastName || "Last Name",
        email: t.profile?.email || "Email",
        phone: t.profile?.phone || "Phone",
    };

    return (
        <div className={`min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
            {/* Header */}
            <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-md">
                                <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                                </svg>
                            </div>
                            <div>
                                <span className="font-bold text-xl text-orange-500">Skin Intel</span>
                                <p className="text-xs text-gray-400">{t.common?.petCarePlatform || "PetCare AI Platform"}</p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="relative group">
                            <div className="bg-orange-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold cursor-pointer">
                                {t.languageName} <ChevronDown size={16} />
                            </div>
                            {setLanguage && (
                                <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                                    <button onClick={() => setLanguage('en')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium rounded-t-lg">English</button>
                                    <button onClick={() => setLanguage('es')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium">Español</button>
                                    <button onClick={() => setLanguage('fr')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium">Français</button>
                                    <button onClick={() => setLanguage('de')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium">Deutsch</button>
                                    <button onClick={() => setLanguage('ur')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium rounded-b-lg">اردو</button>
                                </div>
                            )}
                        </div>
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                            {profilePhoto ? (
                                <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <User className="w-6 h-6 text-gray-500" />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-4xl mx-auto px-4 py-8">
                <button
                    onClick={onBack}
                    className="flex items-center gap-2 text-gray-700 hover:text-gray-900 mb-6 font-medium"
                >
                    <ArrowLeft size={20} />
                    {profileText.backToDashboard}
                </button>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                    <div className="mb-8">
                        <h1 className="text-2xl font-bold text-gray-900 mb-2">{profileText.title}</h1>
                        <p className="text-gray-500">{profileText.subtitle}</p>
                    </div>

                    {/* Profile Photo - Read Only */}
                    <div className="mb-8">
                        <label className="block text-sm font-bold text-gray-900 mb-4">{profileText.changePhoto}</label>
                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                    {profilePhoto ? (
                                        <img src={profilePhoto} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-10 h-10 text-gray-400" />
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Read Only Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <div>
                            <label className="block text-sm font-bold text-gray-900 mb-2">{profileText.firstName}</label>
                            <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                                {firstName || '-'}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-900 mb-2">{profileText.lastName}</label>
                            <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                                {lastName || '-'}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-900 mb-2">{profileText.email}</label>
                            <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                                {email || '-'}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-900 mb-2">{profileText.phone}</label>
                            <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                                {phone || '-'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
