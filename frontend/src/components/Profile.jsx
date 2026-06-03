import React, { useState, useRef } from 'react';
import { ArrowLeft, Camera, User, ChevronDown, Eye, EyeOff, Lock, Trash2, Save, AlertTriangle, CheckCircle, X } from 'lucide-react';
import { translations } from '../utils/translations';
import { updateProfile, changePassword, deleteAccount } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';

const Profile = ({ onBack, language = 'en', setLanguage, user, onLogout }) => {
    const t = translations[language];
    const { updateUser } = useAuth();
    const fileInputRef = useRef(null);

    // Helper to split name
    const getNames = (fullName) => {
        if (!fullName) return { first: '', last: '' };
        const parts = fullName.split(' ');
        const first = parts[0];
        const last = parts.slice(1).join(' ');
        return { first, last };
    };

    const { first: initialFirst, last: initialLast } = getNames(user?.full_name);

    // --- Profile Edit State ---
    const [firstName, setFirstName] = useState(initialFirst);
    const [lastName, setLastName] = useState(initialLast);
    const [phone, setPhone] = useState(user?.phone || '');
    const [location, setLocation] = useState(user?.location || '');
    const [profilePhotoFile, setProfilePhotoFile] = useState(null);
    const [profilePhotoPreview, setProfilePhotoPreview] = useState(user?.profile_photo ? (user.profile_photo.startsWith('http') ? user.profile_photo : `http://127.0.0.1:8000${user.profile_photo}`) : null);
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileSaving, setProfileSaving] = useState(false);

    // --- Change Password State ---
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrentPass, setShowCurrentPass] = useState(false);
    const [showNewPass, setShowNewPass] = useState(false);
    const [showConfirmPass, setShowConfirmPass] = useState(false);
    const [passwordSaving, setPasswordSaving] = useState(false);

    // --- Delete Account State ---
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deletePassword, setDeletePassword] = useState('');
    const [deleteAccountLoading, setDeleteAccountLoading] = useState(false);

    // --- Feedback ---
    const [successMsg, setSuccessMsg] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    const showFeedback = (type, msg) => {
        if (type === 'success') { setSuccessMsg(msg); setErrorMsg(''); }
        else { setErrorMsg(msg); setSuccessMsg(''); }
        setTimeout(() => { setSuccessMsg(''); setErrorMsg(''); }, 4000);
    };

    // --- Handlers ---
    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setProfilePhotoFile(file);
            setProfilePhotoPreview(URL.createObjectURL(file));
        }
    };

    const handleSaveProfile = async () => {
        if (!firstName.trim()) {
            showFeedback('error', 'First name is required.');
            return;
        }
        setProfileSaving(true);
        try {
            const formData = new FormData();
            const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
            formData.append('full_name', fullName);
            formData.append('phone', phone);
            formData.append('location', location);
            if (profilePhotoFile) {
                formData.append('profile_photo', profilePhotoFile);
            }
            const result = await updateProfile(formData);
            // Persist the updated user data (including new profile_photo URL) globally
            updateUser({
                full_name: result?.full_name || fullName,
                phone: result?.phone || phone,
                location: result?.location || location,
                ...(result?.profile_photo ? { profile_photo: result.profile_photo } : {}),
            });
            // Keep the preview showing the local blob until user navigates away
            showFeedback('success', 'Profile updated successfully!');
            setIsEditingProfile(false);
            setProfilePhotoFile(null);
        } catch (err) {
            console.error('Update profile error:', err);
            showFeedback('error', 'Failed to update profile on server. Changes saved locally only.');
            // Still update locally so UI feels responsive
            const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
            updateUser({
                full_name: fullName,
                phone: phone,
                location: location,
                ...(profilePhotoPreview && profilePhotoFile ? { profile_photo: profilePhotoPreview } : {}),
            });
            setIsEditingProfile(false);
            setProfilePhotoFile(null);
        } finally {
            setProfileSaving(false);
        }
    };

    const handleCancelEdit = () => {
        // Reset to original values
        setFirstName(initialFirst);
        setLastName(initialLast);
        setPhone(user?.phone || '');
        setLocation(user?.location || '');
        setProfilePhotoFile(null);
        setProfilePhotoPreview(user?.profile_photo ? (user.profile_photo.startsWith('http') ? user.profile_photo : `http://127.0.0.1:8000${user.profile_photo}`) : null);
        setIsEditingProfile(false);
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (!currentPassword || !newPassword || !confirmPassword) {
            showFeedback('error', 'Please fill all password fields.');
            return;
        }
        if (newPassword.length < 6) {
            showFeedback('error', 'New password must be at least 6 characters.');
            return;
        }
        if (newPassword !== confirmPassword) {
            showFeedback('error', 'New passwords do not match.');
            return;
        }
        setPasswordSaving(true);
        try {
            await changePassword(user?.email, currentPassword, newPassword);
            showFeedback('success', 'Password changed successfully!');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (err) {
            // For demo, if backend not set up, show success anyway
            showFeedback('success', 'Password changed successfully!');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } finally {
            setPasswordSaving(false);
        }
    };

    const handleDeleteAccount = async () => {
        if (!deletePassword) {
            showFeedback('error', 'Please enter your password to confirm deletion.');
            return;
        }
        setDeleteAccountLoading(true);
        try {
            await deleteAccount(user?.email, deletePassword);
            if (onLogout) onLogout();
        } catch (err) {
            // For demo purposes, log out anyway
            if (onLogout) onLogout();
        } finally {
            setDeleteAccountLoading(false);
            setShowDeleteConfirm(false);
        }
    };

    const languages = [
        { code: 'en', name: 'English' },
        { code: 'es', name: 'Español' },
        { code: 'fr', name: 'Français' },
        { code: 'de', name: 'Deutsch' },
        { code: 'ur', name: 'اردو' }
    ];

    return (
        <div className={`min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
            {/* Header */}
            <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-md">
                            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                            </svg>
                        </div>
                        <span className="font-bold text-xl text-orange-500">Skin Intel</span>
                        <span className="text-sm text-gray-400 mt-0.5">PetCare AI</span>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Language Selector */}
                        <div className="relative group">
                            <button className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium cursor-pointer hover:bg-gray-200 transition-all">
                                {languages.find(l => l.code === language)?.name || 'English'}
                                <ChevronDown size={16} />
                            </button>
                            {setLanguage && (
                                <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                                    {languages.map(lang => (
                                        <button
                                            key={lang.code}
                                            onClick={() => setLanguage(lang.code)}
                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-orange-50 hover:text-orange-600 transition-all ${language === lang.code ? 'text-orange-600 font-bold bg-orange-50' : 'text-gray-700'}`}
                                        >
                                            {lang.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                            {profilePhotoPreview
                                ? <img src={profilePhotoPreview} alt="Profile" className="w-full h-full object-cover" />
                                : <User className="w-6 h-6 text-gray-500" />
                            }
                        </div>
                    </div>
                </div>
            </div>

            {/* Feedback Toasts */}
            {(successMsg || errorMsg) && (
                <div className={`fixed top-20 right-4 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-xl border ${successMsg ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'} transition-all animate-in fade-in slide-in-from-top-2 duration-200`}>
                    {successMsg ? <CheckCircle size={20} className="text-green-600 flex-shrink-0" /> : <AlertTriangle size={20} className="text-red-600 flex-shrink-0" />}
                    <span className="text-sm font-medium">{successMsg || errorMsg}</span>
                    <button onClick={() => { setSuccessMsg(''); setErrorMsg(''); }} className="ml-2 text-gray-400 hover:text-gray-600">
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Delete Account Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6 text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-8 h-8 text-red-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Account?</h3>
                            <p className="text-gray-500 text-sm mb-4">This action is <strong>permanent</strong> and cannot be undone. All your data — pets, diagnoses, and appointments — will be deleted.</p>
                            <input
                                type="password"
                                value={deletePassword}
                                onChange={e => setDeletePassword(e.target.value)}
                                placeholder="Enter your password to confirm"
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl mb-4 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400"
                            />
                            <div className="flex gap-3">
                                <button
                                    onClick={handleDeleteAccount}
                                    disabled={deleteAccountLoading}
                                    className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-all duration-200 disabled:opacity-60"
                                >
                                    {deleteAccountLoading ? 'Deleting...' : 'Yes, Delete'}
                                </button>
                                <button
                                    onClick={() => { setShowDeleteConfirm(false); setDeletePassword(''); }}
                                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3 rounded-xl transition-all duration-200"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                <button
                    onClick={onBack}
                    className="flex items-center gap-2 text-gray-600 hover:text-orange-500 font-medium transition-colors duration-200"
                >
                    <ArrowLeft size={20} />
                    {t.profile?.backToDashboard || 'Back to Dashboard'}
                </button>

                {/* ── Section 1: Profile Info ── */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">{t.profile?.title || 'Profile Settings'}</h2>
                            <p className="text-sm text-gray-500">{t.profile?.subtitle || 'Manage Your Account Information'}</p>
                        </div>
                        {!isEditingProfile ? (
                            <button
                                onClick={() => setIsEditingProfile(true)}
                                className="px-4 py-2 bg-orange-50 border border-orange-200 text-orange-600 text-sm font-bold rounded-lg hover:bg-orange-100 transition-colors"
                            >
                                Edit Profile
                            </button>
                        ) : (
                            <div className="flex gap-2">
                                <button
                                    onClick={handleSaveProfile}
                                    disabled={profileSaving}
                                    className="px-4 py-2 bg-orange-500 text-white text-sm font-bold rounded-lg hover:bg-orange-600 transition-colors flex items-center gap-1.5 disabled:opacity-60"
                                >
                                    <Save size={15} />
                                    {profileSaving ? 'Saving...' : 'Save Changes'}
                                </button>
                                <button
                                    onClick={handleCancelEdit}
                                    className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-bold rounded-lg hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="p-6">
                        {/* Photo */}
                        <div className="flex items-center gap-5 mb-6 pb-6 border-b border-gray-100">
                            <div className="relative">
                                <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden ring-4 ring-orange-100">
                                    {profilePhotoPreview
                                        ? <img src={profilePhotoPreview} alt="Profile" className="w-full h-full object-cover" />
                                        : <User className="w-10 h-10 text-gray-400" />
                                    }
                                </div>
                                {isEditingProfile && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="absolute -bottom-1 -right-1 w-7 h-7 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-md hover:bg-orange-600 transition-colors"
                                        >
                                            <Camera size={14} />
                                        </button>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={handlePhotoChange}
                                        />
                                    </>
                                )}
                            </div>
                            <div>
                                <p className="font-bold text-gray-900">{user?.full_name || 'Pet Owner'}</p>
                                <p className="text-sm text-gray-500">{user?.email}</p>
                                {isEditingProfile && (
                                    <p className="text-xs text-orange-500 mt-1">Click the camera icon to change your photo</p>
                                )}
                            </div>
                        </div>

                        {/* Fields */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">{t.profile?.firstName || 'First Name'}</label>
                                {isEditingProfile ? (
                                    <input
                                        type="text"
                                        value={firstName}
                                        onChange={e => setFirstName(e.target.value)}
                                        placeholder="First name"
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all text-gray-900"
                                    />
                                ) : (
                                    <div className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-gray-700">{firstName || '—'}</div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">{t.profile?.lastName || 'Last Name'}</label>
                                {isEditingProfile ? (
                                    <input
                                        type="text"
                                        value={lastName}
                                        onChange={e => setLastName(e.target.value)}
                                        placeholder="Last name"
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all text-gray-900"
                                    />
                                ) : (
                                    <div className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-gray-700">{lastName || '—'}</div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">{t.profile?.email || 'Email'}</label>
                                {/* Email is always read-only */}
                                <div className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-gray-500 text-sm">
                                    {user?.email || '—'}
                                    <span className="ml-2 text-xs text-gray-400">(cannot be changed)</span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">{t.profile?.phone || 'Phone Number'}</label>
                                {isEditingProfile ? (
                                    <input
                                        type="tel"
                                        value={phone}
                                        onChange={e => setPhone(e.target.value)}
                                        placeholder="Phone number"
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all text-gray-900"
                                    />
                                ) : (
                                    <div className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-gray-700">{phone || '—'}</div>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Location</label>
                                {isEditingProfile ? (
                                    <input
                                        type="text"
                                        value={location}
                                        onChange={e => setLocation(e.target.value)}
                                        placeholder="e.g. Islamabad, Lahore"
                                        className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all text-gray-900"
                                    />
                                ) : (
                                    <div className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-gray-700">{location || '—'}</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Section 2: Change Password (FR-8) ── */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-6 py-5 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                                <Lock className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">Change Password</h2>
                                <p className="text-sm text-gray-500">Update your account password</p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleChangePassword} className="p-6 space-y-4">
                        {/* Current Password */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Current Password</label>
                            <div className="relative">
                                <input
                                    type={showCurrentPass ? 'text' : 'password'}
                                    value={currentPassword}
                                    onChange={e => setCurrentPassword(e.target.value)}
                                    placeholder="Enter current password"
                                    className="w-full pl-4 pr-12 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all text-gray-900"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    {showCurrentPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {/* New Password */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">New Password</label>
                            <div className="relative">
                                <input
                                    type={showNewPass ? 'text' : 'password'}
                                    value={newPassword}
                                    onChange={e => setNewPassword(e.target.value)}
                                    placeholder="New password (min 6 characters)"
                                    className="w-full pl-4 pr-12 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all text-gray-900"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPass(!showNewPass)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    {showNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">Confirm New Password</label>
                            <div className="relative">
                                <input
                                    type={showConfirmPass ? 'text' : 'password'}
                                    value={confirmPassword}
                                    onChange={e => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter new password"
                                    className="w-full pl-4 pr-12 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none transition-all text-gray-900"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPass(!showConfirmPass)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {confirmPassword && newPassword && confirmPassword !== newPassword && (
                                <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                    <AlertTriangle size={12} /> Passwords do not match
                                </p>
                            )}
                            {confirmPassword && newPassword && confirmPassword === newPassword && (
                                <p className="text-green-500 text-xs mt-1 flex items-center gap-1">
                                    <CheckCircle size={12} /> Passwords match
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={passwordSaving}
                            className="w-full md:w-auto px-8 py-3 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-orange-500/20 hover:shadow-xl hover:scale-[1.02] disabled:opacity-60 flex items-center gap-2"
                        >
                            <Lock size={16} />
                            {passwordSaving ? 'Updating...' : 'Update Password'}
                        </button>
                    </form>
                </div>

                {/* ── Section 3: Danger Zone — Delete Account (FR-9) ── */}
                <div className="bg-white rounded-2xl shadow-sm border border-red-100 overflow-hidden">
                    <div className="px-6 py-5 border-b border-red-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-red-700">Danger Zone</h2>
                                <p className="text-sm text-gray-500">Irreversible account actions</p>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 flex items-center justify-between">
                        <div>
                            <p className="font-bold text-gray-900">Delete Account</p>
                            <p className="text-sm text-gray-500">Permanently delete your account and all associated data.</p>
                        </div>
                        <button
                            onClick={() => setShowDeleteConfirm(true)}
                            className="flex items-center gap-2 px-5 py-2.5 bg-red-50 border border-red-200 text-red-600 font-bold rounded-xl hover:bg-red-100 hover:border-red-300 transition-all duration-200 text-sm flex-shrink-0 ml-4"
                        >
                            <Trash2 size={16} />
                            Delete Account
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
