import React from 'react';
import { XCircle, ArrowLeft } from 'lucide-react';

const PaymentFailed = ({ onGoToDashboard }) => {
    return (
        <div className="min-h-screen bg-[#FFF7ED] flex flex-col items-center pt-20 p-6">
            <div className="bg-white max-w-md w-full rounded-3xl shadow-xl overflow-hidden border border-red-100 text-center p-8">
                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <XCircle className="w-12 h-12 text-red-500" />
                </div>
                <h1 className="text-3xl font-black text-gray-900 mb-2">Payment Failed</h1>
                <p className="text-gray-500 mb-8">We couldn't process your payment. Your booking has not been confirmed.</p>

                <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm mb-8 text-left border border-red-100">
                    <p className="font-bold mb-1">What happened?</p>
                    <ul className="list-disc pl-5 opacity-90">
                        <li>You may have cancelled the transaction.</li>
                        <li>Your card might have been declined.</li>
                        <li>There could be a network issue.</li>
                    </ul>
                </div>

                <div className="flex flex-col gap-3">
                    <button 
                        onClick={() => window.history.back()}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-xl shadow-md transition-all active:scale-95"
                    >
                        Try Again
                    </button>
                    <button 
                        onClick={onGoToDashboard}
                        className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                        <ArrowLeft className="w-4 h-4" /> Go to Dashboard
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PaymentFailed;
