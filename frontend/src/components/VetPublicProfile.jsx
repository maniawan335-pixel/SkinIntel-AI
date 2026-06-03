import React, { useState, useEffect } from 'react';
import { 
    ArrowLeft, Calendar, MapPin, Award, Clock, Star, 
    MessageCircle, ShieldCheck, CheckCircle, Info, User
} from 'lucide-react';
import { getVetPublicProfile, getVetReviewsPublic } from '../utils/api';
import StarRating from './StarRating';
import ReviewCard from './ReviewCard';

const VetPublicProfile = ({ email, onBack, onBook, language = 'en' }) => {
    const [vet, setVet] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('about'); // about, reviews

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [vetData, reviewsData] = await Promise.all([
                    getVetPublicProfile(email),
                    getVetReviewsPublic(email)
                ]);
                setVet(vetData);
                setReviews(reviewsData);
            } catch (err) {
                console.error("Error fetching vet profile:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [email]);

    if (loading) {
        return (
            <div className="min-h-screen bg-orange-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
            </div>
        );
    }

    if (!vet) {
        return (
            <div className="min-h-screen bg-orange-50 flex flex-col items-center justify-center p-4">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Veterinarian Not Found</h2>
                <button onClick={onBack} className="bg-orange-500 text-white px-6 py-2 rounded-xl font-bold">Go Back</button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FFF7ED] pb-12">
            {/* Header / Navigation */}
            <div className="bg-white px-8 py-4 flex items-center justify-between shadow-sm sticky top-0 z-10 border-b border-orange-100">
                <button onClick={onBack} className="flex items-center gap-2 text-gray-600 hover:text-orange-500 font-bold transition-colors">
                    <ArrowLeft size={20} />
                    Back to List
                </button>
                <div className="flex items-center gap-2">
                    <ShieldCheck className="text-green-500" size={20} />
                    <span className="text-sm font-bold text-gray-700">Verified Professional</span>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Sidebar - Profile Summary */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-white rounded-3xl p-8 shadow-sm border border-orange-100 text-center relative overflow-hidden">
                        {/* Availability Badge */}
                        <div className={`absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${vet.is_available ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                            <div className={`w-2 h-2 rounded-full ${vet.is_available ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                            {vet.is_available ? 'Available' : 'Unavailable'}
                        </div>

                        {/* Profile Photo */}
                        <div className="w-32 h-32 mx-auto rounded-3xl overflow-hidden border-4 border-orange-50 mb-6 bg-orange-50 flex items-center justify-center">
                            {vet.profile_photo ? (
                                <img src={vet.profile_photo} alt={vet.full_name} className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-4xl font-bold text-orange-200">
                                    {vet.full_name.charAt(0).toUpperCase()}
                                </span>
                            )}
                        </div>

                        <div className="flex items-center justify-center gap-2 mb-1">
                            <h1 className="text-2xl font-bold text-gray-900">Dr. {vet.full_name}</h1>
                            {vet.is_approved && (
                                <svg className="w-6 h-6 text-green-500" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                </svg>
                            )}
                        </div>
                        <p className="text-orange-600 font-bold text-sm mb-4 uppercase tracking-wider">{vet.specialization}</p>
                        
                        <div className="flex justify-center mb-6">
                            {reviews.length > 0 ? (
                                <StarRating rating={vet.average_rating} size={18} />
                            ) : (
                                <span className="bg-orange-50 text-orange-600 px-4 py-1.5 rounded-full text-sm font-bold border border-orange-100">
                                    🌟 Newbie Vet
                                </span>
                            )}
                        </div>

                        <p className="text-gray-600 text-sm italic mb-8 px-4 leading-relaxed font-medium">
                            "{vet.headline || "Providing expert care for your beloved pets."}"
                        </p>

                        <div className="space-y-4 pt-6 border-t border-gray-100">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-500">Consultation Fee</span>
                                <span className="font-bold text-gray-900 text-lg">PKR {vet.consultation_fee}</span>
                            </div>
                            <button 
                                onClick={() => onBook(vet)}
                                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-orange-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
                            >
                                Book Consultation
                            </button>
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-orange-100 grid grid-cols-2 gap-4">
                        <div className="text-center p-4 rounded-2xl bg-orange-50/50">
                            <Award className="mx-auto text-orange-500 mb-2" size={24} />
                            <div className="text-lg font-bold text-gray-900">{vet.experience}</div>
                            <div className="text-xs text-gray-500">Experience</div>
                        </div>
                        <div className="text-center p-4 rounded-2xl bg-orange-50/50">
                            <MessageCircle className="mx-auto text-orange-500 mb-2" size={24} />
                            <div className="text-lg font-bold text-gray-900">{reviews.length}</div>
                            <div className="text-xs text-gray-500">Reviews</div>
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="lg:col-span-8">
                    <div className="bg-white rounded-3xl shadow-sm border border-orange-100 min-h-[600px] overflow-hidden">
                        {/* Tabs */}
                        <div className="flex border-b border-gray-100">
                            <button 
                                onClick={() => setActiveTab('about')}
                                className={`flex-1 py-5 text-sm font-bold transition-all ${activeTab === 'about' ? 'text-orange-500 border-b-2 border-orange-500 bg-orange-50/20' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                About Dr. {vet.full_name.split(' ')[0]}
                            </button>
                            <button 
                                onClick={() => setActiveTab('reviews')}
                                className={`flex-1 py-5 text-sm font-bold transition-all ${activeTab === 'reviews' ? 'text-orange-500 border-b-2 border-orange-500 bg-orange-50/20' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Reviews ({reviews.length})
                            </button>
                        </div>

                        <div className="p-8">
                            {activeTab === 'about' && (
                                <div className="space-y-8 animate-in fade-in duration-300">
                                    <section>
                                        <div className="flex items-center gap-2 mb-4">
                                            <div className="p-2 bg-orange-100 rounded-lg">
                                                <Info className="text-orange-600" size={18} />
                                            </div>
                                            <h3 className="text-xl font-bold text-gray-900">Professional Bio</h3>
                                        </div>
                                        <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                                            {vet.bio || "No biography provided yet."}
                                        </p>
                                    </section>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <section>
                                            <div className="flex items-center gap-2 mb-4">
                                                <div className="p-2 bg-orange-100 rounded-lg">
                                                    <Clock className="text-orange-600" size={18} />
                                                </div>
                                                <h3 className="text-lg font-bold text-gray-900">Clinic Information</h3>
                                            </div>
                                            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                                                <h4 className="font-bold text-gray-800 mb-1">{vet.clinic_name || "Private Practice"}</h4>
                                                <p className="text-sm text-gray-600 flex items-start gap-2 mb-2">
                                                    <MapPin size={16} className="mt-0.5 text-gray-400 shrink-0" />
                                                    {vet.clinic_address || "Address not provided."}
                                                </p>
                                                {vet.location && (
                                                    <p className="text-sm text-gray-600 flex items-start gap-2">
                                                        <MapPin size={16} className="mt-0.5 text-gray-400 shrink-0" />
                                                        <span className="font-bold">{vet.location}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </section>

                                        <section>
                                            <div className="flex items-center gap-2 mb-4">
                                                <div className="p-2 bg-orange-100 rounded-lg">
                                                    <CheckCircle className="text-orange-600" size={18} />
                                                </div>
                                                <h3 className="text-lg font-bold text-gray-900">Expertise</h3>
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                <span className="px-4 py-2 bg-orange-50 text-orange-600 rounded-full text-xs font-bold border border-orange-100">
                                                    {vet.specialization}
                                                </span>
                                                <span className="px-4 py-2 bg-orange-50 text-orange-600 rounded-full text-xs font-bold border border-orange-100">
                                                    Telehealth
                                                </span>
                                                <span className="px-4 py-2 bg-orange-50 text-orange-600 rounded-full text-xs font-bold border border-orange-100">
                                                    Emergency Care
                                                </span>
                                            </div>
                                        </section>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'reviews' && (
                                <div className="space-y-6 animate-in fade-in duration-300">
                                    <div className="flex items-center justify-between mb-8">
                                        <div>
                                            <h3 className="text-2xl font-bold text-gray-900">Patient Testimonials</h3>
                                            <p className="text-gray-500 text-sm">Real reviews from completed consultations</p>
                                        </div>
                                        {reviews.length > 0 && (
                                            <div className="text-right">
                                                <div className="text-3xl font-bold text-gray-900">{vet.average_rating.toFixed(1)}</div>
                                                <StarRating rating={vet.average_rating} size={14} className="justify-end" />
                                            </div>
                                        )}
                                    </div>

                                    {reviews.length === 0 ? (
                                        <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                                            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                                                <Star size={32} className="text-orange-300" />
                                            </div>
                                            <h4 className="text-xl font-bold text-gray-900 mb-2">Newbie Vet Alert!</h4>
                                            <p className="text-gray-500 max-w-xs mx-auto">
                                                Dr. {vet.full_name} hasn't received any reviews yet. Be the first pet owner to share your experience!
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {reviews.map(review => (
                                                <ReviewCard key={review.id} review={review} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VetPublicProfile;
