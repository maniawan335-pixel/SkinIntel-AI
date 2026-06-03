import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { ShieldAlert, Send, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Complaint = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [reason, setReason] = useState('');
    const [message, setMessage] = useState('');
    const [sessionRef, setSessionRef] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const reasons = [
        "Account wrongly suspended",
        "Verification issue",
        "Unable to access services",
        "Payment issue",
        "Other"
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!reason || !message) {
            setError('Please select a reason and provide details.');
            return;
        }

        setLoading(true);
        setError('');
        try {
            await api.post('/accounts/complaint/', {
                email: user?.email,
                role: user?.role,
                reason: reason,
                message: message,
                session_ref: sessionRef.trim() || null
            });
            setSubmitted(true);
        } catch (err) {
            setError('Failed to submit complaint. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
                <div className="bg-red-50 p-8 border-b border-red-100 flex flex-col items-center text-center">
                    <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
                        <ShieldAlert className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-bold text-red-700 mb-2">Account Access Restricted</h2>
                    <p className="text-red-600 max-w-md">
                        Your account has been {user?.account_status || 'suspended'}. If you believe this was a mistake, please submit an appeal below.
                    </p>
                </div>

                <div className="p-8">
                    {submitted ? (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="w-8 h-8" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Complaint Submitted</h3>
                            <p className="text-gray-500 mb-6">
                                We have received your appeal. Our admin team will review it and get back to you shortly.
                            </p>
                            <button 
                                onClick={logout}
                                className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-all"
                            >
                                Log Out
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {error && <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium">{error}</div>}
                            
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Reason for Contact</label>
                                <select 
                                    value={reason} 
                                    onChange={(e) => setReason(e.target.value)}
                                    className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none text-sm text-gray-700"
                                >
                                    <option value="">Select a reason...</option>
                                    {reasons.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">Additional Details</label>
                                <textarea 
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none text-sm text-gray-700 min-h-[150px]"
                                    placeholder="Please explain the issue in detail..."
                                ></textarea>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">
                                    Session / Diagnosis Reference ID 
                                    <span className="text-gray-400 font-normal ml-1">(optional)</span>
                                </label>
                                <input
                                    type="text"
                                    value={sessionRef}
                                    onChange={(e) => setSessionRef(e.target.value)}
                                    placeholder="e.g. CONS-V3-O7-XY2K9A or AIDIAG-O1234-BUDD-X3K9P2"
                                    className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none text-sm text-gray-700 font-mono"
                                />
                                <p className="text-xs text-gray-400 mt-1">You can find this ID in your consultation history or AI diagnosis report.</p>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button 
                                    type="button"
                                    onClick={logout}
                                    className="px-6 py-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-all"
                                >
                                    Log Out
                                </button>
                                <button 
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                                >
                                    {loading ? 'Sending...' : 'Submit Appeal'}
                                    {!loading && <Send className="w-5 h-5" />}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Complaint;
