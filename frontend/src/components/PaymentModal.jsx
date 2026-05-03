import React, { useState } from 'react';
import { createPayment, executePayment } from '../utils/api';
import { X, CreditCard, CheckCircle, AlertCircle, Loader2, Video } from 'lucide-react';

/**
 * PaymentModal — opens ONLY when vet has accepted the consultation.
 * Props:
 *   consultationId  — ID of the ConsultationRequest
 *   amount          — PKR amount to charge
 *   vetName         — vet's display name
 *   onClose         — close callback
 *   onSuccess       — called after successful payment; receives { consultation_id }
 */
const PaymentModal = ({ consultationId, amount, vetName, onClose, onSuccess }) => {
    const [step, setStep] = useState('input'); // input | processing | success | error
    const [errorMsg, setErrorMsg] = useState('');

    const [cardNumber, setCardNumber]   = useState('');
    const [expiryMonth, setExpiryMonth] = useState('');
    const [expiryYear, setExpiryYear]   = useState('');
    const [cvv, setCvv]                 = useState('');

    const handleCardNumberChange = (e) => {
        const digits = e.target.value.replace(/\D/g, '');
        const formatted = digits.match(/.{1,4}/g)?.join(' ') || digits;
        setCardNumber(formatted.substring(0, 19));
    };

    const handlePay = async () => {
        if (!cardNumber || !expiryMonth || !expiryYear || !cvv) {
            setErrorMsg('Please fill in all card details.');
            return;
        }

        setStep('processing');
        setErrorMsg('');

        try {
            // 1. Create Safepay token (gated by consultation status == "accepted")
            const createRes = await createPayment({ consultation_id: consultationId });
            if (!createRes.tracker) throw new Error('Failed to generate payment tracker.');

            // 2. Execute payment
            const execRes = await executePayment({
                token:           createRes.tracker,
                booking_id:      createRes.booking_id,
                consultation_id: consultationId,
                card_number:     cardNumber.replace(/\s/g, ''),
                expiry_month:    expiryMonth,
                expiry_year:     expiryYear,
                cvv:             cvv,
            });

            if (execRes.status === 'held') {
                setStep('success');
            } else {
                throw new Error(execRes.error || 'Payment execution failed.');
            }
        } catch (error) {
            console.error(error);
            setErrorMsg(error.message || 'Something went wrong.');
            setStep('error');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

                {/* Header */}
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-blue-600" />
                        Secure Payment
                    </h3>
                    {step !== 'processing' && (
                        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    )}
                </div>

                {/* Body */}
                <div className="p-6">

                    {/* INPUT */}
                    {step === 'input' && (
                        <div className="space-y-4">
                            <div className="bg-blue-50 rounded-xl p-4 flex justify-between items-center">
                                <span className="text-blue-800 text-sm">Consultation with Dr. {vetName}</span>
                                <span className="font-bold text-blue-900">PKR {amount}</span>
                            </div>

                            {errorMsg && (
                                <div className="flex items-start gap-2 bg-red-50 border border-red-100 text-red-600 text-sm p-3 rounded-xl">
                                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                    {errorMsg}
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Card Number</label>
                                <input
                                    type="text"
                                    placeholder="4111 1111 1111 1111"
                                    value={cardNumber}
                                    onChange={handleCardNumberChange}
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono tracking-wider"
                                />
                            </div>

                            <div className="flex gap-3">
                                <div className="flex-1">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Month</label>
                                    <input
                                        type="text" placeholder="MM" maxLength="2"
                                        value={expiryMonth}
                                        onChange={(e) => setExpiryMonth(e.target.value.replace(/\D/g, ''))}
                                        className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center"
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
                                    <input
                                        type="text" placeholder="YY" maxLength="2"
                                        value={expiryYear}
                                        onChange={(e) => setExpiryYear(e.target.value.replace(/\D/g, ''))}
                                        className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center"
                                    />
                                </div>
                                <div className="flex-[1.2]">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">CVV</label>
                                    <input
                                        type="password" placeholder="•••" maxLength="4"
                                        value={cvv}
                                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                                        className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center"
                                    />
                                </div>
                            </div>

                            <button
                                onClick={handlePay}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-200 mt-2"
                            >
                                Pay PKR {amount}
                            </button>

                            <p className="text-center text-xs text-slate-400">Sandbox Test Environment · 256-bit SSL encrypted</p>
                        </div>
                    )}

                    {/* PROCESSING */}
                    {step === 'processing' && (
                        <div className="py-12 flex flex-col items-center text-center">
                            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                            <h3 className="text-lg font-bold text-slate-800 mb-1">Processing Payment</h3>
                            <p className="text-slate-500 text-sm">Please do not close this window…</p>
                        </div>
                    )}

                    {/* SUCCESS */}
                    {step === 'success' && (
                        <div className="py-8 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                                <CheckCircle className="w-8 h-8 text-green-600" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 mb-1">Payment Successful!</h3>
                            <p className="text-slate-500 text-sm mb-6">Your session is now ready. Click below to join the call.</p>
                            <button
                                onClick={() => onSuccess && onSuccess({ consultation_id: consultationId })}
                                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-green-200"
                            >
                                <Video className="w-5 h-5" />
                                Join Session Now
                            </button>
                        </div>
                    )}

                    {/* ERROR */}
                    {step === 'error' && (
                        <div className="py-8 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                                <AlertCircle className="w-8 h-8 text-red-600" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 mb-1">Payment Failed</h3>
                            <p className="text-slate-500 text-sm mb-6">{errorMsg}</p>
                            <div className="flex gap-3 w-full">
                                <button onClick={onClose} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl">
                                    Cancel
                                </button>
                                <button onClick={() => setStep('input')} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl">
                                    Try Again
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PaymentModal;
