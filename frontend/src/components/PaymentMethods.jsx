import React from 'react';
import PayNowButton from './PayNowButton';
import { ArrowLeft, Clock, Info } from 'lucide-react';

const PaymentMethods = ({ appointmentData, onBack }) => {
    
    // Fallback amount if not provided
    const priceStr = appointmentData?.price || '1000';
    const amount = priceStr.replace('$', '').replace('PKR', '').trim();

    return (
        <div className="min-h-screen bg-[#FFF7ED] p-6 flex flex-col items-center pt-12">
            <div className="max-w-md w-full">
                <button 
                    onClick={onBack} 
                    className="flex items-center text-orange-600 font-bold mb-6 hover:underline"
                >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to Booking
                </button>

                <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
                    <div className="bg-orange-500 p-6 text-white text-center">
                        <h2 className="text-2xl font-bold mb-2">Complete Your Booking</h2>
                        <p className="opacity-90 text-sm">You're almost there! Review details and pay to confirm.</p>
                    </div>

                    <div className="p-6">
                        <div className="mb-6 bg-gray-50 rounded-2xl p-4 border border-gray-100">
                            <h3 className="font-bold text-gray-800 mb-4 border-b border-gray-200 pb-2">Appointment Summary</h3>
                            
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Pet</span>
                                    <span className="font-bold text-gray-800">{appointmentData.petName || 'Your Pet'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Veterinarian</span>
                                    <span className="font-bold text-gray-800">{appointmentData.vetName || 'Doctor'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Date & Time</span>
                                    <span className="font-bold text-gray-800 flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-orange-500"/>
                                        {appointmentData.date} {appointmentData.time && `at ${appointmentData.time}`}
                                    </span>
                                </div>
                                <div className="pt-3 mt-3 border-t border-gray-200 flex justify-between items-center">
                                    <span className="text-gray-600 font-bold">Total Amount</span>
                                    <span className="text-xl font-black text-gray-900">PKR {amount}</span>
                                </div>
                            </div>
                        </div>

                        <div className="mb-6">
                            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                                Payment Method
                            </h3>
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
                                <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-bold text-blue-900">Secure Payment via Safepay</p>
                                    <p className="text-xs text-blue-700 mt-1">Your payment will be held securely until the consultation is completed.</p>
                                </div>
                            </div>
                        </div>

                        <PayNowButton appointmentData={appointmentData} onCancel={onBack} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentMethods;
