import React, { useState } from 'react';
import { Star, X, MessageSquare, ShieldCheck } from 'lucide-react';
import { submitVetReview } from '../utils/api';

const ReviewModal = ({ isOpen, onClose, vetEmail, vetName, appointmentId, onReviewSubmitted }) => {
    const [rating, setRating] = useState(5);
    const [hover, setHover] = useState(0);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError('');

        try {
            await submitVetReview({
                vet_email: vetEmail,
                rating: rating,
                comment: comment,
                appointment_id: appointmentId
            });
            onReviewSubmitted && onReviewSubmitted();
            onClose();
        } catch (err) {
            console.error(err);
            const errMsg = err.message || "Failed to submit review.";
            if (errMsg.includes("already reviewed")) {
                setError("You have already submitted a review for this consultation.");
            } else {
                setError("Something went wrong. Please try again.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[32px] w-full max-w-lg shadow-2xl overflow-hidden relative border border-orange-100">
                
                {/* Close Button */}
                <button 
                    onClick={onClose}
                    className="absolute top-6 right-6 p-2 hover:bg-orange-50 rounded-full text-gray-400 hover:text-orange-500 transition-all z-10"
                >
                    <X size={20} />
                </button>

                <div className="p-8">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-4 text-orange-600 shadow-sm">
                            <MessageSquare size={32} />
                        </div>
                        <h2 className="text-2xl font-black text-gray-900 mb-2">Rate Your Experience</h2>
                        <p className="text-gray-500 font-medium px-4">How was your consultation with <span className="text-orange-600 font-bold">Dr. {vetName}</span>?</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Star Rating */}
                        <div className="flex flex-col items-center gap-3">
                            <div className="flex gap-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => setRating(star)}
                                        onMouseEnter={() => setHover(star)}
                                        onMouseLeave={() => setHover(0)}
                                        className="transition-transform active:scale-90"
                                    >
                                        <Star
                                            size={40}
                                            className={`transition-colors duration-200 ${
                                                (hover || rating) >= star 
                                                    ? 'fill-orange-400 text-orange-400' 
                                                    : 'text-gray-200 fill-transparent'
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>
                            <span className="text-sm font-black text-orange-600 uppercase tracking-widest">
                                {rating === 1 && "Poor"}
                                {rating === 2 && "Fair"}
                                {rating === 3 && "Good"}
                                {rating === 4 && "Very Good"}
                                {rating === 5 && "Excellent"}
                            </span>
                        </div>

                        {/* Comment */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center justify-between">
                                Your Feedback
                                <span className="text-xs text-gray-400 font-medium">{comment.length}/500</span>
                            </label>
                            <textarea
                                required
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="What did you like? Was the vet helpful?"
                                maxLength={500}
                                rows={4}
                                className="w-full px-5 py-4 rounded-2xl border-2 border-gray-100 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all resize-none text-gray-700 font-medium placeholder:text-gray-300"
                            />
                        </div>

                        {error && (
                            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 animate-in slide-in-from-top-2">
                                <X size={16} className="text-red-500 mt-0.5 shrink-0" />
                                <p className="text-xs font-bold text-red-600 leading-relaxed">{error}</p>
                            </div>
                        )}

                        {/* Submit Button */}
                        <div className="flex flex-col gap-4">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white font-black py-4 rounded-2xl shadow-xl shadow-orange-200 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                ) : (
                                    "Submit My Review"
                                )}
                            </button>
                            <div className="flex items-center justify-center gap-2 text-xs text-gray-400 font-bold uppercase tracking-wider">
                                <ShieldCheck size={14} className="text-green-500" />
                                Verified AI PetCare Transaction
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ReviewModal;
