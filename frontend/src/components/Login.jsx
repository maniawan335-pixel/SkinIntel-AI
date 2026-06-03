import React, { useState } from 'react';
import { Mail, Lock, Facebook, User, Phone, ArrowLeft, FileText, Stethoscope, AlertTriangle, CheckCircle } from 'lucide-react';
import { signupUser, vetSignup, loginUser, vetLogin } from '../utils/api';
import { translations } from '../utils/translations';
import { VET_SPECIALTIES } from '../utils/constants';
import { ChevronDown, X, Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Login = ({ onLogin, onHome, language = 'en' }) => {
    const t = translations[language];
    const { login } = useAuth();
    const [role, setRole] = useState('owner'); // 'owner' or 'vet'
    const [activeTab, setActiveTab] = useState('login'); // 'login' or 'signup'

    // Login State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // Sign Up State
    const [fullName, setFullName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [licenseNumber, setLicenseNumber] = useState('');
    const [cnicNumber, setCnicNumber] = useState('');
    const [specialization, setSpecialization] = useState('');
    const [location, setLocation] = useState('');

    // UI State
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const [documentLicense, setDocumentLicense] = useState(null);
    const [documentDegree, setDocumentDegree] = useState(null);
    const [documentId, setDocumentId] = useState(null);
    const [documentOther, setDocumentOther] = useState(null);
    const [showSpecialtyDropdown, setShowSpecialtyDropdown] = useState(false);
    const [selectedSpecialties, setSelectedSpecialties] = useState([]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        setSuccessMessage('');

        if (activeTab === 'login') {
            // LOGIN LOGIC
            if (role === 'vet') {
                if (email && password) {
                    try {
                        let response = await vetLogin({ email, password });
                        login(response.user, response.tokens);
                        onLogin();
                    } catch (err) {
                        console.error('Vet Login error:', err);
                        let msg = t.auth.errors?.loginFailed || 'Login failed';
                        if (err.message) {
                            try {
                                const errorObj = JSON.parse(err.message);
                                if (errorObj.error) msg = errorObj.error;
                                else if (typeof errorObj === 'object') msg = Object.values(errorObj).flat().join(' ');
                                else msg = err.message;
                            } catch (e) {
                                msg = err.message;
                            }
                        }
                        setErrorMessage(msg);
                    }
                } else {
                    setErrorMessage(t.auth.errors?.fillAll || "Please fill all fields");
                }
                return;
            }

            // Owner Login logic
            if (email && password) {
                try {
                    let response = await loginUser({ email, password });
                    login(response.user, response.tokens);
                    onLogin();
                } catch (err) {
                    console.error('Login error:', err);
                    let msg = t.auth.errors?.loginFailed || 'Login failed';
                    if (err.message) {
                        try {
                            const errorObj = JSON.parse(err.message);
                            if (errorObj.error) msg = errorObj.error;
                            else if (typeof errorObj === 'object') msg = Object.values(errorObj).flat().join(' ');
                            else msg = err.message;
                        } catch (e) {
                            msg = err.message;
                        }
                    }
                    setErrorMessage(msg);
                }
            }
        } else {
            // SIGN UP LOGIC
            try {
                // Password Validation
                if (password.length < 6) {
                    setErrorMessage(t.auth.errors?.passwordLength || "Password must be at least 6 characters long");
                    return;
                }

                if (role === 'owner') {
                    if (fullName && email && phoneNumber && location && password) {
                        await signupUser({
                            full_name: fullName,
                            email,
                            phone: phoneNumber,
                            location,
                            password
                        });
                        setSuccessMessage(t.auth.success.accountCreated);
                        setActiveTab('login');
                    } else {
                        setErrorMessage(t.auth.errors.fillAll);
                    }
                } else {
                    // VET SIGNUP
                    const specString = selectedSpecialties.join(', ');
                    if (fullName && email && licenseNumber && cnicNumber && specString && password && documentLicense && documentDegree && documentId) {
                        const formData = new FormData();
                        formData.append('full_name', fullName);
                        formData.append('email', email);
                        formData.append('license_number', licenseNumber);
                        formData.append('cnic_number', cnicNumber);
                        formData.append('location', location);
                        formData.append('specialization', specString);
                        formData.append('password', password);
                        formData.append('phone', phoneNumber || '');
                        formData.append('document_license', documentLicense);
                        formData.append('document_degree', documentDegree);
                        formData.append('document_id', documentId);
                        if (documentOther) {
                            formData.append('document_other', documentOther);
                        }
                        
                        await vetSignup(formData);
                        setSuccessMessage(t.auth.success?.vetCreated || "Vet account created successfully! Please check your email to verify.");
                        setActiveTab('login');
                    } else {
                        setErrorMessage(t.auth.errors.fillAll);
                    }
                }
            } catch (err) {
                console.error('Signup error:', err);
                let msg = t.auth.errors.signupFailed;
                if (err.message) {
                    try {
                        const errorObj = JSON.parse(err.message);
                        if (typeof errorObj === 'object') {
                            msg = Object.values(errorObj).flat().join(' ');
                        } else {
                            msg = err.message;
                        }
                    } catch (e) {
                        msg = err.message;
                    }
                }
                setErrorMessage(msg);
            }
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#FFF7ED] p-4">

            {/* Header Section */}
            <div className="w-full max-w-md mb-6">
                <button
                    onClick={onHome}
                    className="flex items-center text-gray-600 hover:text-orange-500 font-medium mb-6 transition-all duration-200 hover:gap-3 gap-2"
                >
                    <ArrowLeft size={20} />
                    {t.auth.backToHome}
                </button>

                <div className="flex flex-col items-center justify-center gap-2 mb-2">
                    <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-md">
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                        </svg>
                    </div>
                    <div className="text-center">
                        <h1 className="font-bold text-2xl leading-none text-gray-800">Skin Intel</h1>
                        <span className="text-sm text-gray-500 leading-tight">{t.common?.petCarePlatform || "PetCare AI Platform"}</span>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden mb-8">
                {/* Top Tabs */}
                <div className="flex bg-gray-100 p-1.5 m-6 rounded-xl">
                    <button
                        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${activeTab === 'login' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                            }`}
                        onClick={() => setActiveTab('login')}
                    >
                        {t.auth.login}
                    </button>
                    <button
                        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${activeTab === 'signup' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                            }`}
                        onClick={() => setActiveTab('signup')}
                    >
                        {t.auth.signup}
                    </button>
                </div>

                <div className="px-8 pb-8">
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-gray-900">
                            {activeTab === 'login' ? t.auth.welcomeBack : t.auth.createAccount}
                        </h2>
                        <p className="text-gray-500 mt-1">
                            {activeTab === 'login' ? t.auth.signInSubtitle : t.auth.joinSubtitle}
                        </p>
                    </div>

                    {/* Role Toggle */}
                    <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
                        <button
                            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${role === 'owner' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                }`}
                            onClick={() => setRole('owner')}
                        >
                            {t.auth.petOwner}
                        </button>
                        <button
                            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${role === 'vet' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                }`}
                            onClick={() => setRole('vet')}
                        >
                            {t.auth.veterinarian}
                        </button>
                    </div>

                    {/* Error Modal */}
                    {errorMessage && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
                                <div className="p-6 text-center">
                                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <AlertTriangle className="w-8 h-8 text-red-600" />
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2">{t.common?.error || "Error"}</h3>
                                    <p className="text-gray-500 mb-6">{errorMessage}</p>
                                    <button
                                        onClick={() => setErrorMessage('')}
                                        className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3 rounded-xl transition-all duration-200 hover:shadow-md"
                                    >
                                        {t.common?.close || "Close"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Success Modal */}
                    {successMessage && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
                                <div className="p-6 text-center">
                                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <CheckCircle className="w-8 h-8 text-green-600" />
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2">{t.common?.success || "Success"}</h3>
                                    <p className="text-gray-500 mb-6">{successMessage}</p>
                                    <button
                                        onClick={() => {
                                            setSuccessMessage('');
                                            if (activeTab === 'signup') setActiveTab('login');
                                        }}
                                        className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 hover:scale-[1.02]"
                                    >
                                        {t.common?.continueLogin || "Continue to Login"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <form className="space-y-4" onSubmit={handleSubmit}>
                        {activeTab === 'signup' && (
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-1.5">{t.auth.fullName}</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <User className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:bg-white transition-all duration-200"
                                        placeholder={role === 'vet' ? t.auth.placeholders.vetName : t.auth.placeholders.name}
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">{t.auth.email}</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Mail className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                    placeholder={t.auth.placeholders.email}
                                />
                            </div>
                        </div>
                        {activeTab === 'signup' && role === 'owner' && (
                            <>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">{t.auth.phone}</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Phone className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="tel"
                                            required
                                            value={phoneNumber}
                                            onChange={(e) => setPhoneNumber(e.target.value)}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                            placeholder={t.auth.placeholders.phone}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Location</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FileText className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                            placeholder="e.g. Islamabad, Lahore"
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === 'signup' && role === 'vet' && (
                            <>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">{t.auth.license}</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FileText className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={licenseNumber}
                                            onChange={(e) => setLicenseNumber(e.target.value)}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                            placeholder={t.auth.placeholders.license}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">CNIC Number</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <User className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={cnicNumber}
                                            onChange={(e) => setCnicNumber(e.target.value)}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                            placeholder="e.g. 12345-6789012-3"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Location</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FileText className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={location}
                                            onChange={(e) => setLocation(e.target.value)}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                            placeholder="e.g. Islamabad, Lahore"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Specialization (Select multiple)</label>
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setShowSpecialtyDropdown(!showSpecialtyDropdown)}
                                            className="w-full flex items-center justify-between pl-3 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all text-left"
                                        >
                                            <div className="flex flex-wrap gap-1 items-center overflow-hidden">
                                                <Stethoscope className="h-5 w-5 text-gray-400 mr-2 flex-shrink-0" />
                                                {selectedSpecialties.length === 0 ? (
                                                    <span className="text-gray-400">{t.auth.placeholders.spec}</span>
                                                ) : (
                                                    selectedSpecialties.map(spec => (
                                                        <span key={spec} className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                                            {spec}
                                                            <X 
                                                                size={10} 
                                                                className="cursor-pointer hover:text-orange-900" 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedSpecialties(selectedSpecialties.filter(s => s !== spec));
                                                                }}
                                                            />
                                                        </span>
                                                    ))
                                                )}
                                            </div>
                                            <ChevronDown size={20} className={`text-gray-400 transition-transform ${showSpecialtyDropdown ? 'rotate-180' : ''}`} />
                                        </button>

                                        {showSpecialtyDropdown && (
                                            <div className="absolute z-10 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-2xl max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200 no-scrollbar">
                                                <div className="p-2 space-y-1">
                                                    {VET_SPECIALTIES.map((spec) => {
                                                        const isSelected = selectedSpecialties.includes(spec);
                                                        return (
                                                            <button
                                                                key={spec}
                                                                type="button"
                                                                onClick={() => {
                                                                    if (isSelected) {
                                                                        setSelectedSpecialties(selectedSpecialties.filter(s => s !== spec));
                                                                    } else {
                                                                        setSelectedSpecialties([...selectedSpecialties, spec]);
                                                                    }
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

                                <div className="space-y-4">
                                    <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2">Verification Documents</h3>
                                    
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 mb-1.5">CNIC / ID Card <span className="text-red-500">*</span></label>
                                        <input
                                            type="file"
                                            required
                                            onChange={(e) => setDocumentId(e.target.files[0])}
                                            className="block w-full text-sm border border-gray-200 rounded-xl bg-gray-50 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 mb-1.5">DVM / Medical Degree <span className="text-red-500">*</span></label>
                                        <input
                                            type="file"
                                            required
                                            onChange={(e) => setDocumentDegree(e.target.files[0])}
                                            className="block w-full text-sm border border-gray-200 rounded-xl bg-gray-50 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Veterinary License <span className="text-red-500">*</span></label>
                                        <input
                                            type="file"
                                            required
                                            onChange={(e) => setDocumentLicense(e.target.files[0])}
                                            className="block w-full text-sm border border-gray-200 rounded-xl bg-gray-50 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 mb-1.5">Other Documents (Optional)</label>
                                        <input
                                            type="file"
                                            onChange={(e) => setDocumentOther(e.target.files[0])}
                                            className="block w-full text-sm border border-gray-200 rounded-xl bg-gray-50 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">{t.auth.phone}</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Phone className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="tel"
                                            required
                                            value={phoneNumber}
                                            onChange={(e) => setPhoneNumber(e.target.value)}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                            placeholder={t.auth.placeholders.phone}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1.5">{t.auth.password}</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                    placeholder={activeTab === 'signup' ? (t.auth.placeholders.createPassword + " (min 6 digits)") : t.auth.placeholders.password}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-all duration-200 shadow-orange-500/20 hover:shadow-lg hover:shadow-orange-500/30 hover:scale-[1.02]"
                        >
                            {activeTab === 'login' ? t.auth.signInBtn : (role === 'owner' ? t.auth.createOwnerBtn : t.auth.createVetBtn)}
                        </button>
                    </form>

                    {activeTab === 'login' && (
                        <div className="mt-4 text-center">
                            <button
                                onClick={() => setShowForgotPassword(true)}
                                className="text-sm font-bold text-orange-500 hover:text-orange-600 transition-colors duration-200 hover:underline"
                            >
                                {t.auth.forgotPassword}
                            </button>
                        </div>
                    )}

                    {/* Forgot Password Modal */}
                    {showForgotPassword && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden p-6">
                                <h3 className="text-xl font-bold text-gray-900 mb-2">Reset Password</h3>
                                <p className="text-gray-500 mb-4">Enter your email address and we'll send you a link to reset your password.</p>
                                <input
                                    type="email"
                                    value={resetEmail}
                                    onChange={(e) => setResetEmail(e.target.value)}
                                    className="block w-full px-4 py-3 border border-gray-200 rounded-xl mb-4 focus:outline-none focus:ring-2 focus:ring-orange-500"
                                    placeholder="Enter your email"
                                />
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => {
                                            if (resetEmail) {
                                                setSuccessMessage("Password reset link sent to " + resetEmail);
                                                setShowForgotPassword(false);
                                                setResetEmail('');
                                            }
                                        }}
                                        className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-all duration-200"
                                    >
                                        Send Link
                                    </button>
                                    <button
                                        onClick={() => setShowForgotPassword(false)}
                                        className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3 rounded-xl transition-all duration-200"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};

export default Login;
