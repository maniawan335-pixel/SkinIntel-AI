import React, { useState, useEffect, useRef } from 'react';
import {
    ArrowLeft, Mic, MicOff, Video as VideoIcon, VideoOff, Share2, Download,
    PhoneOff, Camera, Image as ImageIcon, ChevronDown, Loader2, Send, Smile,
    Paperclip, Info, MessageSquare, Stethoscope, FileText as FileTextIcon, Star,
    X, CheckCircle, MapPin
} from 'lucide-react';
import { translations } from '../utils/translations';
import { getVeterinarians, getPets, getPetByName, getDiagnoses, issuePrescription, getAppointment, updateAppointmentStatus, submitVetReview, startConsultation, completeConsultation } from '../utils/api';
import AgoraConsultation from './AgoraConsultation';

const Consultation = ({ onBack, onEndCall, language = 'en', setLanguage, pet, appointment, userRole }) => {
    const t = translations[language];

    // State for call logic
    const [callStatus, setCallStatus] = useState('connecting'); // connecting, connected, ended
    const [durationSeconds, setDurationSeconds] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [activeTab, setActiveTab] = useState('info'); // Changed default to 'info'
    const timerRef = useRef(null);
    const photoInputRef = useRef(null);

    const [vetDetails, setVetDetails] = useState(null);
    const [patientPet, setPatientPet] = useState(null);
    const [recentDiagnoses, setRecentDiagnoses] = useState([]);

    useEffect(() => {
        if (appointment) {
            const targetVetEmail = appointment?.vet_email || appointment?.vetEmail;
            if (userRole !== 'vet' && targetVetEmail) {
                getVeterinarians().then(vets => {
                    const currentVet = vets.find(v => v.email === targetVetEmail);
                    if (currentVet) {
                        setVetDetails({
                            ...currentVet,
                            rating: currentVet.rating || 4.8,
                            reviews: currentVet.review_count || 0,
                            experience: currentVet.experience || "5+",
                            consultations: currentVet.consultations_count || 0,
                            specialties: currentVet.specialization ? currentVet.specialization.split(',').map(s=>s.trim()) : ["General Practice"],
                            image: currentVet.profile_photo || currentVet.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentVet.full_name)}&background=FED7AA&color=C2410C&size=150`,
                            bio: currentVet.bio || "Dedicated to providing compassionate care for your pets."
                        });
                    }
                }).catch(e => console.error("Could not fetch vet details", e));
            } else if (userRole === 'vet' && (appointment?.user_email || appointment?.userEmail)) {
                const targetUserEmail = appointment?.user_email || appointment?.userEmail;
                const targetPetName = appointment?.pet_name || appointment?.petName;
                
                getPetByName(targetUserEmail, targetPetName).then(petData => {
                    if (petData) {
                        setPatientPet({
                            name: petData.name,
                            breed: petData.breed,
                            age: petData.age,
                            image: petData.image ? (petData.image.startsWith('http') ? petData.image : `http://127.0.0.1:8000${petData.image}`) : null,
                            weight: petData.weight,
                            gender: petData.gender,
                        });
                    }
                }).catch(err => console.error("Failed to fetch pet for vet", err));

                getDiagnoses().then(diagnoses => {
                    setRecentDiagnoses(diagnoses);
                }).catch(err => console.error("Failed to fetch diagnoses for vet", err));
            }
        }
    }, [userRole, appointment]);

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

    // Prescription State — pre-load from appointment if already issued
    const [prescription, setPrescription] = useState(
        appointment?.prescription_diagnosis ? {
            diagnosis: appointment.prescription_diagnosis,
            medications: appointment.prescription_medications || [],
            notes: appointment.prescription_notes,
            date: appointment.prescription_date,
        } : null
    );
    const [isWritingPrescription, setIsWritingPrescription] = useState(false);
    const [newPrescription, setNewPrescription] = useState({
        diagnosis: '',
        medications: [{ name: '', dosage: '', duration: '' }],
        notes: ''
    });

    // Chat State
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const chatEndRef = useRef(null);
    const chatSendRef = useRef(null);

    // Call status change from Agora
    const handleCallStatusChange = (status) => {
        if (status === 'connected') {
            setCallStatus('connected');
        } else if (status === 'error') {
            setCallStatus('error');
        } else if (status === 'connecting') {
            setCallStatus('connecting');
        }
    };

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

    // Update backend status to 'in_session' when connected
    useEffect(() => {
        if (callStatus === 'connected' && appointment?.consultation_id) {
            startConsultation(appointment.consultation_id).catch(err => console.error("Failed to start consultation", err));
        }
    }, [callStatus, appointment]);

    // Format time mm:ss
    const formatTime = (totalSeconds) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleEndCall = async () => {
        try {
            if (appointment?.consultation_id) {
                await completeConsultation(appointment.consultation_id);
            } else if (appointment?.id) {
                await updateAppointmentStatus(appointment.id, 'completed');
            }
        } catch(e) { console.error("Failed to update status", e); }
        setCallStatus('ended');
        // Trigger parent to reload appointments so history updates
        if (onEndCall) onEndCall();
        // Show rating modal
        setTimeout(() => {
            setShowRatingModal(true);
        }, 1000);
    };

    // Polling for prescription and call status changes
    useEffect(() => {
        if (!appointment?.id) return;
        const interval = setInterval(async () => {
            try {
                const refreshedApt = await getAppointment(appointment.id);
                // Check if prescription arrived
                if (refreshedApt.prescription_diagnosis && !prescription) {
                    setPrescription({
                        diagnosis: refreshedApt.prescription_diagnosis,
                        medications: refreshedApt.prescription_medications || [],
                        notes: refreshedApt.prescription_notes,
                        date: refreshedApt.prescription_date,
                    });
                }
                // We no longer automatically end the call if status is 'completed'.
                // Users must manually click the "End Call" button to terminate the session.
            } catch (err) {
                console.error("Polling error", err);
            }
        }, 3000);
        return () => clearInterval(interval);
    }, [appointment, prescription, callStatus]);

    // Real-time listener for prescription updates
    useEffect(() => {
        const handleRealtimeUpdate = async (e) => {
            const data = e.detail;
            if (data?.action === 'issue_prescription' && appointment?.id) {
                try {
                    const refreshedApt = await getAppointment(appointment.id);
                    if (refreshedApt.prescription_diagnosis && !prescription) {
                        setPrescription({
                            diagnosis: refreshedApt.prescription_diagnosis,
                            medications: refreshedApt.prescription_medications || [],
                            notes: refreshedApt.prescription_notes,
                            date: refreshedApt.prescription_date,
                        });
                    }
                } catch (err) {
                    console.error("Error fetching updated prescription", err);
                }
            }
        };

        window.addEventListener('appointment_update', handleRealtimeUpdate);
        return () => window.removeEventListener('appointment_update', handleRealtimeUpdate);
    }, [appointment, prescription]);

    const submitRating = async () => {
        if (rating > 0 && appointment?.vet_email) {
            try {
                await submitVetReview({
                    vet_email: appointment.vet_email,
                    rating,
                    comment: feedback,
                });
            } catch (e) {
                console.warn('Could not submit review:', e.message);
            }
        }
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

    const handleSubmitPrescription = async (e) => {
        e.preventDefault();
        try {
            const data = {
                prescription_diagnosis: newPrescription.diagnosis,
                prescription_medications: newPrescription.medications,
                prescription_notes: newPrescription.notes,
                prescription_date: new Date().toISOString().split('T')[0]
            };
            await issuePrescription(appointment.id, data);
            
            setPrescription({
                ...newPrescription,
                date: data.prescription_date,
                vetName: userRole === 'vet' ? (vetDetails?.full_name || "Doctor") : "Doctor"
            });
            setIsWritingPrescription(false);
            
            // Just local notification to vet
            alert("Prescription issued successfully! The call is still running.");
        } catch (err) {
            console.error("Failed to issue prescription", err);
            alert("Failed to save prescription. Please try again.");
        }
    };

    // --- PDF Download ---
    const downloadPrescriptionPDF = () => {
        if (!prescription) return;
        const vetName = vetDetails?.full_name || appointment?.vetName || 'Veterinarian';
        const petName = appointment?.petName || pet?.name || 'Pet';
        const ownerName = appointment?.petOwner || '';
        const meds = (prescription.medications || []).map(m =>
            `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee">${m.name}</td><td style="padding:8px 12px;border-bottom:1px solid #eee">${m.dosage}</td><td style="padding:8px 12px;border-bottom:1px solid #eee">${m.duration}</td></tr>`
        ).join('');

        const content = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<title>Prescription – ${petName}</title>
<style>
  @media print { body { margin: 0; } }
  body { font-family: Arial, sans-serif; background:#f9fafb; margin:0; padding:0; }
  .page { max-width:800px; margin:40px auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,.1); }
  .header { background:linear-gradient(135deg,#f97316,#ea580c); color:#fff; padding:32px 40px; }
  .rx { font-size:64px; opacity:.25; position:absolute; right:40px; top:24px; }
  .header h1 { margin:0; font-size:24px; }
  .header p { margin:4px 0 0; opacity:.85; }
  .body { padding:32px 40px; }
  .section { margin-bottom:24px; }
  .label { font-size:12px; font-weight:bold; text-transform:uppercase; letter-spacing:.05em; color:#6b7280; margin-bottom:4px; }
  .value { font-size:16px; color:#111827; }
  table { width:100%; border-collapse:collapse; }
  th { background:#f3f4f6; padding:10px 12px; text-align:left; font-size:13px; color:#374151; }
  .notes { background:#fef9c3; border-left:4px solid #f59e0b; padding:16px; border-radius:6px; }
  .footer { border-top:2px solid #e5e7eb; padding:20px 40px; font-size:13px; color:#6b7280; display:flex; justify-content:space-between; align-items:center; }
  .btn { background:#f97316; color:#fff; border:none; padding:12px 28px; border-radius:8px; font-weight:bold; cursor:pointer; font-size:14px; }
  .actions { padding:0 40px 32px; display:flex; gap:12px; }
</style>
</head>
<body>
<div class="page">
  <div class="header" style="position:relative">
    <div class="rx">℞</div>
    <h1>Prescription</h1>
    <p>SkinIntel PetCare AI &nbsp;•&nbsp; ${prescription.date || new Date().toLocaleDateString()}</p>
  </div>
  <div class="body">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:28px">
      <div class="section"><div class="label">Patient (Pet)</div><div class="value">${petName}</div></div>
      <div class="section"><div class="label">Pet Owner</div><div class="value">${ownerName}</div></div>
      <div class="section"><div class="label">Prescribed By</div><div class="value">Dr. ${vetName}</div></div>
      <div class="section"><div class="label">Date</div><div class="value">${prescription.date || '—'}</div></div>
    </div>
    <div class="section">
      <div class="label">Diagnosis</div>
      <div class="value">${prescription.diagnosis}</div>
    </div>
    <div class="section">
      <div class="label">Medications</div>
      <table><thead><tr><th>Medication</th><th>Dosage</th><th>Duration</th></tr></thead><tbody>${meds}</tbody></table>
    </div>
    ${prescription.notes ? `<div class="section"><div class="label">Notes / Instructions</div><div class="notes">${prescription.notes}</div></div>` : ''}
  </div>
  <div class="actions">
    <button class="btn" onclick="window.print()">🖨 Print / Save as PDF</button>
    <button class="btn" style="background:#6b7280" onclick="window.close()">Close</button>
  </div>
  <div class="footer">
    <span>SkinIntel PetCare AI — Prescription</span>
    <span>Generated: ${new Date().toLocaleString()}</span>
  </div>
</div></body></html>`;

        const win = window.open('', '_blank');
        win.document.write(content);
        win.document.close();
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        // Use Agora RTM to send the real message via ref
        if (chatSendRef.current) {
            chatSendRef.current(newMessage);
        }

        setMessages(prev => [...prev, {
            id: Date.now(),
            text: newMessage,
            sender: 'user',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
        setNewMessage('');
    };

    // Callback when remote participant sends an Agora RTM message
    const handleChatMessage = (msgObj) => {
        setMessages(prev => [...prev, msgObj]);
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
                        {/* Agora Video Area */}
                        <div className="flex-1 relative rounded-3xl overflow-hidden shadow-2xl bg-gray-900 border border-gray-800">
                            <AgoraConsultation 
                                appointment={appointment}
                                userRole={userRole}
                                userName={userRole === 'vet' ? (vetDetails?.full_name || 'Dr.') : (appointment?.petOwner || 'Owner')}
                                isMuted={isMuted}
                                isVideoOff={isVideoOff}
                                onStatusChange={handleCallStatusChange}
                                onChatMessage={handleChatMessage}
                                chatSendRef={chatSendRef}
                            />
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
                            <button className={`${styles.controlBtn} bg-gray-100 hover:bg-gray-200 text-gray-700`} title="Share Screen">
                                <Share2 size={24} />
                            </button>
                            <button onClick={handleEndCall} className={`${styles.controlBtn} bg-red-500 hover:bg-red-600 text-white shadow-md shadow-red-500/20`} title="End Call">
                                <PhoneOff size={24} />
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
                                    {userRole === 'vet' ? (
                                        <>
                                            <div className="flex flex-col items-center mb-8">
                                                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg mb-3">
                                                    <img src={(patientPet || pet)?.image || "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80"} alt={(patientPet || pet)?.name || appointment?.pet_name || "Pet"} className="w-full h-full object-cover" />
                                                </div>
                                                <h4 className="text-xl font-bold text-gray-900">{(patientPet || pet)?.name || appointment?.pet_name || "Unknown Pet"}</h4>
                                                <p className="text-gray-500">{(patientPet || pet)?.breed || appointment?.pet_breed || appointment?.pet_type || "Unknown Breed"}</p>
                                                <span className="mt-2 bg-gray-100 text-gray-600 px-3 py-1 text-xs rounded-full font-bold">Owner: {appointment?.pet_owner || appointment?.pet_owner_name || "Unknown"}</span>
                                            </div>
                                            <div className="flex justify-between mb-8 text-gray-800 font-medium px-4">
                                                <div className="space-y-1 text-center">
                                                    <p className="text-xs uppercase tracking-wider text-gray-400">{text.age || "Age"}</p>
                                                    <p className="text-xl font-bold">{(patientPet || pet)?.age || appointment?.pet_age || "N/A"}</p>
                                                </div>
                                                <div className="w-px bg-gray-100"></div>
                                                <div className="space-y-1 text-center">
                                                    <p className="text-xs uppercase tracking-wider text-gray-400">Gender</p>
                                                    <p className="text-xl font-bold capitalize">{(patientPet || pet)?.gender || appointment?.pet_gender || "N/A"}</p>
                                                </div>
                                            </div>

                                            <div className="space-y-6">
                                                {/* Reported Symptoms/Condition */}
                                                <div className="bg-orange-50 p-4 rounded-xl">
                                                    <h5 className="font-bold text-orange-900 mb-2 flex items-center gap-2 text-sm">
                                                        <Info size={16} />
                                                        Reported Symptoms & Condition
                                                    </h5>
                                                    <p className="text-orange-800 text-sm leading-relaxed">
                                                        {appointment?.condition && appointment.condition !== "No condition specified" 
                                                            ? appointment.condition 
                                                            : "No specific symptoms reported by the owner."}
                                                    </p>
                                                </div>

                                                {/* Previous AI Diagnoses */}
                                                {recentDiagnoses.length > 0 && (
                                                    <div>
                                                        <h5 className="font-bold text-gray-900 mb-3 text-sm">Previous AI Diagnoses</h5>
                                                        <div className="space-y-3">
                                                            {recentDiagnoses.map((diag, i) => (
                                                                <div key={i} className="bg-gray-50 p-3 rounded-lg border border-gray-100 flex items-center justify-between">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center font-bold text-xs">
                                                                            {Math.round(diag.confidence || (Math.random() * 20 + 80))}%
                                                                        </div>
                                                                        <div>
                                                                            <p className="text-sm font-bold text-gray-900">{diag.disease_name || diag.prediction || "Skin Condition"}</p>
                                                                            <p className="text-xs text-gray-500">{new Date(diag.created_at || diag.date).toLocaleDateString()}</p>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="flex flex-col items-center mb-6">
                                                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg mb-3">
                                                    <img src={vetDetails?.image || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80"} alt="Veterinarian" className="w-full h-full object-cover" />
                                                </div>
                                                <h4 className="text-xl font-bold text-gray-900">
                                                    {vetDetails?.full_name ? (vetDetails.full_name.startsWith('Dr.') ? vetDetails.full_name : `Dr. ${vetDetails.full_name}`) : (appointment?.vet_name || appointment?.vet_email || "Loading...")}
                                                </h4>
                                                <p className="text-gray-500 font-medium">{vetDetails?.specialization || vetDetails?.specialties?.[0] || 'Veterinary Specialist'}</p>
                                                
                                                {(vetDetails?.location || vetDetails?.clinic_address) && (
                                                    <p className="text-gray-500 text-sm flex items-center gap-1 mt-1">
                                                        <MapPin size={14} className="text-orange-400" />
                                                        {vetDetails.location || vetDetails.clinic_address}
                                                    </p>
                                                )}

                                                
                                                <div className="flex items-center justify-center gap-1 mt-2 text-yellow-500 font-bold bg-yellow-50 px-3 py-1 rounded-full">
                                                    <Star size={14} className="fill-current" />
                                                    <span>{vetDetails?.rating || "5.0"}</span>
                                                    <span className="text-gray-500 font-normal text-xs ml-1">({vetDetails?.reviews || "0"} reviews)</span>
                                                </div>
                                            </div>

                                            {/* Vet Stats */}
                                            <div className="flex justify-between mb-8 text-gray-800 font-medium px-4">
                                                <div className="space-y-1 text-center">
                                                    <p className="text-xs uppercase tracking-wider text-gray-400">Experience</p>
                                                    <p className="text-lg font-bold">{vetDetails?.experience || "..."} yrs</p>
                                                </div>
                                                <div className="w-px bg-gray-100"></div>
                                                <div className="space-y-1 text-center">
                                                    <p className="text-xs uppercase tracking-wider text-gray-400">Consults</p>
                                                    <p className="text-lg font-bold">{vetDetails?.consultations || "0"}+</p>
                                                </div>
                                                <div className="w-px bg-gray-100"></div>
                                                <div className="space-y-1 text-center">
                                                    <p className="text-xs uppercase tracking-wider text-gray-400">Clinic</p>
                                                    <p className="text-sm font-bold truncate w-24" title={vetDetails?.clinic_name || "Virtual"}>
                                                        {vetDetails?.clinic_name || vetDetails?.clinicName || "Virtual Clinic"}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Expertise & Details */}
                                            <div className="space-y-6">
                                                <div>
                                                    <h5 className="font-bold text-gray-900 mb-3 text-sm">Skills & Expertise</h5>
                                                    <div className="flex flex-wrap gap-2">
                                                        {(vetDetails?.specialties || (vetDetails?.specialization ? vetDetails.specialization.split(',') : ["General Practice"])).map((spec, i) => (
                                                            <span key={i} className="px-3 py-1.5 bg-orange-50 text-orange-600 text-xs rounded-lg font-bold border border-orange-100 shadow-sm">
                                                                {spec.trim()}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                                
                                                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                                    <h5 className="font-bold text-gray-900 mb-2 flex items-center gap-2 text-sm">
                                                        <Info size={16} className="text-gray-500" />
                                                        About
                                                    </h5>
                                                    <p className="text-gray-600 text-sm leading-relaxed">
                                                        {vetDetails?.bio || "Loading doctor information..."}
                                                    </p>
                                                </div>
                                            </div>
                                        </>
                                    )}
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
                                                <button
                                                    onClick={downloadPrescriptionPDF}
                                                    className="text-sm text-orange-500 font-bold hover:underline flex items-center gap-1"
                                                >
                                                    <Download size={14} /> Download PDF
                                                </button>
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
                                        <>
                                            {userRole === 'vet' ? (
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
                                            ) : (
                                                <div className="flex flex-col items-center justify-center h-full text-center">
                                                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                                        <FileTextIcon className="text-gray-400" size={32} />
                                                    </div>
                                                    <h3 className="text-lg font-bold text-gray-900 mb-2">No Prescription Yet</h3>
                                                    <p className="text-gray-500 mb-6 text-sm">The doctor has not issued a prescription yet.</p>
                                                </div>
                                            )}
                                        </>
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
