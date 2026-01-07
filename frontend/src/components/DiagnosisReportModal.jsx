import React from 'react';
import { X, Download } from 'lucide-react';
import DiagnosisReportContent from './DiagnosisReportContent';

const DiagnosisReportModal = ({ isOpen, onClose, diagnosis, onDownload, text = {} }) => {
    if (!isOpen || !diagnosis) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in duration-200">
                {/* Header */}
                <div className="bg-white border-b border-gray-100 p-6 flex items-center justify-between sticky top-0 z-10">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Diagnosis Report</h2>
                        <p className="text-sm text-gray-500">Generated on {new Date().toLocaleDateString()}</p>
                    </div>
                    <button 
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X size={24} className="text-gray-500" />
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto p-6 bg-gray-50">
                    <div className="flex flex-col md:flex-row gap-6 mb-8">
                        {/* Summary Card */}
                        <div className="md:w-1/3 space-y-4">
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                                <img 
                                    src={diagnosis.image} 
                                    alt={diagnosis.condition} 
                                    className="w-full h-48 object-cover rounded-xl mb-4"
                                />
                                <div className="space-y-2">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Condition</label>
                                        <p className="text-lg font-bold text-gray-900">{diagnosis.condition}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Confidence</label>
                                        <div className="flex items-center gap-2">
                                             <span className={`px-2 py-1 rounded text-xs font-bold text-white uppercase ${diagnosis.confidenceLevel === 'high' ? 'bg-red-500' : 'bg-orange-500'}`}>
                                                {diagnosis.confidenceLevel}
                                            </span>
                                            <span className="text-sm font-bold text-gray-700">{diagnosis.confidence}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={onDownload}
                                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-lg"
                            >
                                <Download size={18} />
                                Download PDF
                            </button>
                        </div>

                        {/* Detailed Report Content */}
                        <div className="md:w-2/3">
                            <DiagnosisReportContent diagnosisResult={diagnosis} text={text} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DiagnosisReportModal;
