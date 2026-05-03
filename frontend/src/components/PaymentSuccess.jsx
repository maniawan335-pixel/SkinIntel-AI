import React, { useEffect, useState } from 'react';
import { verifyPayment } from '../utils/api';
import { CheckCircle, Loader2, ArrowRight, Calendar } from 'lucide-react';

const PaymentSuccess = ({ onGoToDashboard }) => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [bookingData, setBookingData] = useState(null);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const tracker = urlParams.get('tracker');

        if (!tracker) {
            setError("No payment tracker found in URL.");
            setLoading(false);
            return;
        }

        const confirmPayment = async () => {
            try {
                const data = await verifyPayment(tracker);
                setBookingData(data);
                setLoading(false);
            } catch (err) {
                console.error("Verification failed", err);
                setError("Payment verification failed. If your account was charged, please contact support.");
                setLoading(false);
            }
        };

        confirmPayment();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#FFF7ED] flex flex-col items-center justify-center p-6">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin mb-4" />
                <h2 className="text-xl font-bold text-gray-800">Verifying your payment...</h2>
                <p className="text-gray-500 mt-2">Please don't close this window.</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-[#FFF7ED] flex flex-col items-center pt-20 p-6">
                <div className="bg-red-50 text-red-700 p-6 rounded-2xl border border-red-200 max-w-md w-full text-center">
                    <h2 className="text-2xl font-bold mb-2">Verification Error</h2>
                    <p>{error}</p>
                    <button 
                        onClick={onGoToDashboard}
                        className="mt-6 bg-red-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 transition"
                    >
                        Go to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FFF7ED] flex flex-col items-center pt-12 p-6">
            <div className="bg-white max-w-md w-full rounded-3xl shadow-xl overflow-hidden border border-gray-100 text-center p-8">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h1 className="text-3xl font-black text-gray-900 mb-2">Booking Confirmed!</h1>
                <p className="text-gray-500 mb-8">Your payment has been successfully securely held and your consultation is booked.</p>

                <div className="bg-gray-50 rounded-2xl p-5 mb-8 text-left border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-orange-500" />
                        Booking Details
                    </h3>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Booking ID:</span>
                            <span className="font-bold text-gray-900">#{bookingData?.booking_id}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Amount Paid:</span>
                            <span className="font-bold text-green-600">PKR {bookingData?.total_amount}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Status:</span>
                            <span className="font-bold text-blue-600 uppercase text-xs bg-blue-50 px-2 py-1 rounded">Funds Held</span>
                        </div>
                    </div>
                </div>

                <button 
                    onClick={onGoToDashboard}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                    Return to Dashboard <ArrowRight className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
};

export default PaymentSuccess;
