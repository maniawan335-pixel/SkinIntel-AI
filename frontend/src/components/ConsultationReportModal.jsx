import React from 'react';
import { X, Download, Calendar, User, UserCheck, Activity, ClipboardList, Stethoscope, Phone } from 'lucide-react';

const ConsultationReportModal = ({ isOpen, onClose, appointment, onDownload, userRole }) => {
    if (!isOpen || !appointment) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-8 py-6 flex items-center justify-between text-white shrink-0">
                    <div>
                        <h2 className="text-2xl font-bold flex items-center gap-2">
                            <ClipboardList size={28} />
                            Consultation Summary
                        </h2>
                        <p className="opacity-90 text-sm mt-1">Report ID: #CS-{appointment.id}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={onDownload}
                            className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-all font-bold"
                        >
                            <Download size={18} />
                            Download PDF
                        </button>
                        <button
                            onClick={onClose}
                            className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-all"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-gray-50/50">
                    {/* Top Row: Date & Status */}
                    <div className="flex flex-wrap gap-4">
                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-orange-100 flex items-center gap-3 flex-1 min-w-[200px]">
                            <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
                                <Calendar size={20} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Date & Time</p>
                                <p className="text-gray-900 font-bold">{appointment.date}</p>
                            </div>
                        </div>
                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-green-100 flex items-center gap-3 flex-1 min-w-[200px]">
                            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-green-600">
                                <Activity size={20} />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Session Status</p>
                                <p className="text-green-600 font-bold uppercase">{appointment.status}</p>
                            </div>
                        </div>
                    </div>

                    {/* Patient & Provider Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Pet Section */}
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2 border-b pb-3">
                                <User size={20} className="text-orange-500" />
                                Patient Information
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Pet Name</p>
                                    <p className="text-gray-900 font-semibold">{appointment.pet_name || appointment.petName}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Owner Name</p>
                                    <p className="text-gray-900 font-semibold">{appointment.pet_owner || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Species</p>
                                    <p className="text-gray-900 font-semibold">{appointment.pet_type || 'N/A'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Breed</p>
                                    <p className="text-gray-900 font-semibold">{appointment.pet_breed || appointment.petBreed || appointment.breed || 'N/A'}</p>
                                </div>
                                <div className="col-span-2">
                                    <p className="text-xs text-gray-400 font-bold uppercase">Age / Gender</p>
                                    <p className="text-gray-900 font-semibold">
                                        {appointment.pet_age || appointment.petAge || appointment.age || 'N/A'} / {appointment.pet_gender || appointment.petGender || appointment.gender || 'N/A'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Provider Section */}
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2 border-b pb-3">
                                <Stethoscope size={20} className="text-orange-500" />
                                Veterinarian Details
                            </h3>
                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-bold text-lg">
                                        {(appointment.vet_name || 'V').charAt(0)}
                                    </div>
                                    <div>
                                        <p className="text-gray-900 font-bold text-lg">Dr. {appointment.vet_name || 'Veterinarian'}</p>
                                        <p className="text-orange-600 text-sm font-semibold">{appointment.vet_specialization || 'Veterinary Specialist'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 text-sm text-gray-500">
                                    <div className="flex items-center gap-1">
                                        <Phone size={14} />
                                        {appointment.vet_phone || 'Contact provided in session'}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <UserCheck size={14} />
                                        Verified Provider
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Diagnosis Result */}
                    <div className="bg-orange-50 rounded-3xl p-6 border border-orange-100">
                        <h3 className="text-lg font-bold text-orange-900 mb-3 flex items-center gap-2">
                            <Activity size={20} />
                            Diagnosis & Findings
                        </h3>
                        <p className="text-orange-800 leading-relaxed font-medium">
                            {appointment.prescription_diagnosis || appointment.condition || "No specific diagnosis provided by the veterinarian yet."}
                        </p>
                    </div>

                    {/* Prescription Section */}
                    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <div className="text-orange-500 text-xl font-bold">℞</div>
                                Prescribed Medications
                            </h3>
                            {appointment.prescription_date && (
                                <span className="text-xs text-gray-400 font-bold">Issued on: {appointment.prescription_date}</span>
                            )}
                        </div>
                        <div className="p-6">
                            {appointment.prescription_medications && appointment.prescription_medications.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {appointment.prescription_medications.map((med, idx) => (
                                        <div key={idx} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 hover:border-orange-200 transition-colors">
                                            <p className="text-orange-600 font-bold">{med.name}</p>
                                            <div className="flex gap-4 mt-2 text-xs font-bold text-gray-500">
                                                <span>Dosage: {med.dosage}</span>
                                                <span>Duration: {med.duration}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-6 text-gray-400 italic">
                                    No specific medications were prescribed for this session.
                                </div>
                            )}

                            {/* Additional Notes */}
                            {appointment.prescription_notes && (
                                <div className="mt-6 pt-6 border-t border-gray-100">
                                    <p className="text-xs text-gray-400 font-bold uppercase mb-2">Doctor's Notes & Instructions</p>
                                    <div className="bg-yellow-50 p-4 rounded-2xl border border-yellow-100 text-yellow-800 text-sm leading-relaxed whitespace-pre-wrap">
                                        {appointment.prescription_notes}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="bg-white border-t border-gray-100 px-8 py-6 flex justify-end gap-3 shrink-0">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold transition-all"
                    >
                        Close
                    </button>
                    <button
                        onClick={onDownload}
                        className="px-8 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                    >
                        <Download size={18} />
                        Download PDF
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConsultationReportModal;
