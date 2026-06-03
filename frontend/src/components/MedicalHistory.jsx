import React, { useState } from 'react';
import { ArrowLeft, Search, Filter, Video, MapPin, Eye, FileText, Download, AlertCircle, Trash2, X, FileDown, Star } from 'lucide-react';
import { translations } from '../utils/translations';
import DiagnosisReportModal from './DiagnosisReportModal';
import ConsultationReportModal from './ConsultationReportModal';
import { generateDiagnosisPDF, generateConsultationPDF } from '../utils/generatePdf';
import { diseaseData } from '../utils/diseaseData';
import { deleteDiagnosis } from '../utils/api';
import ReviewModal from './ReviewModal';
import jsPDF from 'jspdf';

const MedicalHistory = ({ onBack, language = 'en', diagnoses: propsNodes = [], appointments: propsApts = [] }) => {
    const t = translations[language];
    const text = t.medicalHistory || {};
    const [activeTab, setActiveTab] = useState('consultation');
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [reviewTarget, setReviewTarget] = useState(null);
    const [reviewedIds, setReviewedIds] = useState(new Set());

    const tabs = [
        { id: 'ai', label: text.tabs?.ai || 'AI Diagnosis History' },
        { id: 'consultation', label: text.tabs?.consultation || 'Consultation History' },
        { id: 'prescription', label: text.tabs?.prescription || 'Prescription' }
    ];

    const consultations = (propsApts || []).filter(a => a.status === 'completed').map(apt => ({
        id: apt.id,
        session_id: apt.session_id || null,
        type: apt.type || 'Video Consultation',
        date: apt.date,
        petName: apt.pet_name || apt.petName,
        pet_name: apt.pet_name || apt.petName,
        pet_owner: apt.pet_owner || apt.user_full_name,
        pet_type: apt.pet_type || apt.petType,
        pet_breed: apt.pet_breed || apt.petBreed || apt.breed || (apt.pet && apt.pet.breed) || 'N/A',
        pet_age: apt.pet_age || apt.petAge || apt.age || (apt.pet && apt.pet.age) || 'N/A',
        pet_gender: apt.pet_gender || apt.petGender || apt.gender || (apt.pet && apt.pet.gender) || 'N/A',
        vetName: apt.vet_name || apt.vetName,
        vet_name: apt.vet_name || apt.vetName,
        vet_full_name: apt.vet_full_name,
        vet_email: apt.vet_email || apt.vetEmail,
        vet_phone: apt.vet_phone,
        vet_specialization: apt.vet_specialization,
        status: apt.status,
        price: apt.price || (apt.total_amount ? `PKR ${apt.total_amount}` : 'PKR 0'),
        notes: apt.prescription_diagnosis || apt.condition || 'No initial condition/diagnosis provided.',
        condition: apt.condition,
        hasReview: apt.has_review,
        prescription_diagnosis: apt.prescription_diagnosis,
        prescription_medications: apt.prescription_medications,
        prescription_notes: apt.prescription_notes,
        prescription_date: apt.prescription_date,
        prescription: apt.prescription_medications && apt.prescription_medications.length > 0 
            ? apt.prescription_medications.map(m => `${m.name} (${m.dosage})`).join(', ') 
            : 'No Prescription Given'
    })).reverse();


    const [localDiagnoses, setLocalDiagnoses] = useState(
        (propsNodes || []).map((d, index) => ({
            id: d.id || index,
            diagnosis_id: d.diagnosis_id || null,
            condition: d.predicted_disease || 'Unknown Condition',
            date: d.date,
            confidence: d.confidence + '%',
            confidenceLevel: d.confidence > 85 ? 'High' : 'Medium',
            treatment: 'Please consult a veterinarian for a treatment plan.',
            image: d.image,
            petName: d.pet_name,
            symptoms: d.symptoms || 'No symptoms recorded'
        }))
    );

    const [deletingDiagnosisId, setDeletingDiagnosisId] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const diagnoses = localDiagnoses;

    const prescriptions = (propsApts || []).filter(a => a.prescription_date).map(apt => ({
        id: apt.id,
        medication: apt.prescription_medications && apt.prescription_medications.length > 0 
            ? apt.prescription_medications.map(m=>m.name).join(', ') 
            : 'Consultation Prescription',
        date: apt.prescription_date,
        prescribedBy: apt.vet_name || apt.vetName,
        petName: apt.pet_name || apt.petName,
        dosage: apt.prescription_medications && apt.prescription_medications.length > 0 
            ? apt.prescription_medications[0].dosage 
            : 'N/A',
        duration: apt.prescription_medications && apt.prescription_medications.length > 0 
            ? apt.prescription_medications[0].duration 
            : 'N/A',
        instructions: apt.prescription_notes || 'No specific instructions.',
        refills: '0 Refills Available',
        status: apt.status === 'completed' ? 'active' : 'completed'
    })).reverse();

    const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
    const [selectedConsultation, setSelectedConsultation] = useState(null);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [isConsultationModalOpen, setIsConsultationModalOpen] = useState(false);

    const handleDeleteDiagnosis = async () => {
        if (!deletingDiagnosisId) return;
        setIsDeleting(true);
        try {
            await deleteDiagnosis(deletingDiagnosisId);
        } catch (err) {
            console.warn('Backend delete failed, removing locally:', err);
        } finally {
            setLocalDiagnoses(prev => prev.filter(d => d.id !== deletingDiagnosisId));
            setDeletingDiagnosisId(null);
            setIsDeleting(false);
        }
    };

    const handleViewDetails = (item, type) => {
        if (type === 'diagnosis') {
            handleViewAIDiagnosis(item);
            return;
        }
        
        if (type === 'consultation') {
            setSelectedConsultation(item);
            setIsConsultationModalOpen(true);
            return;
        }

        const detailWindow = window.open('', '_blank');
        // ... (rest for prescription if needed, but consultation is handled by modal now)
    };

    const handleViewAIDiagnosis = (diagnosis) => {
        let diseaseKey = diagnosis.condition?.toLowerCase();
        if (diseaseKey === 'mange') {
            diseaseKey = 'sarcoptic mange';
        }
        const fullData = diseaseData[diseaseKey] || {};
        const enrichedDiagnosis = {
            ...diagnosis,
            ...fullData,
            condition: diseaseKey === 'sarcoptic mange' ? 'Sarcoptic Mange' : diagnosis.condition,
            symptoms: fullData.symptoms || diagnosis.symptoms,
            treatment: fullData.treatment || diagnosis.treatment,
            precautions: fullData.precautions
        };
        setSelectedDiagnosis(enrichedDiagnosis);
        setIsReportModalOpen(true);
    };

    const handleViewPrescription = (prescription) => {
        const prescWindow = window.open('', '_blank');
        const content = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Prescription - ${prescription.medication}</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; background: #f9fafb; }
                    .header { background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: white; padding: 30px; border-radius: 12px; margin-bottom: 30px; position: relative; }
                    .rx-symbol { position: absolute; top: 20px; right: 30px; font-size: 48px; opacity: 0.3; }
                    .content { background: white; padding: 30px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
                    .info-row { display: flex; justify-content: space-between; padding: 15px 0; border-bottom: 1px solid #e5e7eb; }
                    .label { font-weight: bold; color: #374151; }
                    .value { color: #6b7280; }
                    .medication-name { font-size: 24px; font-weight: bold; color: #111827; margin-bottom: 10px; }
                    .status-badge { display: inline-block; padding: 6px 12px; border-radius: 6px; font-weight: bold; font-size: 12px; text-transform: uppercase; }
                    .active { background: #10b981; color: white; }
                    .completed { background: #6b7280; color: white; }
                    .instructions-box { background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b; }
                    button { background: #f97316; color: white; border: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; cursor: pointer; margin-top: 20px; margin-right: 10px; }
                    button:hover { background: #ea580c; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="rx-symbol">℞</div>
                    <h1>Prescription</h1>
                    <p>Skin Intel PetCare AI</p>
                </div>
                <div class="content">
                    <div class="medication-name">${prescription.medication}</div>
                    <span class="status-badge ${prescription.status}">${prescription.status}</span>
                    <div class="info-row"><span class="label">Date Prescribed:</span><span class="value">${prescription.date}</span></div>
                    <div class="info-row"><span class="label">Prescribed By:</span><span class="value">${prescription.prescribedBy}</span></div>
                    <div class="info-row"><span class="label">Pet:</span><span class="value">${prescription.petName}</span></div>
                    <div class="info-row"><span class="label">Dosage:</span><span class="value">${prescription.dosage}</span></div>
                    <div class="info-row"><span class="label">Duration:</span><span class="value">${prescription.duration}</span></div>
                    <div class="info-row"><span class="label">Refills:</span><span class="value">${prescription.refills}</span></div>
                    <div class="instructions-box">
                        <h3 style="margin-top: 0; color: #92400e;">Instructions:</h3>
                        <p style="margin: 0; color: #78350f; line-height: 1.6;">${prescription.instructions}</p>
                    </div>
                    <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #e5e7eb; color: #6b7280; font-size: 14px;">
                        <p><strong>Important:</strong> Follow the prescribed dosage and duration. Consult your veterinarian if you notice any adverse reactions.</p>
                    </div>
                    <button onclick="window.close()">Close</button>
                    <button onclick="window.print()">Print</button>
                </div>
            </body>
            </html>
        `;
        prescWindow.document.write(content);
        prescWindow.document.close();
    };

    const handleDownloadReport = (item, type = 'diagnosis') => {
        if (type === 'diagnosis') {
            let diseaseKey = item.condition?.toLowerCase();
            if (diseaseKey === 'mange') {
                diseaseKey = 'sarcoptic mange';
            }
            const fullData = diseaseData[diseaseKey] || {};
            const enrichedDiagnosis = {
                ...item,
                ...fullData,
                condition: diseaseKey === 'sarcoptic mange' ? 'Sarcoptic Mange' : item.condition,
                symptoms: fullData.symptoms || item.symptoms,
                treatment: fullData.treatment || item.treatment,
                precautions: fullData.precautions
            };
            const petInfo = { name: item.petName };
            generateDiagnosisPDF(enrichedDiagnosis, petInfo);
        } else if (type === 'consultation') {
            generateConsultationPDF(item);
        }
    };

    const handleDownloadAllHistory = () => {
        if (diagnoses.length === 0) return;
        const doc = new jsPDF();
        let y = 20;
        doc.setFontSize(20);
        doc.setTextColor(234, 88, 12);
        doc.text('AI Diagnosis History Report', 105, y, null, null, 'center');
        y += 8;
        doc.setFontSize(10);
        doc.setTextColor(120);
        doc.text(`Generated by Skin Intel AI  •  ${new Date().toLocaleDateString()}`, 105, y, null, null, 'center');
        y += 4;
        doc.setDrawColor(234, 88, 12);
        doc.setLineWidth(0.5);
        doc.line(20, y, 190, y);
        y += 10;
        diagnoses.forEach((diagnosis, idx) => {
            if (y > 250) { doc.addPage(); y = 20; }
            doc.setFontSize(13);
            doc.setTextColor(30);
            doc.setFont('helvetica', 'bold');
            doc.text(`${idx + 1}. ${diagnosis.condition}`, 20, y);
            y += 7;
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(80);
            doc.text(`Pet: ${diagnosis.petName}   |   Date: ${diagnosis.date}   |   Confidence: ${diagnosis.confidence} (${diagnosis.confidenceLevel})`, 22, y);
            y += 6;
            if (diagnosis.symptoms && diagnosis.symptoms !== 'No symptoms recorded') {
                const symLines = doc.splitTextToSize(`Symptoms: ${diagnosis.symptoms}`, 168);
                doc.setTextColor(100);
                doc.text(symLines, 22, y);
                y += symLines.length * 5 + 2;
            }
            const diseaseKey = diagnosis.condition?.toLowerCase();
            const fullData = diseaseData[diseaseKey] || {};
            if (fullData.treatment?.topical) {
                if (y > 260) { doc.addPage(); y = 20; }
                doc.setTextColor(30, 100, 180);
                doc.text('Treatment (Topical):', 22, y);
                y += 5;
                doc.setTextColor(80);
                fullData.treatment.topical.slice(0, 2).forEach(step => {
                    if (y > 270) { doc.addPage(); y = 20; }
                    const lines = doc.splitTextToSize(`• ${step}`, 165);
                    doc.text(lines, 26, y);
                    y += lines.length * 5;
                });
            }
            y += 3;
            doc.setDrawColor(220);
            doc.setLineWidth(0.3);
            if (y < 270) {
                doc.line(20, y, 190, y);
                y += 8;
            }
        });
        doc.setFontSize(8);
        doc.setTextColor(160);
        doc.text('This report is AI-generated. Please consult a licensed veterinarian for medical advice.', 105, 285, null, null, 'center');
        doc.save(`Diagnosis_History_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    return (
        <div className={`min-h-screen bg-[#FFF7ED] ${language === 'ur' ? 'font-noto-nastaliq text-right' : ''}`}>
            {/* Header */}
            <div className="bg-white px-8 py-4 flex items-center justify-between shadow-sm border-b border-gray-100">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-colors">
                        <ArrowLeft size={16} />
                        {text.backToDashboard}
                    </button>
                    <h1 className="text-xl font-bold text-gray-900">{text.title}</h1>
                </div>

                <div className="flex gap-3">
                    {activeTab === 'ai' && diagnoses.length > 0 && (
                        <button
                            onClick={handleDownloadAllHistory}
                            className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-bold transition-colors shadow-sm hover:shadow-md"
                        >
                            <FileDown size={16} />
                            {text.downloadAll || 'Download All History'}
                        </button>
                    )}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="text"
                            placeholder={text.searchPlaceholder || "Search for History"}
                            className="pl-10 pr-4 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-1 focus:ring-orange-500 w-64"
                        />
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="max-w-7xl mx-auto px-4 py-6">
                <div className="bg-gray-200 p-1 rounded-xl flex mb-8 max-w-4xl mx-auto">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex-1 py-2 text-center font-bold text-sm rounded-lg transition-all ${activeTab === tab.id
                                ? 'bg-white text-gray-900 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="max-w-5xl mx-auto space-y-6">
                    {activeTab === 'consultation' && consultations.length === 0 && (
                        <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 text-center">
                            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="w-8 h-8 text-orange-500" />
                            </div>
                            <p className="text-gray-500 font-medium mb-1">No Consultation History Yet</p>
                            <p className="text-sm text-gray-400">Completed consultations with veterinarians will appear here.</p>
                        </div>
                    )}

                    {activeTab === 'consultation' && consultations.map(apt => (
                        <div key={apt.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-6">
                                <div className="flex gap-4">
                                    <div className="w-16 h-16 bg-orange-50 rounded-xl flex items-center justify-center text-orange-500">
                                        {apt.type.includes('Video') ? <Video size={32} /> : <MapPin size={32} />}
                                    </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-900">{apt.type}</h3>
                            <p className="text-gray-500">{apt.date}</p>
                            <p className="text-gray-500">Pet: {apt.petName} • Vet: {apt.vetName}</p>
                            {apt.session_id && (
                                <div className="mt-2 flex items-center gap-2">
                                    <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Session ID:</span>
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(apt.session_id);
                                            alert('Session ID copied! You can paste it when filing a complaint.');
                                        }}
                                        title="Click to copy"
                                        className="font-mono text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200 px-2.5 py-0.5 rounded-lg hover:bg-orange-100 transition-colors cursor-pointer flex items-center gap-1"
                                    >
                                        {apt.session_id}
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <rect x="9" y="9" width="13" height="13" rx="2"/>
                                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>
                                </div>
                                <div className="text-right">
                                    <div className="bg-green-500 text-white px-6 py-2 rounded-lg font-bold uppercase text-sm mb-2 text-center">
                                        {text.completed || 'Completed'}
                                    </div>
                                    <div className="text-2xl font-bold text-gray-900">{apt.price}</div>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-4">
                                <button
                                    onClick={() => handleViewDetails(apt, 'consultation')}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-gray-700 transition-colors"
                                >
                                    <Eye size={18} />
                                    {text.viewDetails}
                                </button>
                                <button
                                    onClick={() => handleDownloadReport(apt, 'consultation')}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-gray-700 transition-colors"
                                >
                                    <Download size={18} />
                                    {text.download || 'Download Report'}
                                </button>
                                
                                {/* Review Section: Show Submitted if reviewedIds has it OR apt.hasReview from backend is true */}
                                {(reviewedIds.has(apt.id) || apt.hasReview) ? (
                                    <span className="flex items-center gap-2 px-6 py-2.5 bg-green-50 text-green-600 rounded-xl font-bold border border-green-200 text-sm">
                                        <Star size={16} className="fill-green-500 text-green-500" />
                                        Review Submitted
                                    </span>
                                ) : (
                                    <button
                                        onClick={() => {
                                            setReviewTarget(apt);
                                            setIsReviewModalOpen(true);
                                        }}
                                        className="flex items-center gap-2 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold transition-all shadow-md hover:shadow-lg"
                                    >
                                        <Star size={18} className="fill-white" />
                                        Leave a Review
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}

                    {activeTab === 'ai' && diagnoses.length === 0 && (
                        <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 text-center">
                            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="w-8 h-8 text-orange-500" />
                            </div>
                            <p className="text-gray-500 font-medium mb-1">{text.noDiagnoses || 'No AI Diagnosis Records'}</p>
                            <p className="text-sm text-gray-400">{text.noDiagnosesHelp || 'Upload a pet image to run AI diagnosis.'}</p>
                        </div>
                    )}

                    {activeTab === 'ai' && diagnoses.map(diagnosis => (
                        <div key={diagnosis.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex gap-4">
                                    <img src={diagnosis.image} className="w-24 h-24 rounded-xl object-cover" alt="Diagnosis" />
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900">{diagnosis.condition}</h3>
                                    <p className="text-gray-500 mb-2">{diagnosis.date}</p>
                                    <p className="text-gray-600 text-sm">Pet: {diagnosis.petName}</p>
                                    {diagnosis.diagnosis_id && (
                                        <div className="mt-2 flex items-center gap-2">
                                            <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Diagnosis ID:</span>
                                            <button
                                                onClick={() => {
                                                    navigator.clipboard.writeText(diagnosis.diagnosis_id);
                                                    alert('Diagnosis ID copied! You can paste it when filing a complaint.');
                                                }}
                                                title="Click to copy"
                                                className="font-mono text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200 px-2.5 py-0.5 rounded-lg hover:bg-orange-100 transition-colors cursor-pointer flex items-center gap-1"
                                            >
                                                {diagnosis.diagnosis_id}
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                                </svg>
                                            </button>
                                        </div>
                                    )}
                                    <p className="text-gray-800 mt-2">{diagnosis.treatment}</p>
                                </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="bg-gray-200 px-3 py-1 rounded text-sm font-medium">Confidence {diagnosis.confidence}</span>
                                    <span className={`px-4 py-1 rounded text-white font-bold uppercase text-sm ${diagnosis.confidenceLevel === 'High' ? 'bg-red-600' : 'bg-orange-500'
                                        }`}>
                                        {diagnosis.confidenceLevel}
                                    </span>
                                </div>
                            </div>

                            <div className="flex gap-4 mt-6">
                                <button
                                    onClick={() => handleViewDetails(diagnosis, 'diagnosis')}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Eye size={18} />
                                    {text.viewDetails}
                                </button>
                                <button
                                    onClick={() => handleDownloadReport(diagnosis)}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Download size={18} />
                                    {text.download}
                                </button>
                                <button
                                    onClick={() => setDeletingDiagnosisId(diagnosis.id)}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-red-50 hover:bg-red-100 rounded-lg font-bold text-red-600 transition-colors border border-red-100 hover:border-red-200 ml-auto"
                                >
                                    <Trash2 size={18} />
                                    {text.deleteRecord || 'Delete'}
                                </button>
                            </div>
                        </div>
                    ))}

                    {activeTab === 'prescription' && prescriptions.map(prescription => (
                        <div key={prescription.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex gap-4">
                                    <div className="w-16 h-16 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 text-3xl font-bold">
                                        ℞
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">{prescription.medication}</h3>
                                        <p className="text-gray-500 mb-2">{prescription.date}</p>
                                        <p className="text-gray-600 text-sm">Pet: {prescription.petName} • Prescribed by: {prescription.prescribedBy}</p>
                                        <div className="mt-2">
                                            <p className="text-gray-700"><span className="font-semibold">Dosage:</span> {prescription.dosage}</p>
                                            <p className="text-gray-700"><span className="font-semibold">Duration:</span> {prescription.duration}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <span className={`px-4 py-1 rounded-full text-white font-bold uppercase text-xs ${prescription.status === 'active' ? 'bg-green-500' : 'bg-gray-500'
                                        }`}>
                                        {prescription.status}
                                    </span>
                                    <span className="text-sm text-gray-500">{prescription.refills}</span>
                                </div>
                            </div>

                            <div className="bg-yellow-50 p-3 rounded-lg mb-4 border border-yellow-100">
                                <p className="text-sm text-gray-700"><span className="font-semibold">Instructions:</span> {prescription.instructions}</p>
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => handleViewPrescription(prescription)}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Eye size={18} />
                                    {text.viewDetails}
                                </button>
                                <button
                                    onClick={() => handleViewPrescription(prescription)}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Download size={18} />
                                    {text.download}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <DiagnosisReportModal
                isOpen={isReportModalOpen}
                onClose={() => setIsReportModalOpen(false)}
                diagnosis={selectedDiagnosis}
                onDownload={() => handleDownloadReport(selectedDiagnosis, 'diagnosis')}
            />

            <ConsultationReportModal
                isOpen={isConsultationModalOpen}
                onClose={() => setIsConsultationModalOpen(false)}
                appointment={selectedConsultation}
                onDownload={() => handleDownloadReport(selectedConsultation, 'consultation')}
            />

            {reviewTarget && (
                <ReviewModal
                    isOpen={isReviewModalOpen}
                    onClose={() => {
                        setIsReviewModalOpen(false);
                        setReviewTarget(null);
                    }}
                    vetEmail={reviewTarget.vetEmail}
                    vetName={reviewTarget.vetName}
                    appointmentId={reviewTarget.id}
                    onReviewSubmitted={() => {
                        setReviewedIds(prev => new Set([...prev, reviewTarget.id]));
                        setIsReviewModalOpen(false);
                        setReviewTarget(null);
                        alert("Thank you for your feedback!");
                    }}
                />
            )}

            {deletingDiagnosisId !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
                        <div className="text-center">
                            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Trash2 className="w-8 h-8 text-red-600" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                                {text.deleteConfirmTitle || 'Delete Record?'}
                            </h3>
                            <p className="text-gray-500 text-sm mb-6">
                                {text.deleteConfirmMsg || 'This will permanently remove this AI diagnosis record. This action cannot be undone.'}
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={handleDeleteDiagnosis}
                                    disabled={isDeleting}
                                    className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                                >
                                    {isDeleting ? (
                                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <Trash2 size={16} />
                                    )}
                                    {isDeleting
                                        ? (text.deleting || 'Deleting...')
                                        : (text.deleteConfirm || 'Yes, Delete')}
                                </button>
                                <button
                                    onClick={() => setDeletingDiagnosisId(null)}
                                    disabled={isDeleting}
                                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3 rounded-xl transition-all duration-200"
                                >
                                    {text.cancel || 'Cancel'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MedicalHistory;
