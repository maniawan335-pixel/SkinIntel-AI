import React, { useState } from 'react';
import { Mail, Lock, Facebook, User, Phone, ArrowLeft, FileText, Stethoscope, AlertTriangle, CheckCircle } from 'lucide-react';
import { signupUser, vetSignup, loginUser, vetLogin } from '../utils/api';
import { translations } from '../utils/translations';

const Login = ({ onLogin, onHome, language = 'en' }) => {
    const t = translations[language];
    const [role, setRole] = useState('owner'); // 'owner' or 'vet'
    const [activeTab, setActiveTab] = useState('login'); // 'login' or 'signup'

    // Login State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // Sign Up State
    const [fullName, setFullName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [licenseNumber, setLicenseNumber] = useState('');
    const [specialization, setSpecialization] = useState('');

    // UI State
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const [verificationDoc, setVerificationDoc] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        setSuccessMessage('');

        if (activeTab === 'login') {
            // LOGIN LOGIC
            if (role === 'vet') {
                if (email && password) {
                    if (email === 'vet@example.com' && password === 'password123') {
                        const autoVetUser = {
                            full_name: "Dr. Sarah Johnson",
                            email: email,
                            role: "vet",
                            license_number: "VET12345",
                            specialization: "Dermatology"
                        };
                        onLogin(autoVetUser);
                    } else {
                        if (password.length < 6) {
                            setErrorMessage(t.auth.errors?.invalidCredentials || "Invalid credentials");
                        } else {
                            const demoVet = {
                                full_name: "Dr. Demo Vet",
                                email: email,
                                role: "vet",
                                license_number: "VET-DEMO",
                                specialization: "General Practice"
                            };
                            onLogin(demoVet);
                        }
                    }
                } else {
                    setErrorMessage(t.auth.errors.fillAll);
                }
                return;
            }

            // Owner Login logic
            if (email && password) {
                if (password.length < 6) {
                    setErrorMessage(t.auth.errors?.invalidCredentials || "Invalid credentials. Password must be at least 6 characters.");
                } else {
                    // ── BACKEND CALL COMMENTED OUT ──────────────────────────────
                    // try {
                    //     let response;
                    //     response = await loginUser({ email, password });
                    //     onLogin(response.user);
                    // } catch (err) {
                    //     console.error('Login error:', err);
                    //     let msg = t.auth.errors.loginFailed;
                    //     if (err.message) {
                    //         try {
                    //             const errorObj = JSON.parse(err.message);
                    //             if (errorObj.error) msg = errorObj.error;
                    //             else if (typeof errorObj === 'object') msg = Object.values(errorObj).flat().join(' ');
                    //             else msg = err.message;
                    //         } catch (e) {
                    //             msg = err.message;
                    //         }
                    //     }
                    //     setErrorMessage(msg);
                    // }
                    // ── DEMO LOGIN (no backend required) ────────────────────────
                    const demoOwner = {
                        full_name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'Pet Owner',
                        email: email,
                        role: 'owner',
                        phone: ''
                    };
                    onLogin(demoOwner);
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
                    if (fullName && email && phoneNumber && password) {
                        await signupUser({
                            full_name: fullName,
                            email,
                            phone: phoneNumber,
                            password
                        });
                        setSuccessMessage(t.auth.success.accountCreated);
                        setActiveTab('login');
                    } else {
                        setErrorMessage(t.auth.errors.fillAll);
                    }
                } else {
                    // VET SIGNUP
                    if (fullName && email && licenseNumber && specialization && password && verificationDoc) {
                        // Mock Vet Signup API call
                        // await vetSignup({ ... });
                        setSuccessMessage(t.auth.success.vetCreated || "Vet account created successfully! Please login.");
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
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">{t.auth.specialization}</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Stethoscope className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={specialization}
                                            onChange={(e) => setSpecialization(e.target.value)}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                                            placeholder={t.auth.placeholders.spec}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-1.5">Verification Documents</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <FileText className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="file"
                                            required
                                            onChange={(e) => setVerificationDoc(e.target.files[0])}
                                            className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Upload ID or Medical License (PDF/JPG)</p>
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
