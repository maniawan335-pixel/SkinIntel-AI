import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, Star, MapPin, Calendar, Search, Filter, Sparkles, User, Award, ShieldCheck, ExternalLink } from 'lucide-react';
import { translations } from '../utils/translations';
import { getVeterinarians } from '../utils/api';
import BookingModal from './BookingModal';
import { VET_SPECIALTIES } from '../utils/constants';
import VetPublicProfile from './VetPublicProfile';
import StarRating from './StarRating';

const Veterinarians = ({ onBack, language = 'en', onBookAppointment, hideMap = true, myPets = [] }) => {
    const t = translations[language];
    const [view, setView] = useState('list'); // 'list' or 'profile'
    const [selectedVet, setSelectedVet] = useState(null);
    const [isBookingOpen, setIsBookingOpen] = useState(false);
    const location = useLocation();
    const [initialBookingData, setInitialBookingData] = useState(null);

    useEffect(() => {
        if (location.state) {
            setInitialBookingData(location.state);
        }
    }, [location.state]);
    const [activeCategory, setActiveCategory] = useState('All');

    const handleBookClick = (vet) => {
        setSelectedVet(vet);
        setIsBookingOpen(true);
    };

    const handleViewProfile = (vet) => {
        setSelectedVet(vet);
        setView('profile');
    };

    const handleBookingConfirm = (bookingData) => {
        onBookAppointment(bookingData);
        setIsBookingOpen(false);
    };

    const [vets, setVets] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchVets = async () => {
            try {
                const data = await getVeterinarians();
                const formattedVets = data.map(vet => ({
                    id: vet.id,
                    email: vet.email,
                    name: vet.full_name.startsWith('Dr.') ? vet.full_name : `Dr. ${vet.full_name}`,
                    specialties: vet.specialization ? vet.specialization.split(',').map(s => s.trim()) : ["General Practice"],
                    rating: vet.rating || 5.0,
                    experience: vet.experience || "5",
                    reviewCount: vet.review_count || 0,
                    address: vet.clinic_address || "Virtual Clinic",
                    location: vet.location || "",
                    headline: vet.headline || "Dedicated to providing compassionate care for your pets.",
                    bio: vet.bio || "",
                    image: vet.profile_photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(vet.full_name)}&background=FED7AA&color=C2410C&size=150`,
                    is_available: vet.is_available,
                    is_approved: vet.is_approved,
                    fee: vet.consultation_fee || "1000",
                    clinicName: vet.clinic_name || "Pet Clinic"
                }));
                setVets(formattedVets);
            } catch (err) {
                console.error("Failed to load vets", err);
            } finally {
                setLoading(false);
            }
        };
        fetchVets();
    }, []);

    const categories = ['All', ...VET_SPECIALTIES];
    
    // Show all vets, but we can sort them so available ones appear first
    const sortedVets = [...vets].sort((a, b) => {
        if (a.is_available === b.is_available) return 0;
        return a.is_available ? -1 : 1;
    });

    const filteredVets = activeCategory === 'All' 
        ? sortedVets 
        : sortedVets.filter(vet => (vet.specialties || []).some(s => s.toLowerCase().includes(activeCategory.toLowerCase())));

    if (view === 'profile' && selectedVet) {
        return (
            <VetPublicProfile 
                email={selectedVet.email} 
                onBack={() => setView('list')} 
                onBook={(v) => {
                    setSelectedVet(v);
                    setIsBookingOpen(true);
                }}
                language={language}
            />
        );
    }

    return (
        <div className={`min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
            {/* Navigation Header */}
            <div className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-orange-50 hover:text-orange-600 rounded-lg transition-all duration-200 text-gray-700 text-sm font-bold border border-gray-100 hover:border-orange-100"
                    >
                        <ArrowLeft size={16} />
                        Back to Dashboard
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-sm">
                            <Sparkles size={16} />
                        </div>
                        <span className="font-bold text-lg text-gray-900">Skin Intel <span className="text-orange-500">Vets</span></span>
                    </div>
                </div>
            </div>

            {/* Hero Section */}
            <div className="relative bg-orange-600 h-[260px] overflow-hidden">
                <img 
                    src="https://images.unsplash.com/photo-1628009368231-7bb7cfcb0def?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80" 
                    className="w-full h-full object-cover opacity-60 mix-blend-overlay"
                    alt="Hero"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-[#FFF7ED]"></div>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                    <h2 className="text-3xl md:text-5xl font-black text-white mb-4 drop-shadow-lg">
                        Consult Verified Experts
                    </h2>
                    <p className="text-orange-50 text-lg md:text-xl max-w-2xl font-medium drop-shadow-md">
                        The highest quality healthcare for your furry companions, just a click away.
                    </p>
                </div>
            </div>

            {/* Category Navigation */}
            <div className="sticky top-16 z-20 bg-white/80 backdrop-blur-md border-b border-orange-100 pb-1 pt-4">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex overflow-x-auto pb-4 gap-4 no-scrollbar">
                        {categories.map((category) => (
                            <button
                                key={category}
                                onClick={() => setActiveCategory(category)}
                                className={`whitespace-nowrap px-6 py-2.5 rounded-full font-bold text-sm transition-all duration-300 ${
                                    activeCategory === category
                                        ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30 scale-105'
                                        : 'bg-white text-gray-600 hover:bg-orange-50 hover:text-orange-500 border border-gray-100'
                                }`}
                            >
                                {category}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-gray-900">
                            {activeCategory === 'All' ? 'Recommended Veterinarians' : `${activeCategory} Specialists`}
                        </h2>
                        <span className="text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full">
                            {filteredVets.length} found
                        </span>
                    </div>

                    {loading ? (
                        <div className="py-20 flex justify-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
                        </div>
                    ) : filteredVets.length === 0 ? (
                        <div className="bg-white rounded-3xl p-16 border border-dashed border-gray-300 text-center flex flex-col items-center gap-4">
                            <Search size={48} className="text-gray-300" />
                            <p className="text-gray-900 font-bold text-xl">No specialists match your filter</p>
                            <button onClick={() => setActiveCategory('All')} className="text-orange-500 font-bold hover:underline">View all experts</button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {filteredVets.map((vet) => (
                                <div key={vet.id} className="group bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden">
                                    <div className="p-6 flex-1">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="relative">
                                                <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-orange-100 shadow-sm bg-orange-50">
                                                    <img src={vet.image} alt={vet.name} className="w-full h-full object-cover" />
                                                </div>
                                                <div className="absolute -bottom-1 -right-1 bg-white p-1 rounded-lg shadow-sm border border-orange-50">
                                                    <ShieldCheck className="text-green-500" size={16} />
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 ${vet.is_available ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                    {vet.is_available ? 'Available' : 'Unavailable'}
                                                </div>
                                                <div className="font-bold text-gray-900 text-lg">PKR {vet.fee}</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-bold text-xl text-gray-900 group-hover:text-orange-500 transition-colors">
                                                {vet.name}
                                            </h3>
                                            {vet.is_approved && (
                                                <svg className="w-5 h-5 text-green-500" viewBox="0 0 24 24" fill="currentColor">
                                                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                                </svg>
                                            )}
                                        </div>
                                        <div className="flex items-center text-gray-500 mb-3 text-sm">
                                            <MapPin className="w-4 h-4 mr-1 text-orange-400 shrink-0" />
                                            {vet.location || vet.address}
                                        </div>
                                        
                                        <div className="flex flex-wrap gap-1.5 mb-4">
                                            {vet.specialties.slice(0, 2).map((s, idx) => (
                                                <span key={idx} className="text-[10px] font-bold bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full border border-orange-100">
                                                    {s}
                                                </span>
                                            ))}
                                            {vet.specialties.length > 2 && (
                                                <span className="text-[10px] font-bold text-gray-400">+{vet.specialties.length - 2} more</span>
                                            )}
                                        </div>

                                        <p className="text-sm text-gray-500 line-clamp-2 mb-4 italic font-medium leading-relaxed">
                                            "{vet.headline}"
                                        </p>

                                        <div className="flex items-center gap-6 pt-4 border-t border-gray-50">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Rating</span>
                                                <div className="flex items-center gap-1">
                                                    <Star className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
                                                    <span className="font-bold text-gray-900">{vet.rating.toFixed(1)}</span>
                                                    <span className="text-[10px] text-gray-400">({vet.reviewCount})</span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Experience</span>
                                                <div className="flex items-center gap-1">
                                                    <Award className="w-3.5 h-3.5 text-gray-400" />
                                                    <span className="font-bold text-gray-900">{vet.experience}+ Yrs</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-gray-50/50 border-t border-gray-50 flex gap-3">
                                        <button
                                            onClick={() => handleViewProfile(vet)}
                                            className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-3 rounded-2xl text-sm border border-gray-200 transition-all flex items-center justify-center gap-2"
                                        >
                                            View Profile
                                        </button>
                                        <button
                                            onClick={() => handleBookClick(vet)}
                                            className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-2xl text-sm shadow-md shadow-orange-100 transition-all flex items-center justify-center gap-2"
                                        >
                                            Book Now
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <BookingModal
                isOpen={isBookingOpen}
                onClose={() => setIsBookingOpen(false)}
                vetName={selectedVet?.name}
                vetEmail={selectedVet?.email}
                vetFee={selectedVet?.fee}
                initialSymptoms={initialBookingData?.symptoms}
                diagnosisId={initialBookingData?.diagnosisId}
                onConfirm={handleBookingConfirm}
                language={language}
                myPets={myPets}
            />
        </div>
    );
};

export default Veterinarians;
