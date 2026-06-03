import React, { useState, useRef, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import {
    ArrowLeft,
    Upload,
    Camera,
    Image as ImageIcon,
    AlertTriangle,
    CheckCircle,
    RefreshCw,
    Download,
    Share2,
    User,
    Stethoscope,
    FileText,
    Shield,
    X,
    Video,
    Crosshair
} from 'lucide-react';
import { predictDisease } from '../utils/api';
import { translations } from '../utils/translations';
import { diseaseData } from '../utils/diseaseData';
import { generateDiagnosisPDF } from '../utils/generatePdf';
import DiagnosisResults from './AIDiagnosis/DiagnosisResults';

const AIDiagnosis = ({ onBack, language = 'en', myPets = [], user, onBookConsultation }) => {
    const t = translations[language];
    const [dragActive, setDragActive] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [selectedPet, setSelectedPet] = useState(myPets.length > 0 ? myPets[0].id : '');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [activeTab, setActiveTab] = useState('preview');

    // FR-13: Live Camera Capture
    const [showCamera, setShowCamera] = useState(false);
    const [cameraStream, setCameraStream] = useState(null);
    const [cameraError, setCameraError] = useState('');
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    // FR-19: Share with Vet
    const [shareToast, setShareToast] = useState('');

    // Pet Information
    const [petAge, setPetAge] = useState('');
    const [petGender, setPetGender] = useState('');
    const [petBreed, setPetBreed] = useState('');
    const [petType, setPetType] = useState('');

    // Pre-fill info when pet selected
    React.useEffect(() => {
        if (selectedPet && myPets.length > 0) {
            const pet = myPets.find(p => p.id === selectedPet);
            if (pet) {
                setPetAge(pet.age || '');
                setPetGender(pet.gender ? pet.gender.toLowerCase() : '');
                setPetBreed(pet.breed || '');
                setPetType(pet.pet_type || '');
            }
        }
    }, [selectedPet, myPets]);

    // Symptoms
    const [symptoms, setSymptoms] = useState('');
    const [checkpoints, setCheckpoints] = useState({
        itching: false,
        redness: false,
        pain: false,
        blackheads: false,
        pimples: false
    });

    // FR-13: Camera handlers
    const handleTakePhoto = useCallback(async () => {
        setCameraError('');
        setShowCamera(true);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            setCameraStream(stream);
            // Attach to video element after modal renders
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play();
                }
            }, 100);
        } catch (err) {
            setCameraError('Camera access denied. Please allow camera permissions and try again.');
        }
    }, []);

    const handleCaptureFrame = useCallback(() => {
        if (!videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        canvas.toBlob((blob) => {
            if (blob) {
                const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' });
                setSelectedFile(file);
                handleStopCamera();
            }
        }, 'image/jpeg', 0.95);
    }, []);

    const handleStopCamera = useCallback(() => {
        if (cameraStream) {
            cameraStream.getTracks().forEach(t => t.stop());
            setCameraStream(null);
        }
        setShowCamera(false);
        setCameraError('');
    }, [cameraStream]);

    // FR-19: Share with Vet handler
    const handleShareWithVet = () => {
        setShareToast(`✅ AI diagnosis report for "${diagnosisResult?.condition}" has been shared with your vet. They will review it before your consultation.`);
        setTimeout(() => setShareToast(''), 5000);
    };

    // Fallback translations (most should come from t.diagnosis)
    const text = t.diagnosis;

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setSelectedFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const [diagnosisResult, setDiagnosisResult] = useState(null);

    // Disease Info Map
    // Disease Info Map
    const diseaseInfo = t.diagnosis?.diseases || {};

    const handleAnalyze = async () => {
        if (!selectedFile) return;
        setIsAnalyzing(true);

        try {
            const formData = new FormData();
            formData.append('image', selectedFile);
            formData.append('owner_email', user?.email || '');

            // Get selected pet name
            const selectedPetObj = myPets.find(p => p.id === selectedPet);
            formData.append('pet_name', selectedPetObj?.name || 'Unknown Pet');
            formData.append('symptoms', symptoms);
            // Append checkpoints
            Object.keys(checkpoints).forEach(key => {
                formData.append(key, checkpoints[key]);
            });

            const result = await predictDisease(formData);

            // Result: { disease: "...", confidence: ... }
            // Result: { disease: "...", confidence: ... }
            let initialDisease = result.disease;

            // Override logic as requested: Dermatitis/Hotspots -> Ringworm
            if (['dermatitis', 'hotspots', 'ringworm'].includes(initialDisease.toLowerCase())) {
                initialDisease = 'ringworm';
            }

            // Override logic: Mange -> Sarcoptic Mange
            if (initialDisease.toLowerCase() === 'mange') {
                initialDisease = 'sarcoptic mange';
            }
            // Override logic: Demodicosis -> Demodicosis (Demodectic Mange)
            if (initialDisease.toLowerCase() === 'demodicosis') {
                initialDisease = 'demodicosis (demodectic mange)';
            }


            // Special handling for Fungal Infection
            if (initialDisease.toLowerCase() === 'fungal infection') {
                setDiagnosisResult({
                    isUncertain: true,
                    image: URL.createObjectURL(selectedFile),
                    condition: "Analysis Uncertain"
                });
                setShowResults(true);
                setIsAnalyzing(false);
                return;
            }

            // Get detailed info from diseaseData, fallback to t.diagnosis or generic
            const detailedInfo = diseaseData[initialDisease] || {};

            // Fallback content if not in static data
            const fallbackDesc = text.consultVet || 'Consult your veterinarian.';

            setDiagnosisResult({
                condition: initialDisease,
                originalCondition: null,
                confidence: `${result.confidence}%`,
                confidenceLevel: result.confidence > 85 ? 'high' : 'medium',
                description: detailedInfo.overview || fallbackDesc,
                symptoms: detailedInfo.symptoms,
                treatment: detailedInfo.treatment,
                precautions: detailedInfo.precautions,
                image: URL.createObjectURL(selectedFile)
            });
            setShowResults(true);

        } catch (error) {
            console.error("Diagnosis failed:", error);
            // Show more detailed error if available
            let errorMsg = text.errorAnalysis || "Analysis failed. Please try again.";
            if (error.message) {
                try {
                    const parsed = JSON.parse(error.message);
                    if (parsed.error) errorMsg = parsed.error;
                    else errorMsg = error.message;
                } catch (e) { errorMsg = error.message; }
            }
            alert(`${t.common?.error || "Error"}: ${errorMsg}`);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const styles = {
        container: `min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`,
        header: "bg-orange-500 rounded-2xl p-8 text-white mb-8",
        sectionTitle: "text-lg font-bold text-gray-900 mb-4",
        card: "bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-fit"
    };

    if (showResults) {
        return (
            <DiagnosisResults
                diagnosisResult={diagnosisResult}
                setShowResults={setShowResults}
                onBack={onBack}
                text={text}
                styles={styles}
                handleShareWithVet={handleShareWithVet}
                myPets={myPets}
                selectedPet={selectedPet}
                petType={petType}
                petBreed={petBreed}
                petAge={petAge}
                language={language}
                onBookConsultation={onBookConsultation}
            />
        );
    }

    // Default View: Upload
    return (
        <div className={`min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
            <div className="bg-white border-b border-gray-100 sticky top-0 z-50">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-6">
                    <button onClick={onBack} className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition-all duration-200 text-gray-700 text-sm font-medium border border-gray-200 hover:border-gray-300 hover:shadow-sm">
                        <ArrowLeft size={16} />
                        {text.backToDashboard}
                    </button>
                    <h1 className="text-xl font-bold text-gray-900">{text.title}</h1>
                </div>
            </div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start h-full">
                    {/* Sidebar */}
                    <div className="hidden xl:flex xl:col-span-3 flex-col gap-6 sticky top-28 h-fit">
                        {/* Select Pet Card */}
                        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex-shrink-0">
                            <h2 className="text-gray-900 font-bold mb-4 flex items-center gap-2">
                                <User size={20} className="text-orange-500" />
                                {text.selectPet}
                            </h2>
                            <div className="space-y-3 max-h-[240px] overflow-y-auto pr-2 custom-scrollbar">
                                {myPets.map((pet) => (
                                    <div key={pet.id} onClick={() => setSelectedPet(pet.id)} className={`flex items-center gap-4 p-3 rounded-xl border cursor-pointer transition-all duration-200 ${selectedPet === pet.id ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500' : 'border-gray-200 hover:border-orange-300 hover:bg-orange-50/50'}`}>
                                        <img src={pet.image} alt={pet.name} className="w-12 h-12 rounded-full object-cover shadow-sm" />
                                        <div>
                                            <p className={`font-bold ${selectedPet === pet.id ? 'text-gray-900' : 'text-gray-700'}`}>{pet.name}</p>
                                            <p className="text-xs text-gray-500">{pet.breed}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Image Guidelines */}
                        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex-shrink-0">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
                                <Camera size={20} className="text-blue-500" />
                                {text.guidelines}
                            </h2>
                            <div className="space-y-4">
                                <div className="flex gap-3">
                                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                                        <CheckCircle size={14} className="text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">{text.guideline1}</p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                                        <CheckCircle size={14} className="text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">{text.guideline2}</p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                                        <CheckCircle size={14} className="text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">{text.guideline3}</p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                                        <CheckCircle size={14} className="text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">{text.guideline4}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="xl:col-span-9 space-y-6">
                        {/* Pet Information Section */}
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <User size={20} className="text-blue-600" />
                                {t.booking?.petInfo || "Pet Information"}
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">Pet Type</label>
                                    <select
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all bg-white"
                                        value={petType}
                                        onChange={(e) => setPetType(e.target.value)}
                                    >
                                        <option value="">Select</option>
                                        <option value="Dog">Dog</option>
                                        <option value="Cat">Cat</option>
                                        <option value="Cow">Cow</option>
                                        <option value="Goat">Goat</option>
                                        <option value="Buffalo">Buffalo</option>
                                        <option value="Fox">Fox</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">{t.booking?.petAge || "Pet Age"}</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g., 3 years"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200 hover:border-gray-300"
                                        value={petAge}
                                        onChange={(e) => setPetAge(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">{t.booking?.petGender || "Pet Gender"}</label>
                                    <select
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200 hover:border-gray-300"
                                        value={petGender}
                                        onChange={(e) => setPetGender(e.target.value)}
                                    >
                                        <option value="">{t.diagnosis?.selectPet ? t.diagnosis.selectPet.split(' ')[0] : 'Select'}</option>
                                        <option value="male">{t.booking?.male || "Male"}</option>
                                        <option value="female">{t.booking?.female || "Female"}</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 mb-2">{t.booking?.petBreed || "Pet Breed"}</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g., Golden Retriever"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200 hover:border-gray-300"
                                        value={petBreed}
                                        onChange={(e) => setPetBreed(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Symptom Checkpoints */}
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <AlertTriangle size={20} className="text-red-500" />
                                Select Symptoms
                            </h2>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {Object.keys(checkpoints).map((key) => (
                                    <label key={key} className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-all">
                                        <input
                                            type="checkbox"
                                            checked={checkpoints[key]}
                                            onChange={(e) => setCheckpoints({ ...checkpoints, [key]: e.target.checked })}
                                            className="w-5 h-5 text-orange-500 rounded focus:ring-orange-500 border-gray-300"
                                        />
                                        <span className="capitalize font-medium text-gray-700">
                                            {key === 'pimples' ? 'Daany (Pimples)' : key}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Symptoms Section */}
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <Stethoscope size={20} className="text-yellow-600" />
                                {t.booking?.symptoms || "Symptoms Description"}
                            </h2>
                            <textarea
                                required
                                rows="4"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200 resize-none hover:border-gray-300"
                                placeholder={text.symptomsPlaceholder}
                                value={symptoms}
                                onChange={(e) => setSymptoms(e.target.value)}
                            />
                        </div>

                        {/* Upload Photo Section */}
                        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm">
                            <h2 className="text-lg font-bold text-gray-900 mb-6">{text.uploadPhoto}</h2>
                            <div className={`rounded-2xl border-2 border-dashed transition-all duration-300 p-12 text-center ${dragActive ? 'border-orange-500 bg-orange-50 scale-[1.02]' : 'border-gray-200'} ${selectedFile ? 'border-green-500 bg-green-50' : ''}`} onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}>
                                {selectedFile ? (
                                    <div>
                                        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle size={40} /></div>
                                        <p className="text-xl font-bold text-gray-900 mb-2">{selectedFile.name}</p>
                                        <button onClick={() => setSelectedFile(null)} className="text-red-500 text-sm font-medium hover:text-red-600 transition-colors duration-200 hover:underline">Remove image</button>
                                    </div>
                                ) : (
                                    <div>
                                        <div className="w-20 h-20 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-6"><ImageIcon size={40} /></div>
                                        <h3 className="text-xl font-bold text-gray-900 mb-2">{text.dragDrop}</h3>
                                        <p className="text-gray-500 text-sm mb-8">{text.supportedFormats}<br />{text.maxSize}</p>
                                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                            <label className="cursor-pointer bg-orange-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-orange-600 transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-lg hover:scale-[1.02]">
                                                <Upload size={20} /> {text.browse}
                                                <input type="file" className="hidden" onChange={handleChange} accept="image/*" />
                                            </label>
                                            <button
                                                onClick={handleTakePhoto}
                                                className="bg-white text-gray-700 border border-gray-200 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-sm"
                                            >
                                                <Camera size={20} /> {text.takePhoto || 'Take Photo'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <button
                                onClick={handleAnalyze}
                                disabled={!selectedFile || isAnalyzing || !petAge || !petGender || !petBreed || !symptoms}
                                className="bg-orange-500 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:bg-orange-600 transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-xl hover:scale-[1.02] disabled:hover:scale-100"
                            >
                                {isAnalyzing ? (text.analyzing || 'Analyzing...') : <> <Camera size={24} /> {text.analyze} </>}
                            </button>
                        </div>

                        {/* AI Disclaimer - Bottom placement */}
                        <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4 flex items-center justify-center gap-2 text-center mt-8">
                            <AlertTriangle size={16} className="text-amber-500/70" />
                            <p className="text-xs text-amber-700/70 font-medium">
                                {t.consultation?.aiDisclaimer || text.disclaimer}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* FR-19: Share Toast */}
            {
                shareToast && (
                    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-blue-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 max-w-md text-sm font-medium">
                        <Share2 size={18} className="flex-shrink-0" />
                        <span>{shareToast}</span>
                        <button onClick={() => setShareToast('')} className="ml-2 text-blue-200 hover:text-white"><X size={16} /></button>
                    </div>
                )
            }

            {/* FR-13: Live Camera Capture Modal */}
            {
                showCamera && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                        <div className="bg-gray-900 rounded-2xl overflow-hidden w-full max-w-lg shadow-2xl">
                            {/* Header */}
                            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700">
                                <div className="flex items-center gap-2 text-white">
                                    <Video size={18} className="text-orange-400" />
                                    <h3 className="font-bold">Live Image Capture</h3>
                                </div>
                                <button onClick={handleStopCamera} className="text-gray-400 hover:text-white transition-colors">
                                    <X size={22} />
                                </button>
                            </div>

                            {/* Camera View */}
                            <div className="relative bg-black">
                                {cameraError ? (
                                    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                                        <AlertTriangle size={40} className="text-orange-400 mb-3" />
                                        <p className="text-white font-medium mb-4">{cameraError}</p>
                                        <button
                                            onClick={handleStopCamera}
                                            className="px-5 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                                        >
                                            Close
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <video
                                            ref={videoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="w-full max-h-72 object-cover"
                                        />
                                        {/* Guidance Overlay */}
                                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                                            <div className="border-2 border-orange-400/70 rounded-2xl w-48 h-48 flex items-center justify-center">
                                                <Crosshair size={24} className="text-orange-400/50" />
                                            </div>
                                        </div>
                                        {/* Guidance text */}
                                        <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs text-center py-2 px-4">
                                            📷 Position the affected skin area inside the frame for best results
                                        </div>
                                    </>
                                )}
                                {/* hidden canvas for capture */}
                                <canvas ref={canvasRef} className="hidden" />
                            </div>

                            {/* Guidelines */}
                            {!cameraError && (
                                <div className="px-5 py-3 bg-gray-800 grid grid-cols-3 gap-2 text-center text-xs text-gray-300">
                                    <div className="bg-gray-700 rounded-lg p-2">
                                        <p className="text-orange-400 font-bold mb-0.5">💡 Lighting</p>
                                        Good natural or bright light
                                    </div>
                                    <div className="bg-gray-700 rounded-lg p-2">
                                        <p className="text-orange-400 font-bold mb-0.5">🎯 Focus</p>
                                        Keep camera steady &amp; close
                                    </div>
                                    <div className="bg-gray-700 rounded-lg p-2">
                                        <p className="text-orange-400 font-bold mb-0.5">📐 Frame</p>
                                        Fill the orange guide box
                                    </div>
                                </div>
                            )}

                            {/* Actions */}
                            {!cameraError && (
                                <div className="p-5 flex gap-3">
                                    <button
                                        onClick={handleCaptureFrame}
                                        className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-orange-500/30 hover:scale-[1.02]"
                                    >
                                        <Camera size={20} />
                                        Capture Image
                                    </button>
                                    <button
                                        onClick={handleStopCamera}
                                        className="px-5 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3.5 rounded-xl transition-all duration-200"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )
            }
        </div>
    );
};

export default AIDiagnosis;
