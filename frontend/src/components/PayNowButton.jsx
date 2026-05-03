import React, { useState } from 'react';
import { createPayment } from '../utils/api';
import { Loader2, CreditCard } from 'lucide-react';

const PayNowButton = ({ appointmentData, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handlePayment = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await createPayment(appointmentData);
            if (response.checkout_url) {
                // Redirect to Safepay Checkout
                window.location.href = response.checkout_url;
            } else {
                setError("Failed to generate checkout URL.");
                setLoading(false);
            }
        } catch (err) {
            console.error("Payment creation failed", err);
            setError("Something went wrong while initiating the payment.");
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            {error && (
                <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm border border-red-200">
                    {error}
                </div>
            )}
            
            <div className="flex items-center gap-3">
                <button 
                    onClick={onCancel}
                    disabled={loading}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 px-6 rounded-xl transition-all disabled:opacity-50"
                >
                    Cancel
                </button>
                <button 
                    onClick={handlePayment}
                    disabled={loading}
                    className="flex-[2] bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <CreditCard className="w-5 h-5" />
                            Pay with Safepay
                        </>
                    )}
                </button>
            </div>
            <div className="text-center mt-2">
                <p className="text-xs text-gray-400">Secured by Safepay Sandbox</p>
            </div>
        </div>
    );
};

export default PayNowButton;
