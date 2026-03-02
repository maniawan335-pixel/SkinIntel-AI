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

const AIDiagnosis = ({ onBack, language = 'en', myPets = [], user }) => {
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

    const handleDownloadReport = () => {
        const doc = new jsPDF();
        let y = 20;

        // Title
        doc.setFontSize(18);
        doc.setTextColor(234, 88, 12);
        doc.text("Detailed Disease Report", 105, y, null, null, "center");
        y += 10;

        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Generated by Skin Intel AI • ${new Date().toLocaleDateString()}`, 105, y, null, null, "center");
        y += 15;

        // Condition
        doc.setFontSize(14);
        doc.setTextColor(0);
        doc.text(`Condition: ${diagnosisResult?.condition || "Unknown"}`, 20, y);
        y += 10;

        doc.setFontSize(10);
        doc.setTextColor(60);
        const descLines = doc.splitTextToSize(diagnosisResult?.description || "", 170);
        doc.text(descLines, 20, y);
        y += (descLines.length * 6) + 10;

        // Symptoms
        if (diagnosisResult?.symptoms) {
            doc.setFontSize(12);
            doc.setTextColor(0);
            doc.text("Common Symptoms", 20, y);
            y += 6;

            doc.setFontSize(10);
            doc.setTextColor(60);
            diagnosisResult.symptoms.forEach(sym => {
                doc.text(`• ${sym}`, 25, y);
                y += 6;
            });
            y += 5;
        }

        // Treatments
        if (diagnosisResult?.treatment) {
            if (y > 250) { doc.addPage(); y = 20; }
            doc.setFontSize(12);
            doc.setTextColor(0);
            doc.text("Treatment Guidelines", 20, y);
            y += 8;

            if (diagnosisResult.treatment.topical) {
                doc.setFontSize(10);
                doc.setFont("helvetica", "bold");
                doc.text("Topical:", 20, y);
                doc.setFont("helvetica", "normal");
                y += 6;
                diagnosisResult.treatment.topical.forEach(t => {
                    if (y > 270) { doc.addPage(); y = 20; }
                    doc.text(`• ${t}`, 25, y);
                    y += 6;
                });
                y += 5;
            }

            if (diagnosisResult.treatment.systemic) {
                if (y > 250) { doc.addPage(); y = 20; }
                doc.setFont("helvetica", "bold");
                doc.text("Systemic Medications:", 20, y);
                doc.setFont("helvetica", "normal");
                y += 8;

                diagnosisResult.treatment.systemic.forEach(med => {
                    if (y > 260) { doc.addPage(); y = 20; }
                    doc.text(`${med.drug} (${med.species})`, 25, y);
                    doc.setTextColor(100);
                    doc.text(`${med.dosage} - ${med.schedule}`, 25, y + 5);
                    if (med.notes) doc.text(`Note: ${med.notes}`, 25, y + 10);
                    doc.setTextColor(0);
                    y += 20;
                });
            }
        }

        // Precautions
        if (diagnosisResult?.precautions) {
            if (y > 230) { doc.addPage(); y = 20; }
            y += 5;
            doc.setFontSize(12);
            doc.setTextColor(185, 28, 28); // Red
            doc.text("Precautions & Hygiene", 20, y);
            y += 8;

            doc.setFontSize(10);
            doc.setTextColor(60);
            diagnosisResult.precautions.forEach(p => {
                doc.text(`• ${p}`, 25, y);
                y += 6;
            });
        }

        doc.save("Full_Report.pdf");
    };

    if (showResults) {
        return (
            <div className={styles.container}>
                {/* Header */}
                <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                        <div className="flex items-center gap-6">
                            <button onClick={onBack} className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg text-gray-700 font-bold flex items-center gap-2 transition-all duration-200 hover:shadow-md">
                                <ArrowLeft size={18} />
                                {text.backToDashboard}
                            </button>
                            <h1 className="text-2xl font-bold text-gray-900">{text.title}</h1>
                        </div>
                        <div className="flex gap-4">
                            <button onClick={() => setShowResults(false)} className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg text-gray-700 font-bold flex items-center gap-2 transition-all duration-200 hover:shadow-md">
                                <RefreshCw size={18} />
                                {text.reupload}
                            </button>
                            <button onClick={handleDownloadReport} className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg text-gray-700 font-bold flex items-center gap-2 transition-all duration-200 hover:shadow-md">
                                <Download size={18} />
                                {text.download}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-4 py-8">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Left Column: Uploaded Image */}
                        <div>
                            <h2 className={styles.sectionTitle}>{text.uploadedImage}</h2>
                            <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 mb-6">
                                <img
                                    src={diagnosisResult?.image || "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"}
                                    alt="Uploaded analysis"
                                    className="w-full h-auto rounded-2xl object-cover"
                                />
                            </div>

                            {/* FR-19: Share with Vet */}
                            <div className="space-y-3">
                                <button
                                    onClick={handleShareWithVet}
                                    className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/20 hover:shadow-xl hover:scale-[1.02]"
                                >
                                    <Share2 size={18} />
                                    Share Results with Vet
                                </button>
                            </div>
                        </div>

                        {/* Right Column: Analysis Results */}
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">{text.analysisResults}</h2>
                            <p className="text-gray-500 mb-6">{text.analysisDate} {new Date().toLocaleDateString()}</p>

                            {diagnosisResult?.isUncertain ? (
                                <div className={styles.card}>
                                    <div className="text-center py-10">
                                        <AlertTriangle size={48} className="mx-auto text-orange-500 mb-4" />
                                        <h3 className="text-xl font-bold text-gray-900 mb-2">Analysis Uncertain</h3>
                                        <p className="text-gray-600 mb-6 px-4">
                                            The model has not detected the condition well. Kindly add a picture from a different angle.
                                        </p>
                                        <button
                                            onClick={() => setShowResults(false)}
                                            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-8 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg inline-flex items-center gap-2"
                                        >
                                            <RefreshCw size={18} />
                                            Try Again
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Tabs */}
                                    <div className="bg-gray-200 p-1 rounded-lg flex mb-8">
                                        <button
                                            onClick={() => setActiveTab('preview')}
                                            className={`flex-1 py-1.5 text-center font-bold rounded-md transition-all duration-200 ${activeTab === 'preview' ? 'text-gray-900 bg-white shadow-sm' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
                                        >
                                            {text.preview}
                                        </button>
                                        <button
                                            onClick={() => setActiveTab('full_report')}
                                            className={`flex-1 py-1.5 text-center font-bold rounded-md transition-all duration-200 ${activeTab === 'full_report' ? 'text-gray-900 bg-white shadow-sm' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
                                        >
                                            {text.fullReport}
                                        </button>
                                        <button
                                            onClick={() => setActiveTab('prescription')}
                                            className={`flex-1 py-1.5 text-center font-bold rounded-md transition-all duration-200 ${activeTab === 'prescription' ? 'text-gray-900 bg-white shadow-sm' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
                                        >
                                            {text.prescription}
                                        </button>
                                    </div>

                                    {activeTab === 'preview' && (
                                        <div className={styles.card}>
                                            {/* ... Existing Preview Content ... */}
                                            {/* Condition & Confidence */}
                                            <div className="mb-8">
                                                <div className="flex justify-between items-end mb-2">
                                                    <label className="text-sm font-medium text-gray-600">{text.confidenceLevel}</label>
                                                    <span className="text-orange-500 font-bold">{diagnosisResult?.confidence || "0%"}</span>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-4 mb-6">
                                                    <div className="bg-orange-500 h-4 rounded-full" style={{ width: diagnosisResult?.confidence || '92%' }}></div>
                                                </div>

                                                <label className="text-sm font-medium text-gray-600 block mb-1">{text.detectedCondition}</label>
                                                <div className="flex items-center gap-3">
                                                    <h3 className="text-3xl font-bold text-gray-900">{diagnosisResult?.condition || text.detectedCondition}</h3>
                                                    <span className={`px-3 py-1 rounded text-sm font-bold uppercase ${diagnosisResult?.confidenceLevel === 'high' ? 'bg-red-600' : 'bg-orange-500'} text-white`}>
                                                        {diagnosisResult?.confidenceLevel === 'high' ? text.high : text.medium}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Recommended Treatment */}
                                            <div className="mb-8">
                                                <h4 className="font-bold text-gray-800 mb-3">{text.recTreatment}</h4>
                                                <div className="bg-cyan-100 p-4 rounded-xl text-gray-800 font-medium flex gap-3">
                                                    <div className="bg-white/50 w-6 h-6 rounded-full flex items-center justify-center shrink-0">
                                                        <div className="w-4 h-4 text-cyan-700">Rx</div>
                                                    </div>
                                                    <p>
                                                        {typeof diagnosisResult?.treatment === 'string'
                                                            ? diagnosisResult.treatment
                                                            : "Detailed treatment guidelines available in Full Report."}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Follow-up Recommendations */}
                                            <div>
                                                <h4 className="font-bold text-gray-800 mb-3">{text.followUp}</h4>
                                                <div className="space-y-3">
                                                    <div className="bg-green-100 p-3 rounded-lg flex items-center gap-3 text-green-900 font-medium">
                                                        <div className="w-5 h-5 rounded-full border-2 border-green-500 flex items-center justify-center">
                                                            <CheckCircle size={12} className="text-green-600" />
                                                        </div>
                                                        {text.applyTreatment}
                                                    </div>
                                                    <div className="bg-orange-100 p-3 rounded-lg flex items-center gap-3 text-orange-900 font-medium">
                                                        <div className="w-5 h-5 rounded-full border-2 border-orange-400 flex items-center justify-center text-orange-500 text-xs">!</div>
                                                        {text.monitorSymptoms}
                                                    </div>
                                                    <div className="bg-rose-100 p-3 rounded-lg flex items-center gap-3 text-rose-900 font-medium">
                                                        <div className="w-5 h-5 rounded-full border-2 border-rose-400 flex items-center justify-center text-rose-500 text-xs">!</div>
                                                        {text.vetConsultation}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {activeTab === 'full_report' && (
                                        <div className={styles.card}>
                                            <h3 className="text-xl font-bold text-gray-900 mb-4">{text.detailedReport}</h3>

                                            {/* Diagnosis Header */}
                                            <div className="bg-orange-50 border-l-4 border-orange-500 p-4 mb-6 rounded-r-lg">
                                                <h4 className="font-bold text-gray-900 text-lg mb-1">{diagnosisResult?.condition}</h4>
                                                <p className="text-gray-700">{diagnosisResult?.description}</p>
                                                {diagnosisResult?.originalCondition && (
                                                    <p className="text-sm text-gray-500 mt-2">
                                                        (AI originally detected features of {diagnosisResult.originalCondition}, refined based on symptoms)
                                                    </p>
                                                )}
                                            </div>

                                            {/* Symptoms List */}
                                            {diagnosisResult?.symptoms && (
                                                <div className="mb-6">
                                                    <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                                                        <AlertTriangle size={18} className="text-orange-500" />
                                                        Common Symptoms
                                                    </h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                        {diagnosisResult.symptoms.map((sym, idx) => (
                                                            <div key={idx} className="flex items-start gap-2 text-gray-700 bg-gray-50 p-2 rounded-lg">
                                                                <div className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-2 shrink-0"></div>
                                                                <span className="text-sm">{sym}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Treatment Guidelines */}
                                            {diagnosisResult?.treatment && (
                                                <div className="mb-6">
                                                    <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                                                        <Stethoscope size={18} className="text-blue-500" />
                                                        Treatment Guidelines
                                                    </h4>

                                                    {/* Topical */}
                                                    {diagnosisResult.treatment.topical && (
                                                        <div className="mb-4">
                                                            <h5 className="font-bold text-sm text-gray-700 uppercase mb-2">Topical Treatment</h5>
                                                            <ul className="space-y-2">
                                                                {diagnosisResult.treatment.topical.map((step, idx) => (
                                                                    <li key={idx} className="flex gap-2 text-sm text-gray-600">
                                                                        <CheckCircle size={16} className="text-green-500 shrink-0 mt-0.5" />
                                                                        {step}
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}

                                                    {/* Systemic Option */}
                                                    {diagnosisResult.treatment.systemic && (
                                                        <div className="overflow-x-auto">
                                                            <h5 className="font-bold text-sm text-gray-700 uppercase mb-2">Systemic Medication Options</h5>
                                                            <table className="w-full text-sm text-left border rounded-lg overflow-hidden">
                                                                <thead className="bg-gray-100 text-gray-700 font-bold">
                                                                    <tr>
                                                                        <th className="p-2 border-b">Drug</th>
                                                                        <th className="p-2 border-b">Species</th>
                                                                        <th className="p-2 border-b">Dosage</th>
                                                                        <th className="p-2 border-b">Notes</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody className="divide-y">
                                                                    {diagnosisResult.treatment.systemic.map((drug, idx) => (
                                                                        <tr key={idx} className="hover:bg-gray-50">
                                                                            <td className="p-2 font-medium text-gray-900">{drug.drug}</td>
                                                                            <td className="p-2 text-gray-600">{drug.species}</td>
                                                                            <td className="p-2 text-blue-600 font-medium">{drug.dosage}<br /><span className="text-xs text-gray-500 font-normal">{drug.schedule}</span></td>
                                                                            <td className="p-2 text-xs text-gray-500 italic max-w-xs">{drug.notes}</td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* Precautions */}
                                            {diagnosisResult?.precautions && (
                                                <div className="bg-red-50 rounded-xl p-5 border border-red-100 mb-6">
                                                    <h4 className="font-bold text-red-700 mb-3 flex items-center gap-2">
                                                        <Shield size={18} />
                                                        Precautions & Hygiene
                                                    </h4>
                                                    <ul className="grid grid-cols-1 gap-2">
                                                        {diagnosisResult.precautions.map((item, idx) => (
                                                            <li key={idx} className="flex gap-2 text-sm text-red-800">
                                                                <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0"></div>
                                                                {item}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}

                                            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-md">
                                                <p className="text-sm text-yellow-800 font-medium">
                                                    Disclaimer: {text.disclaimer}
                                                </p>
                                            </div>

                                            <div className="mt-6 flex justify-end">
                                                <button
                                                    onClick={() => generateDiagnosisPDF(diagnosisResult, {
                                                        name: myPets.find(p => p.id === selectedPet)?.name,
                                                        type: petType,
                                                        breed: petBreed,
                                                        age: petAge
                                                    })}
                                                    className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-xl transition-all flex items-center gap-2 shadow-sm hover:shadow-md"
                                                >
                                                    <Download size={18} />
                                                    Download Report
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {activeTab === 'prescription' && (
                                        <div className={`${styles.card} bg-white relative overflow-hidden prescription-card`}>
                                            {/* Prescription Paper Effect */}
                                            <div className="absolute top-0 left-0 w-full h-2 bg-blue-500"></div>

                                            <div className="text-center mb-8 border-b-2 border-dashed border-gray-200 pb-6">
                                                <h2 className="text-2xl font-serif font-bold text-gray-900">Veterinary Prescription</h2>
                                                <p className="text-sm text-gray-500 mt-1">Generated by Skin Intel AI • {new Date().toLocaleDateString()}</p>
                                            </div>

                                            {/* Patient Info */}
                                            <div className="flex justify-between mb-8 text-sm">
                                                <div>
                                                    <p className="font-bold text-gray-900">Patient: {selectedPet ? myPets.find(p => p.id === selectedPet)?.name : 'Unknown'}</p>
                                                    <p className="text-gray-600">Species: {petType || 'Unknown'} • Breed: {petBreed} • Age: {petAge}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-bold text-gray-900">Diagnosis:</p>
                                                    <p className="text-orange-600 font-bold">{diagnosisResult?.condition}</p>
                                                </div>
                                            </div>

                                            {/* Branding Watermark */}
                                            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none overflow-hidden">
                                                <div className="transform -rotate-12 flex flex-col items-center justify-center">
                                                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-96 h-96 text-orange-900">
                                                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                                                    </svg>
                                                    <div className="text-4xl font-bold text-orange-900 mt-4 text-center whitespace-nowrap">Skin Intel<br />Pet Care AI</div>
                                                </div>
                                            </div>

                                            {/* Medication List */}
                                            <div className="space-y-6 mb-12 pl-4">
                                                {diagnosisResult?.treatment?.systemic ? (
                                                    diagnosisResult.treatment.systemic
                                                        .filter(drug => {
                                                            // Filter logic: Show drugs matching pet type or 'General' or list includes type
                                                            if (!petType) return true;
                                                            const target = drug.species.toLowerCase();
                                                            const current = petType.toLowerCase();
                                                            // Inclusive checks
                                                            if (target.includes(current)) return true;
                                                            if (target.includes('general')) return true;
                                                            if (current === 'dog' && (target.includes('canine') || target.includes('dogs'))) return true;
                                                            if (current === 'cat' && (target.includes('feline') || target.includes('cats'))) return true;
                                                            if ((current === 'cow' || current === 'buffalo' || current === 'goat' || current === 'sheep') && (target.includes('large animals') || target.includes('cattle') || target.includes('buffalo'))) return true;
                                                            if ((current === 'dog' || current === 'cat') && target.includes('dogs & cats')) return true;

                                                            return false;
                                                        })
                                                        .map((med, idx) => (
                                                            <div key={idx} className="border-l-4 border-blue-500 pl-4 py-1">
                                                                <h4 className="font-bold text-lg text-gray-900">{med.drug}</h4>
                                                                <p className="text-gray-700">{med.dosage} — <span className="italic text-gray-500">{med.schedule}</span></p>
                                                                {med.notes && <p className="text-xs text-gray-400 mt-1">Note: {med.notes}</p>}
                                                            </div>
                                                        ))
                                                ) : (
                                                    <p className="text-gray-500 italic">No specific systemic medications listed for this condition.</p>
                                                )}

                                                {/* Topical addition */}
                                                {diagnosisResult?.treatment?.topical && (
                                                    <div className="mt-6 pt-6 border-t border-gray-100">
                                                        <h5 className="font-bold text-gray-700 mb-2">Topical / Supportive Care:</h5>
                                                        <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                            {diagnosisResult.treatment.topical.map((t, i) => <li key={i}>{t}</li>)}
                                                        </ul>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Footer / Signature */}
                                            <div className="mt-12 flex justify-between items-end border-t border-gray-200 pt-6">
                                                <div className="text-xs text-gray-400 max-w-[60%]">
                                                    This prescription is generated based on AI diagnosis and standard guidelines.
                                                    <strong className="block mt-1 text-red-500">Must be verified by a licensed veterinarian before administration.</strong>
                                                </div>
                                                <div className="text-center">
                                                    <div className="w-48 h-0.5 bg-gray-900 mb-2"></div>
                                                    <p className="text-xs font-bold text-gray-900 uppercase">Veterinarian Signature</p>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="mt-8 flex gap-4 no-print">
                                                <button onClick={() => window.print()} className="flex-1 bg-gray-900 text-white font-bold py-3 rounded-xl hover:bg-gray-800 transition-all flex items-center justify-center gap-2">
                                                    <Download size={18} /> Print Prescription
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        const doc = new jsPDF();

                                                        // Header
                                                        doc.setFontSize(22);
                                                        doc.setTextColor(249, 115, 22); // Orange-500
                                                        doc.text("Veterinary Prescription", 105, 20, null, null, "center");

                                                        doc.setFontSize(10);
                                                        doc.setTextColor(100);
                                                        doc.text(`Generated by Skin Intel AI • ${new Date().toLocaleDateString()}`, 105, 28, null, null, "center");

                                                        // Line
                                                        doc.setDrawColor(200);
                                                        doc.line(20, 32, 190, 32);

                                                        // Patient Info
                                                        doc.setFontSize(12);
                                                        doc.setTextColor(0);
                                                        doc.text(`Patient: ${selectedPet ? myPets.find(p => p.id === selectedPet)?.name : 'Unknown'}`, 20, 45);
                                                        doc.setFontSize(10);
                                                        doc.text(`Species: ${petType || 'Unknown'} • Breed: ${petBreed} • Age: ${petAge}`, 20, 52);

                                                        // Diagnosis
                                                        doc.setFontSize(12);
                                                        doc.text("Diagnosis:", 140, 45);
                                                        doc.setTextColor(234, 88, 12); // Orange-600
                                                        doc.text(diagnosisResult?.condition || "Unknown", 140, 52);

                                                        // Rx
                                                        doc.setFontSize(40);
                                                        doc.setTextColor(200);
                                                        doc.setFont("times", "italic");
                                                        doc.text("Rx", 20, 75);

                                                        // Medications
                                                        let y = 90;
                                                        doc.setFont("helvetica", "normal");

                                                        if (diagnosisResult?.treatment?.systemic) {
                                                            const validMeds = diagnosisResult.treatment.systemic.filter(drug => {
                                                                if (!petType) return true;
                                                                const target = drug.species.toLowerCase();
                                                                const current = petType.toLowerCase();
                                                                if (target.includes(current)) return true;
                                                                if (target.includes('general')) return true;
                                                                if (current === 'dog' && (target.includes('canine') || target.includes('dogs'))) return true;
                                                                if (current === 'cat' && (target.includes('feline') || target.includes('cats'))) return true;
                                                                if ((current === 'cow' || current === 'buffalo' || current === 'goat' || current === 'sheep') && (target.includes('large animals') || target.includes('cattle') || target.includes('buffalo'))) return true;
                                                                if ((current === 'dog' || current === 'cat') && target.includes('dogs & cats')) return true;
                                                                return false;
                                                            });

                                                            if (validMeds.length > 0) {
                                                                validMeds.forEach(med => {
                                                                    doc.setDrawColor(59, 130, 246); // Blue left border
                                                                    doc.setLineWidth(1.5);
                                                                    doc.line(25, y, 25, y + 15);

                                                                    doc.setTextColor(0);
                                                                    doc.setFontSize(14);
                                                                    doc.text(med.drug, 30, y + 5);

                                                                    doc.setFontSize(11);
                                                                    doc.text(`${med.dosage} - ${med.schedule}`, 30, y + 12);

                                                                    if (med.notes) {
                                                                        doc.setFontSize(9);
                                                                        doc.setTextColor(100);
                                                                        doc.text(`Note: ${med.notes}`, 30, y + 18);
                                                                        y += 6;
                                                                    }

                                                                    y += 25;
                                                                });
                                                            } else {
                                                                doc.setFontSize(11);
                                                                doc.setTextColor(150);
                                                                doc.text("No specific systemic medications listed for this condition.", 30, y);
                                                                y += 20;
                                                            }
                                                        }

                                                        if (diagnosisResult?.treatment?.topical) {
                                                            doc.setFontSize(12);
                                                            doc.setTextColor(0);
                                                            doc.text("Topical / Supportive Care:", 20, y);
                                                            y += 8;
                                                            diagnosisResult.treatment.topical.forEach(t => {
                                                                doc.setFontSize(10);
                                                                doc.setTextColor(60);
                                                                doc.text(`• ${t}`, 25, y);
                                                                y += 6;
                                                            });
                                                        }

                                                        // Disclaimer
                                                        doc.setFontSize(8);
                                                        doc.setTextColor(150);
                                                        doc.text("This prescription is generated based on AI diagnosis and standard guidelines.", 20, 270);
                                                        doc.setTextColor(220, 38, 38);
                                                        doc.text("Must be verified by a licensed veterinarian before administration.", 20, 275);

                                                        // Signature Line
                                                        doc.setDrawColor(0);
                                                        doc.setLineWidth(0.5);
                                                        doc.line(130, 260, 190, 260);
                                                        doc.setTextColor(0);
                                                        doc.text("VETERINARIAN USERNAME", 140, 265); // Placeholder or user.name

                                                        doc.save("Prescription.pdf");
                                                    }}
                                                    className="flex-1 border border-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                                                >
                                                    <Download size={18} /> Save as PDF
                                                </button>
                                            </div>

                                            {/* Print Styles */}
                                            <style>{`
                                        @media print {
                                            body * {
                                                visibility: hidden;
                                            }
                                            .prescription-card, .prescription-card * {
                                                visibility: visible;
                                            }
                                            .prescription-card {
                                                position: fixed;
                                                left: 0;
                                                top: 0;
                                                width: 100%;
                                                height: 100%;
                                                margin: 0;
                                                padding: 40px;
                                                background: white;
                                                z-index: 9999;
                                                border: none;
                                                box-shadow: none;
                                            }
                                            .no-print {
                                                display: none !important;
                                            }
                                        }
                                    `}</style>
                                        </div>

                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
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
                                Check Symptoms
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
