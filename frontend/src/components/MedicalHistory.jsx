import React, { useState } from 'react';
import { ArrowLeft, Search, Filter, Video, MapPin, Eye, FileText, Download, AlertCircle } from 'lucide-react';
import { translations } from '../utils/translations';
import DiagnosisReportModal from './DiagnosisReportModal';
import { generateDiagnosisPDF } from '../utils/generatePdf';
import { diseaseData } from '../utils/diseaseData';

const MedicalHistory = ({ onBack, language = 'en', diagnoses: propsNodes = [] }) => {
    const t = translations[language];
    const text = t.medicalHistory || {};
    const [activeTab, setActiveTab] = useState('consultation');

    const tabs = [
        { id: 'ai', label: text.tabs?.ai || 'AI Diagnosis History' },
        { id: 'consultation', label: text.tabs?.consultation || 'Consultation History' },
        { id: 'prescription', label: text.tabs?.prescription || 'Prescription' }
    ];

    const consultations = [
        {
            id: 1,
            type: 'Video Consultation',
            date: '2/1/2024 at 10:00:00 AM',
            petId: 1,
            petName: 'Buddy',
            vetName: 'Dr. Sarah Johnson',
            status: 'completed',
            price: '$75',
            notes: 'Regular checkup. Pet is healthy. Recommended annual vaccination.',
            prescription: 'Multivitamin supplements - 1 tablet daily for 30 days'
        },
        {
            id: 2,
            type: 'In-Person Visit',
            date: '2/5/2024 at 02:30:00 PM',
            petId: 2,
            petName: 'Luna',
            vetName: 'Dr. Michael Chen',
            status: 'pending',
            price: '$125',
            notes: 'Pending consultation',
            prescription: 'N/A'
        }
    ];

    const diagnoses = (propsNodes || []).map((d, index) => ({
        id: d.id || index,
        condition: d.predicted_disease || 'Unknown Condition',
        date: d.date,
        confidence: d.confidence + '%',
        confidenceLevel: d.confidence > 85 ? 'High' : 'Medium',
        treatment: 'Please consult a veterinarian for a treatment plan.',
        image: d.image,
        petName: d.pet_name,
        symptoms: d.symptoms || 'No symptoms recorded'
    }));

    const prescriptions = [
        {
            id: 1,
            medication: 'Antifungal Cream (Clotrimazole)',
            date: '2/1/2024',
            prescribedBy: 'Dr. Sarah Johnson',
            petName: 'Buddy',
            dosage: 'Apply twice daily',
            duration: '7-10 days',
            instructions: 'Apply thin layer to affected area. Keep area clean and dry. Avoid licking.',
            refills: '2 refills available',
            status: 'active'
        },
        {
            id: 2,
            medication: 'Multivitamin Supplements',
            date: '2/1/2024',
            prescribedBy: 'Dr. Sarah Johnson',
            petName: 'Buddy',
            dosage: '1 tablet daily',
            duration: '30 days',
            instructions: 'Give with food. Ensure adequate water intake.',
            refills: '3 refills available',
            status: 'active'
        },
        {
            id: 3,
            medication: 'Antibiotic (Amoxicillin)',
            date: '1/20/2024',
            prescribedBy: 'Dr. Michael Chen',
            petName: 'Luna',
            dosage: '250mg twice daily',
            duration: '14 days',
            instructions: 'Complete full course even if symptoms improve. Give with food.',
            refills: 'No refills',
            status: 'completed'
        }
    ];

    const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);

    const handleViewDetails = (item, type) => {
        if (type === 'diagnosis') {
            handleViewAIDiagnosis(item);
            return;
        }

        const detailWindow = window.open('', '_blank');
        const content = type === 'consultation' ? `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Consultation Details - ${item.type}</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; background: #f9fafb; }
                    .header { background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); color: white; padding: 30px; border-radius: 12px; margin-bottom: 30px; }
                    .content { background: white; padding: 30px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
                    .info-row { display: flex; justify-content: space-between; padding: 15px 0; border-bottom: 1px solid #e5e7eb; }
                    .label { font-weight: bold; color: #374151; }
                    .value { color: #6b7280; }
                    button { background: #f97316; color: white; border: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; cursor: pointer; margin-top: 20px; }
                    button:hover { background: #ea580c; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Consultation Details</h1>
                    <p>Skin Intel PetCare AI</p>
                </div>
                <div class="content">
                    <div class="info-row"><span class="label">Type:</span><span class="value">${item.type}</span></div>
                    <div class="info-row"><span class="label">Date:</span><span class="value">${item.date}</span></div>
                    <div class="info-row"><span class="label">Pet:</span><span class="value">${item.petName}</span></div>
                    <div class="info-row"><span class="label">Veterinarian:</span><span class="value">${item.vetName}</span></div>
                    <div class="info-row"><span class="label">Status:</span><span class="value">${item.status}</span></div>
                    <div class="info-row"><span class="label">Price:</span><span class="value">${item.price}</span></div>
                    <div class="info-row"><span class="label">Notes:</span><span class="value">${item.notes}</span></div>
                    <div class="info-row"><span class="label">Prescription:</span><span class="value">${item.prescription}</span></div>
                    <button onclick="window.close()">Close</button>
                    <button onclick="window.print()">Print</button>
                </div>
            </body>
            </html>
        ` : ''; // Fallback, though diagnosis is handled above
        
        if (content) {
            detailWindow.document.write(content);
            detailWindow.document.close();
        }
    };

    const handleViewAIDiagnosis = (diagnosis) => {
        // Enforce lowercase for key matching
        let diseaseKey = diagnosis.condition?.toLowerCase();

        // Legacy Support: Map "mange" to "sarcoptic mange" so we show a full report
        // (New diagnoses are already saved as "sarcoptic mange" by backend)
        if (diseaseKey === 'mange') {
            diseaseKey = 'sarcoptic mange';
        }

        const fullData = diseaseData[diseaseKey] || {};
        
        const enrichedDiagnosis = {
            ...diagnosis,
            ...fullData,
            // Override display condition if we remapped it, or keep original? 
            // Better to show the detailed name in the report.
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

    const handleDownloadReport = (diagnosis) => {
        let diseaseKey = diagnosis.condition?.toLowerCase();

        // Legacy Support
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
        
        const petInfo = { name: diagnosis.petName }; 
        generateDiagnosisPDF(enrichedDiagnosis, petInfo);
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
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                        <input
                            type="text"
                            placeholder={text.searchPlaceholder || "Search for History"}
                            className="pl-10 pr-4 py-2 bg-gray-100 border-none rounded-lg text-sm focus:ring-1 focus:ring-orange-500 w-64"
                        />
                    </div>
                    <button className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-200">
                        <Filter size={16} />
                        {text.filterAll || "All Time"}
                    </button>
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
                                    </div>
                                </div>
                                <div className="text-right">
                                    {apt.status === 'completed' ? (
                                        <div className="bg-green-500 text-white px-6 py-2 rounded-lg font-bold uppercase text-sm mb-2 text-center">
                                            {text.completed}
                                        </div>
                                    ) : (
                                        <div className="bg-gray-500 text-white px-6 py-2 rounded-lg font-bold uppercase text-sm mb-2 text-center">
                                            {text.pending}
                                        </div>
                                    )}
                                    <div className="text-2xl font-bold text-gray-900">{apt.price}</div>
                                </div>
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => handleViewDetails(apt, 'consultation')}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Eye size={18} />
                                    {text.viewDetails}
                                </button>
                                <button
                                    onClick={() => handleViewDetails(apt, 'consultation')}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <FileText size={18} />
                                    {text.viewPrescription}
                                </button>

                            </div>
                        </div>
                    ))}

                    {activeTab === 'ai' && diagnoses.map(diagnosis => (
                        <div key={diagnosis.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex gap-4">
                                    <img src={diagnosis.image} className="w-24 h-24 rounded-xl object-cover" alt="Diagnosis" />
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900">{diagnosis.condition}</h3>
                                        <p className="text-gray-500 mb-2">{diagnosis.date}</p>
                                        <p className="text-gray-600 text-sm">Pet: {diagnosis.petName}</p>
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
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Eye size={18} />
                                    {text.viewDetails}
                                </button>
                                <button
                                    onClick={() => handleDownloadReport(diagnosis)}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Download size={18} />
                                    {text.download}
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
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-lg font-bold text-gray-700 transition-colors"
                                >
                                    <Eye size={18} />
                                    {text.viewDetails}
                                </button>
                                <button
                                    onClick={() => handleViewPrescription(prescription)}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-200 hover:bg-gray-300 rounded-lg font-bold text-gray-700 transition-colors"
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
                onDownload={() => handleDownloadReport(selectedDiagnosis)}
            />
        </div>
    );
};

export default MedicalHistory;
