import React, { useState, useEffect, useRef } from 'react';
import {
    ArrowLeft,
    Mic,
    MicOff,
    Video as VideoIcon,
    VideoOff,
    Share2,
    Download,
    PhoneOff,
    Camera,
    Image as ImageIcon,
    ChevronDown,
    Loader2,
    Send,
    Smile,
    Paperclip,
    Info,
    MessageSquare,
    Stethoscope,
    FileText as FileTextIcon,
    Star,
    X
} from 'lucide-react';
import { translations } from '../utils/translations';

const Consultation = ({ onBack, language = 'en', setLanguage, pet }) => {
    const t = translations[language];

    // State for call logic
    const [callStatus, setCallStatus] = useState('connecting'); // connecting, connected, ended
    const [durationSeconds, setDurationSeconds] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [activeTab, setActiveTab] = useState('info'); // Changed default to 'info'
    const timerRef = useRef(null);
    const photoInputRef = useRef(null);

    // Photo & Image Gallery State
    const [capturedPhotos, setCapturedPhotos] = useState([]);
    const [showImageGallery, setShowImageGallery] = useState(false);
    const [selectedGalleryImage, setSelectedGalleryImage] = useState(null);

    // Default condition images (mock)
    const conditionImages = [
        { id: 'img1', src: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80', label: 'Condition Photo 1', type: 'existing' },
        { id: 'img2', src: 'https://images.unsplash.com/photo-1548767797-d8c844163c4c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80', label: 'Condition Photo 2', type: 'existing' },
    ];

    const handleTakePhoto = () => {
        if (photoInputRef.current) {
            photoInputRef.current.click();
        }
    };

    const handlePhotoCapture = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const newPhoto = {
                    id: `captured_${Date.now()}`,
                    src: event.target.result,
                    label: `Captured ${new Date().toLocaleTimeString()}`,
                    type: 'captured'
                };
                setCapturedPhotos(prev => [newPhoto, ...prev]);
            };
            reader.readAsDataURL(file);
        }
        // Reset input so same file can be re-selected
        e.target.value = '';
    };

    const allGalleryImages = [...capturedPhotos, ...conditionImages];

    // Rating State
    const [showRatingModal, setShowRatingModal] = useState(false);
    const [rating, setRating] = useState(0);
    const [feedback, setFeedback] = useState('');
    const [hoverRating, setHoverRating] = useState(0);

    // Prescription State
    const [prescription, setPrescription] = useState(null);
    const [isWritingPrescription, setIsWritingPrescription] = useState(false);
    const [newPrescription, setNewPrescription] = useState({
        diagnosis: '',
        medications: [{ name: '', dosage: '', duration: '' }],
        notes: ''
    });

    // Chat State
    const [messages, setMessages] = useState([
        { id: 1, text: "Hello! Dr. Chen here. How can I help you today?", sender: 'doc', time: '10:00' },
    ]);
    const [newMessage, setNewMessage] = useState('');
    const chatEndRef = useRef(null);

    // Simulation: Connect after 3 seconds
    useEffect(() => {
        const connectTimer = setTimeout(() => {
            setCallStatus('connected');
        }, 3000);

        return () => clearTimeout(connectTimer);
    }, []);

    // Timer logic
    useEffect(() => {
        if (callStatus === 'connected') {
            timerRef.current = setInterval(() => {
                setDurationSeconds(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(timerRef.current);
        }

        return () => clearInterval(timerRef.current);
    }, [callStatus]);

    // Format time mm:ss
    const formatTime = (totalSeconds) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleEndCall = () => {
        setCallStatus('ended');
        // Instead of immediately going back, show rating modal
        setTimeout(() => {
            setShowRatingModal(true);
        }, 1000);
    };

    const submitRating = () => {
        // Here you would save the rating to backend
        console.log("Rated user:", rating, feedback);
        setShowRatingModal(false);
        onBack();
    };

    const handleSkipRating = () => {
        setShowRatingModal(false);
        onBack();
    };

    // Prescription Handlers
    const handleAddMedication = () => {
        setNewPrescription({
            ...newPrescription,
            medications: [...newPrescription.medications, { name: '', dosage: '', duration: '' }]
        });
    };

    const handleMedicationChange = (index, field, value) => {
        const updatedMedications = [...newPrescription.medications];
        updatedMedications[index][field] = value;
        setNewPrescription({ ...newPrescription, medications: updatedMedications });
    };

    const handleRemoveMedication = (index) => {
        const updatedMedications = newPrescription.medications.filter((_, i) => i !== index);
        setNewPrescription({ ...newPrescription, medications: updatedMedications });
    };

    const handleSubmitPrescription = (e) => {
        e.preventDefault();
        setPrescription({
            ...newPrescription,
            date: new Date().toISOString().split('T')[0],
            vetName: "Dr. Smith" // Mock vet name
        });
        setIsWritingPrescription(false);
        alert("Prescription issued and sent to patient record.");
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;
        // ... rest of handleSendMessage logic ...

        setMessages([...messages, {
            id: messages.length + 1,
            text: newMessage,
            sender: 'user',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
        setNewMessage('');

        // Simulate reply
        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: prev.length + 1,
                text: "I see. Could you please show me the affected area closely?",
                sender: 'doc',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }]);
        }, 1500);
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Use translations from t.consultation
    const text = t.consultation;

    const styles = {
        container: `min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`,
        header: "bg-white px-8 py-4 flex justify-between items-center shadow-sm",
        tab: "flex-1 py-3 text-center font-bold text-gray-700 cursor-pointer hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 text-sm",
        activeTab: "bg-orange-100 text-orange-600 border-b-2 border-orange-500",
        controlBtn: "w-12 h-12 rounded-lg flex items-center justify-center text-white transition-colors shadow-md transition-all active:scale-95"
    };

    if (callStatus === 'ended') {
        return (
            <div className="min-h-screen bg-gray-900 flex items-center justify-center flex-col gap-4 text-white animate-in fade-in duration-300 relative">
                <PhoneOff size={64} className="text-red-500 mb-4" />
                <h2 className="text-3xl font-bold">{text.callEnded}</h2>
                <p className="text-gray-400">{text.duration}: {formatTime(durationSeconds)}</p>

                {!showRatingModal && (
                    <p className="text-sm text-gray-500">{text.returningToDashboard}</p>
                )}

                {/* Rating Modal Overlay */}
                {showRatingModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                        <div className="bg-white text-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in slide-in-from-bottom-10 fade-in duration-300">
                            <div className="text-center mb-6">
                                <h3 className="text-2xl font-bold mb-2">Rate Pet Owner</h3>
                                <p className="text-gray-500 text-sm">How was your consultation with {pet?.ownerName || "the pet owner"}?</p>
                            </div>

                            <div className="flex justify-center gap-2 mb-6">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        onMouseEnter={() => setHoverRating(star)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        onClick={() => setRating(star)}
                                        className="transition-transform hover:scale-110 focus:outline-none"
                                    >
                                        <Star
                                            size={32}
                                            className={`${(hoverRating || rating) >= star ? 'text-orange-500 fill-orange-500' : 'text-gray-300'}`}
                                        />
                                    </button>
                                ))}
                            </div>

                            <div className="mb-6">
                                <textarea
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-none"
                                    rows="3"
                                    placeholder="Any feedback? (Optional)"
                                    value={feedback}
                                    onChange={(e) => setFeedback(e.target.value)}
                                ></textarea>
                            </div>

                            <div className="space-y-3">
                                <button
                                    onClick={submitRating}
                                    disabled={rating === 0}
                                    className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition-colors"
                                >
                                    Submit Feedback
                                </button>
                                <button
                                    onClick={handleSkipRating}
                                    className="w-full bg-transparent hover:bg-gray-100 text-gray-500 font-bold py-3 rounded-xl transition-colors"
                                >
                                    Skip
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* Top Navigation Bar */}
            <div className={styles.header}>
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white">
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-orange-500">Skin Intel</h1>
                        <p className="text-xs text-gray-400">{t.common?.petCarePlatform || "PetCare AI Platform"}</p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative group">
                        <div className="bg-orange-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold cursor-pointer">
                            {t.languageName} <ChevronDown size={16} />
                        </div>
                        <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                            <button onClick={() => setLanguage('en')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium rounded-t-lg">English</button>
                            <button onClick={() => setLanguage('es')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium">Español</button>
                            <button onClick={() => setLanguage('fr')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium">Français</button>
                            <button onClick={() => setLanguage('de')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium">Deutsch</button>
                            <button onClick={() => setLanguage('ur')} className="w-full text-left px-4 py-2 hover:bg-gray-100 text-gray-700 font-medium rounded-b-lg">اردو</button>
                        </div>
                    </div>
                    <img
                        src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80"
                        alt="Profile"
                        className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
                    />
                </div>
            </div>

            {/* Sub Header */}
            <div className="max-w-7xl mx-auto px-4 py-6">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-8">
                        <button onClick={onBack} className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-colors">
                            <ArrowLeft size={16} />
                            {text.backToDashboard}
                        </button>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">{text.title}</h2>
                            <p className="text-gray-500">
                                {callStatus === 'connecting' ? text.connecting : `${text.duration}: ${formatTime(durationSeconds)}`}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        {callStatus === 'connected' && (
                            <span className="bg-green-500 text-white px-3 py-1 rounded text-sm font-bold shadow-sm animate-pulse">
                                {text.live}
                            </span>
                        )}
                        <button onClick={handleEndCall} className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm transition-colors">
                            <PhoneOff size={16} />
                            {text.endCall}
                        </button>
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[700px]">
                    {/* Left Column: Video Feed (Always Visible) */}
                    <div className="flex flex-col h-full space-y-4">
                        {/* Video Area */}
                        <div className="flex-1 relative rounded-3xl overflow-hidden shadow-2xl bg-gray-900 flex items-center justify-center border border-gray-800">
                            {callStatus === 'connecting' ? (
                                <div className="text-white flex flex-col items-center gap-2">
                                    <Loader2 size={48} className="animate-spin text-orange-500" />
                                    <span className="text-lg font-medium">{text.connectingTo}</span>
                                </div>
                            ) : (
                                <>
                                    <img src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Dr. Michael Chen" className="w-full h-full object-cover" />
                                    <div className="absolute top-4 left-4 bg-black/40 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-2 border border-white/10">
                                        Dr. Michael Chen
                                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                                    </div>
                                </>
                            )}

                            {/* Picture-in-Picture: Patient */}
                            <div className="absolute bottom-4 right-4 w-32 h-32 sm:w-40 sm:h-40 rounded-2xl overflow-hidden border-2 border-white shadow-xl bg-black transition-all hover:scale-105">
                                {isVideoOff ? (
                                    <div className="w-full h-full flex items-center justify-center bg-gray-800 text-white">
                                        <VideoOff size={24} />
                                    </div>
                                ) : (
                                    <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80" className="w-full h-full object-cover" />
                                )}
                                {isMuted && (
                                    <div className="absolute top-2 right-2 bg-red-500 p-1.5 rounded-full shadow-sm">
                                        <MicOff size={12} className="text-white" />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Controls */}
                        <div className="bg-white rounded-2xl p-4 flex justify-center gap-6 shadow-sm border border-gray-100">
                            <button
                                onClick={() => setIsMuted(!isMuted)}
                                className={`${styles.controlBtn} ${isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-orange-500 hover:bg-orange-600'}`}
                            >
                                {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
                            </button>
                            <button
                                onClick={() => setIsVideoOff(!isVideoOff)}
                                className={`${styles.controlBtn} ${isVideoOff ? 'bg-red-500 hover:bg-red-600' : 'bg-orange-500 hover:bg-orange-600'}`}
                            >
                                {isVideoOff ? <VideoOff size={24} /> : <VideoIcon size={24} />}
                            </button>
                            <div className="w-px bg-gray-200 mx-2"></div>
                            <button className={`${styles.controlBtn} bg-gray-100 hover:bg-gray-200 text-gray-700`}>
                                <Share2 size={24} />
                            </button>
                            <button className={`${styles.controlBtn} bg-gray-100 hover:bg-gray-200 text-gray-700`}>
                                <Download size={24} />
                            </button>
                        </div>
                    </div>

                    {/* Right Column: Tabbed Interface (Info, Chat, Medical) */}
                    <div className="flex flex-col bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden h-full">
                        {/* Tabs */}
                        <div className="flex border-b border-gray-100">
                            <button onClick={() => setActiveTab('info')} className={`${styles.tab} ${activeTab === 'info' ? styles.activeTab : ''}`}>
                                <Info size={18} />
                                <span className="hidden sm:inline">Info</span>
                            </button>
                            <button onClick={() => setActiveTab('chat')} className={`${styles.tab} ${activeTab === 'chat' ? styles.activeTab : ''}`}>
                                <MessageSquare size={18} />
                                <span className="hidden sm:inline">{text.tabs.chat}</span>
                            </button>
                            <button onClick={() => setActiveTab('diagnosis')} className={`${styles.tab} ${['diagnosis', 'report'].includes(activeTab) ? styles.activeTab : ''}`}>
                                <Stethoscope size={18} />
                                <span className="hidden sm:inline">{text.tabs.diagnosis}</span>
                            </button>
                            <button onClick={() => setActiveTab('prescription')} className={`${styles.tab} ${activeTab === 'prescription' ? styles.activeTab : ''}`}>
                                <FileTextIcon size={18} />
                                <span className="hidden sm:inline">{text.tabs.prescription}</span>
                            </button>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto p-0">
                            {/* Pet Info Tab */}
                            {activeTab === 'info' && (
                                <div className="p-6">
                                    <div className="flex flex-col items-center mb-8">
                                        <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg mb-3">
                                            <img src={pet?.image || "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80"} alt={pet?.name || "Pet"} className="w-full h-full object-cover" />
                                        </div>
                                        <h4 className="text-xl font-bold text-gray-900">{pet?.name || "Unknown"}</h4>
                                        <p className="text-gray-500">{pet?.breed || "Unknown Breed"}</p>
                                    </div>

                                    {/* Stats Row */}
                                    <div className="flex justify-between mb-8 text-gray-800 font-medium px-4">
                                        <div className="space-y-1 text-center">
                                            <p className="text-xs uppercase tracking-wider text-gray-400">{text.age}</p>
                                            <p className="text-xl font-bold">{pet?.age || "N/A"}</p>
                                        </div>
                                        <div className="w-px bg-gray-100"></div>
                                        <div className="space-y-1 text-center">
                                            <p className="text-xs uppercase tracking-wider text-gray-400">{text.weight}</p>
                                            <p className="text-xl font-bold">{pet?.weight || "N/A"}</p>
                                        </div>
                                        <div className="w-px bg-gray-100"></div>
                                        <div className="space-y-1 text-center">
                                            <p className="text-xs uppercase tracking-wider text-gray-400">Sex</p>
                                            <p className="text-xl font-bold">M</p>
                                        </div>
                                    </div>

                                    {/* Medical Details */}
                                    <div className="space-y-6">
                                        <div className="bg-orange-50 p-4 rounded-xl">
                                            <h5 className="font-bold text-orange-900 mb-2 flex items-center gap-2">
                                                <Info size={16} />
                                                {text.symptoms}
                                            </h5>
                                            <p className="text-orange-800 text-sm leading-relaxed">
                                                Red, irritated skin patches on paws and belly. Excessive scratching and licking.
                                            </p>
                                        </div>

                                        <div>
                                            <h5 className="font-bold text-gray-900 mb-2">{text.history}</h5>
                                            <p className="text-gray-600 text-sm bg-gray-50 p-3 rounded-lg">Previous skin allergies, treated with antihistamines last year.</p>
                                        </div>

                                        <div>
                                            <h5 className="font-bold text-gray-900 mb-2">{text.allergies}</h5>
                                            <div className="flex flex-wrap gap-2">
                                                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-md font-bold">Grass pollen</span>
                                                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-md font-bold">Food proteins</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Captured Photos Preview */}
                                    {capturedPhotos.length > 0 && (
                                        <div className="mt-6">
                                            <h5 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                                                <Camera size={16} />
                                                Captured During Session ({capturedPhotos.length})
                                            </h5>
                                            <div className="flex gap-2 overflow-x-auto pb-2">
                                                {capturedPhotos.map((photo) => (
                                                    <div
                                                        key={photo.id}
                                                        onClick={() => { setSelectedGalleryImage(photo); setShowImageGallery(true); }}
                                                        className="w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden border-2 border-orange-200 cursor-pointer hover:border-orange-500 transition-all hover:scale-105 shadow-sm"
                                                    >
                                                        <img src={photo.src} alt={photo.label} className="w-full h-full object-cover" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div className="mt-8 grid grid-cols-2 gap-3">
                                        {/* Hidden file input for camera */}
                                        <input
                                            type="file"
                                            ref={photoInputRef}
                                            accept="image/*"
                                            capture="environment"
                                            onChange={handlePhotoCapture}
                                            className="hidden"
                                        />
                                        <button
                                            onClick={handleTakePhoto}
                                            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-orange-500/20 text-sm active:scale-95"
                                        >
                                            <Camera size={18} />
                                            {text.takePhoto}
                                        </button>
                                        <button
                                            onClick={() => setShowImageGallery(true)}
                                            className="bg-white border-2 border-gray-200 text-gray-800 font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors text-sm active:scale-95 relative"
                                        >
                                            <ImageIcon size={18} />
                                            {text.viewImages}
                                            {allGalleryImages.length > 0 && (
                                                <span className="absolute -top-2 -right-2 w-5 h-5 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                                    {allGalleryImages.length}
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Chat Tab */}
                            {activeTab === 'chat' && (
                                <div className="flex flex-col h-full">
                                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                                        {messages.map((msg) => (
                                            <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${msg.sender === 'user' ? 'bg-orange-500 text-white rounded-tr-none' : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'}`}>
                                                    <p className="text-sm">{msg.text}</p>
                                                    <p className={`text-[10px] mt-1 ${msg.sender === 'user' ? 'text-orange-200' : 'text-gray-400'}`}>{msg.time}</p>
                                                </div>
                                            </div>
                                        ))}
                                        <div ref={chatEndRef} />
                                    </div>

                                    {/* Input Area */}
                                    <div className="p-4 bg-white border-t border-gray-100">
                                        <form onSubmit={handleSendMessage} className="flex gap-2">
                                            <button type="button" className="p-3 text-gray-400 hover:bg-gray-100 rounded-xl transition-colors">
                                                <Paperclip size={20} />
                                            </button>
                                            <input
                                                type="text"
                                                value={newMessage}
                                                onChange={(e) => setNewMessage(e.target.value)}
                                                placeholder={text.typeMessage}
                                                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                                            />
                                            <button type="submit" className="bg-orange-500 text-white p-3 rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/20">
                                                <Send size={20} />
                                            </button>
                                        </form>
                                    </div>
                                </div>
                            )}

                            {/* Diagnosis/Report Tab */}
                            {(activeTab === 'diagnosis' || activeTab === 'report') && (
                                <div className="p-6">
                                    <div className="bg-gray-200 p-1 rounded-lg flex mb-6">
                                        <button onClick={() => setActiveTab('diagnosis')} className={`flex-1 py-1.5 text-center font-bold text-xs rounded-md transition-all ${activeTab === 'diagnosis' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>{text.preview}</button>
                                        <button onClick={() => setActiveTab('report')} className={`flex-1 py-1.5 text-center font-bold text-xs rounded-md transition-all ${activeTab === 'report' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>{text.fullReport}</button>
                                    </div>

                                    {activeTab === 'report' ? (
                                        <div className="prose max-w-none text-sm">
                                            <h3 className="font-bold text-gray-900 mb-2">Detailed Analysis</h3>
                                            <p className="text-gray-600 mb-4">
                                                Our AI system has analyzed the uploaded image and detected signs consistent with <span className="font-bold text-gray-900">Fungal Infection</span> with a confidence level of 92%.
                                            </p>
                                            <h4 className="font-bold text-gray-900 mb-1">Clinical Findings</h4>
                                            <ul className="list-disc pl-4 space-y-1 text-gray-600 mb-4">
                                                <li>Inflammation and redness</li>
                                                <li>Texture changes (dermatitis)</li>
                                                <li>Localized spread</li>
                                            </ul>
                                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-orange-800 text-xs">
                                                <span className="font-bold">{text.important}</span> {text.aiDisclaimer}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-6">
                                            <div className="text-center">
                                                <div className="inline-flex items-center justify-center w-32 h-32 rounded-full border-8 border-orange-100 bg-white mb-4 relative">
                                                    <span className="text-3xl font-bold text-orange-500">92%</span>
                                                    <span className="absolute bottom-6 text-xs text-gray-400 font-bold">Confidence</span>
                                                </div>
                                                <h3 className="text-2xl font-bold text-gray-900">Fungal Infection</h3>
                                                <span className="inline-block mt-2 bg-red-100 text-red-600 px-3 py-1 rounded-full text-xs font-bold uppercase">{text.high} Severity</span>
                                            </div>

                                            <div className="bg-cyan-50 p-4 rounded-xl text-cyan-900 text-sm">
                                                <h4 className="font-bold mb-2 flex items-center gap-2"><Stethoscope size={16} /> Recommendation</h4>
                                                <p>Apply topical antibiotic cream twice daily for 7-10 days. Keep area clean and dry.</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Prescription Tab */}
                            {activeTab === 'prescription' && (
                                <div className="p-6 h-full overflow-y-auto">
                                    {prescription ? (
                                        <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                                            <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                                                        <CheckCircle size={20} />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-gray-900">Prescription Issued</h3>
                                                        <p className="text-sm text-gray-500">{prescription.date}</p>
                                                    </div>
                                                </div>
                                                <button className="text-sm text-orange-500 font-bold hover:underline">Download PDF</button>
                                            </div>

                                            <div className="space-y-4">
                                                <div>
                                                    <p className="text-sm font-bold text-gray-700">Diagnosis</p>
                                                    <p className="text-gray-900">{prescription.diagnosis}</p>
                                                </div>

                                                <div>
                                                    <p className="text-sm font-bold text-gray-700 mb-2">Medications</p>
                                                    <div className="space-y-2">
                                                        {prescription.medications.map((med, idx) => (
                                                            <div key={idx} className="bg-white p-3 rounded-lg border border-gray-200 text-sm">
                                                                <p className="font-bold">{med.name}</p>
                                                                <p className="text-gray-600">{med.dosage} • {med.duration}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                {prescription.notes && (
                                                    <div>
                                                        <p className="text-sm font-bold text-gray-700">Notes</p>
                                                        <p className="text-gray-900 text-sm">{prescription.notes}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ) : isWritingPrescription ? (
                                        <form onSubmit={handleSubmitPrescription} className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1">Diagnosis</label>
                                                <textarea
                                                    required
                                                    value={newPrescription.diagnosis}
                                                    onChange={(e) => setNewPrescription({ ...newPrescription, diagnosis: e.target.value })}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500"
                                                    rows="2"
                                                    placeholder="Enter diagnosis..."
                                                ></textarea>
                                            </div>

                                            <div>
                                                <div className="flex items-center justify-between mb-2">
                                                    <label className="block text-sm font-bold text-gray-700">Medications</label>
                                                    <button type="button" onClick={handleAddMedication} className="text-xs font-bold text-orange-500 hover:text-orange-600">+ Add</button>
                                                </div>
                                                <div className="space-y-3">
                                                    {newPrescription.medications.map((med, idx) => (
                                                        <div key={idx} className="bg-gray-50 p-3 rounded-lg relative group">
                                                            {idx > 0 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveMedication(idx)}
                                                                    className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                                                                >
                                                                    <X size={14} />
                                                                </button>
                                                            )}
                                                            <input
                                                                type="text"
                                                                placeholder="Medication Name"
                                                                className="w-full px-3 py-1.5 border border-gray-200 rounded mb-2 text-sm focus:outline-none focus:border-orange-500"
                                                                value={med.name}
                                                                onChange={(e) => handleMedicationChange(idx, 'name', e.target.value)}
                                                                required
                                                            />
                                                            <div className="grid grid-cols-2 gap-2">
                                                                <input
                                                                    type="text"
                                                                    placeholder="Dosage"
                                                                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-orange-500"
                                                                    value={med.dosage}
                                                                    onChange={(e) => handleMedicationChange(idx, 'dosage', e.target.value)}
                                                                    required
                                                                />
                                                                <input
                                                                    type="text"
                                                                    placeholder="Duration"
                                                                    className="w-full px-3 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:border-orange-500"
                                                                    value={med.duration}
                                                                    onChange={(e) => handleMedicationChange(idx, 'duration', e.target.value)}
                                                                    required
                                                                />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-bold text-gray-700 mb-1">Notes</label>
                                                <textarea
                                                    value={newPrescription.notes}
                                                    onChange={(e) => setNewPrescription({ ...newPrescription, notes: e.target.value })}
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-orange-500"
                                                    rows="2"
                                                    placeholder="Additional instructions..."
                                                ></textarea>
                                            </div>

                                            <div className="flex gap-2 pt-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setIsWritingPrescription(false)}
                                                    className="flex-1 py-2 bg-gray-100 text-gray-700 font-bold rounded-lg text-sm hover:bg-gray-200"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    className="flex-1 py-2 bg-orange-500 text-white font-bold rounded-lg text-sm hover:bg-orange-600"
                                                >
                                                    Issue Prescription
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full text-center">
                                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                                <FileTextIcon className="text-gray-400" size={32} />
                                            </div>
                                            <h3 className="text-lg font-bold text-gray-900 mb-2">No Prescription Yet</h3>
                                            <p className="text-gray-500 mb-6 text-sm">Use this tab to write a new prescription for this patient.</p>
                                            <button
                                                onClick={() => setIsWritingPrescription(true)}
                                                className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-sm transition-colors"
                                            >
                                                Draft Prescription
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Image Gallery Modal */}
            {showImageGallery && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => { setShowImageGallery(false); setSelectedGalleryImage(null); }}>
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
                        {/* Header */}
                        <div className="flex items-center justify-between p-5 border-b border-gray-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                                    <ImageIcon className="w-5 h-5 text-orange-600" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-lg">Image Gallery</h3>
                                    <p className="text-sm text-gray-500">{allGalleryImages.length} image{allGalleryImages.length !== 1 ? 's' : ''} available</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleTakePhoto}
                                    className="flex items-center gap-1.5 px-3 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-colors"
                                >
                                    <Camera size={16} />
                                    Capture New
                                </button>
                                <button
                                    onClick={() => { setShowImageGallery(false); setSelectedGalleryImage(null); }}
                                    className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-5 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 80px)' }}>
                            {selectedGalleryImage ? (
                                /* Lightbox View */
                                <div className="space-y-4">
                                    <button
                                        onClick={() => setSelectedGalleryImage(null)}
                                        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 font-medium transition-colors"
                                    >
                                        <ArrowLeft size={16} />
                                        Back to gallery
                                    </button>
                                    <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-md">
                                        <img
                                            src={selectedGalleryImage.src}
                                            alt={selectedGalleryImage.label}
                                            className="w-full max-h-[60vh] object-contain bg-gray-100"
                                        />
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-bold text-gray-900">{selectedGalleryImage.label}</p>
                                            <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-bold ${selectedGalleryImage.type === 'captured'
                                                    ? 'bg-green-100 text-green-600'
                                                    : 'bg-blue-100 text-blue-600'
                                                }`}>
                                                {selectedGalleryImage.type === 'captured' ? '📸 Captured' : '📁 Uploaded'}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => {
                                                const link = document.createElement('a');
                                                link.href = selectedGalleryImage.src;
                                                link.download = selectedGalleryImage.label.replace(/\s/g, '_') + '.jpg';
                                                document.body.appendChild(link);
                                                link.click();
                                                document.body.removeChild(link);
                                            }}
                                            className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-200 transition-colors"
                                        >
                                            <Download size={16} />
                                            Download
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                /* Grid View */
                                <div>
                                    {capturedPhotos.length > 0 && (
                                        <div className="mb-6">
                                            <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                                <Camera size={14} />
                                                Captured Photos ({capturedPhotos.length})
                                            </h4>
                                            <div className="grid grid-cols-3 gap-3">
                                                {capturedPhotos.map((photo) => (
                                                    <div
                                                        key={photo.id}
                                                        onClick={() => setSelectedGalleryImage(photo)}
                                                        className="aspect-square rounded-xl overflow-hidden border-2 border-green-200 cursor-pointer hover:border-green-400 hover:shadow-lg transition-all hover:scale-[1.02] relative group"
                                                    >
                                                        <img src={photo.src} alt={photo.label} className="w-full h-full object-cover" />
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end">
                                                            <p className="text-white text-xs font-bold p-2 truncate w-full">{photo.label}</p>
                                                        </div>
                                                        <div className="absolute top-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white">
                                                            <Camera size={12} />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                            <ImageIcon size={14} />
                                            Condition Images ({conditionImages.length})
                                        </h4>
                                        <div className="grid grid-cols-3 gap-3">
                                            {conditionImages.map((img) => (
                                                <div
                                                    key={img.id}
                                                    onClick={() => setSelectedGalleryImage(img)}
                                                    className="aspect-square rounded-xl overflow-hidden border-2 border-gray-200 cursor-pointer hover:border-orange-300 hover:shadow-lg transition-all hover:scale-[1.02] relative group"
                                                >
                                                    <img src={img.src} alt={img.label} className="w-full h-full object-cover" />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end">
                                                        <p className="text-white text-xs font-bold p-2 truncate w-full">{img.label}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {allGalleryImages.length === 0 && (
                                        <div className="text-center py-12">
                                            <ImageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                            <p className="text-gray-500 font-medium">No images yet</p>
                                            <p className="text-gray-400 text-sm mt-1">Use "Capture New" to take a photo</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Consultation;
