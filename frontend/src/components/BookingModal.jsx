import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, User, Stethoscope, PawPrint } from 'lucide-react';
import { translations } from '../utils/translations';

const BookingModal = ({ 
    isOpen, onClose, vetName, vetEmail, vetFee, onConfirm, 
    language = 'en', myPets = [], initialSymptoms = '', diagnosisId = null 
}) => {
    if (!isOpen) return null;

    const t = translations[language];
    const styles = {
        label: "block text-sm font-bold text-gray-700 mb-2",
        input: "w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all",
        textarea: "w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all resize-none",
    };

    const modalText = t.booking || {};

    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [type] = useState('video'); // Fixed to video

    // Pet selection — pick from registered pets or enter manually
    const hasPets = myPets.length > 0;
    const [selectedPetId, setSelectedPetId] = useState(hasPets ? myPets[0].id : null);

    // Derived from selected pet (or manual entry if no pets)
    const [petName, setPetName] = useState(hasPets ? myPets[0].name : '');
    const [petType, setPetType] = useState(hasPets ? (myPets[0].pet_type || 'dog') : 'dog');
    const [petAge, setPetAge] = useState(hasPets ? (myPets[0].age || '') : '');
    const [petGender, setPetGender] = useState(hasPets ? (myPets[0].gender || '') : '');
    const [petBreed, setPetBreed] = useState(hasPets ? (myPets[0].breed || '') : '');

    // Symptoms
    const [symptoms, setSymptoms] = useState(initialSymptoms);

    useEffect(() => {
        if (initialSymptoms) setSymptoms(initialSymptoms);
    }, [initialSymptoms]);

    const handlePetSelect = (e) => {
        const petId = parseInt(e.target.value);
        const pet = myPets.find(p => p.id === petId);
        if (pet) {
            setSelectedPetId(petId);
            setPetName(pet.name);
            setPetType(pet.pet_type || 'dog');
            setPetAge(pet.age || '');
            setPetGender(pet.gender || '');
            setPetBreed(pet.breed || '');
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onConfirm({
            vetName,
            vetEmail,
            date,
            time,
            type,
            price: vetFee || '1000',
            petName,
            petType,
            petAge,
            petGender,
            petBreed,
            symptoms,
            diagnosisId
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
            <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 my-8">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-orange-50 to-orange-100">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">{modalText.title || 'Book Consultation'}</h2>
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                            {modalText.with || 'with'} <span className="font-bold text-orange-600">{vetName}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors bg-white p-2 rounded-full border border-gray-200">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 max-h-[70vh] overflow-y-auto">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Pet Information Section */}
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <User size={18} className="text-blue-600" />
                                {modalText.petInfo || 'Pet Information'}
                            </h3>

                            {hasPets ? (
                                /* ── Select from registered pets ── */
                                <div className="space-y-4">
                                    <div>
                                        <label className={styles.label}>Select Your Pet</label>
                                        <select
                                            required
                                            className={styles.input}
                                            value={selectedPetId || ''}
                                            onChange={handlePetSelect}
                                        >
                                            {myPets.map(pet => (
                                                <option key={pet.id} value={pet.id}>
                                                    {pet.name} ({pet.pet_type || 'Pet'})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Read-only pet detail summary */}
                                    {selectedPetId && (() => {
                                        const pet = myPets.find(p => p.id === selectedPetId);
                                        return pet ? (
                                            <div className="grid grid-cols-3 gap-3 text-sm">
                                                <div className="bg-white rounded-lg p-3 border border-blue-100 text-center">
                                                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wide">Breed</p>
                                                    <p className="font-bold text-gray-800 truncate">{pet.breed || '—'}</p>
                                                </div>
                                                <div className="bg-white rounded-lg p-3 border border-blue-100 text-center">
                                                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wide">Age</p>
                                                    <p className="font-bold text-gray-800">{pet.age || '—'}</p>
                                                </div>
                                                <div className="bg-white rounded-lg p-3 border border-blue-100 text-center">
                                                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wide">Gender</p>
                                                    <p className="font-bold text-gray-800 capitalize">{pet.gender || '—'}</p>
                                                </div>
                                            </div>
                                        ) : null;
                                    })()}
                                </div>
                            ) : (
                                /* ── Manual entry (no pets registered) ── */
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2 text-sm text-yellow-700">
                                        <span>⚠️</span>
                                        <span>No pets registered yet. Please add a pet from your dashboard first, or fill in the details below.</span>
                                    </div>
                                    <div>
                                        <label className={styles.label}>Pet Name</label>
                                        <input type="text" required placeholder="e.g., Buddy" className={styles.input} value={petName} onChange={e => setPetName(e.target.value)} />
                                    </div>
                                    <div>
                                        <label className={styles.label}>{modalText.petType || 'Pet Type'}</label>
                                        <select required className={styles.input} value={petType} onChange={e => setPetType(e.target.value)}>
                                            <option value="dog">{modalText.petTypes?.dog || 'Dog'}</option>
                                            <option value="cat">{modalText.petTypes?.cat || 'Cat'}</option>
                                            <option value="rabbit">{modalText.petTypes?.rabbit || 'Rabbit'}</option>
                                            <option value="bird">{modalText.petTypes?.bird || 'Bird'}</option>
                                            <option value="other">{modalText.petTypes?.other || 'Other'}</option>
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className={styles.label}>{modalText.petAge || 'Pet Age'}</label>
                                            <input type="text" required placeholder="e.g., 3 years" className={styles.input} value={petAge} onChange={e => setPetAge(e.target.value)} />
                                        </div>
                                        <div>
                                            <label className={styles.label}>{modalText.petGender || 'Pet Gender'}</label>
                                            <select required className={styles.input} value={petGender} onChange={e => setPetGender(e.target.value)}>
                                                <option value="">Select</option>
                                                <option value="male">{modalText.male || 'Male'}</option>
                                                <option value="female">{modalText.female || 'Female'}</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className={styles.label}>{modalText.petBreed || 'Pet Breed'}</label>
                                            <input type="text" required placeholder="e.g., Golden Retriever" className={styles.input} value={petBreed} onChange={e => setPetBreed(e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Symptoms Section */}
                        <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <Stethoscope size={18} className="text-yellow-600" />
                                {modalText.symptoms || 'Symptoms Description'}
                            </h3>
                            <textarea
                                required
                                rows="4"
                                className={styles.textarea}
                                placeholder={modalText.symptomsPlaceholder || "Please describe your pet's symptoms in detail..."}
                                value={symptoms}
                                onChange={(e) => setSymptoms(e.target.value)}
                            />
                        </div>

                        {/* Date & Time */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={styles.label}>{modalText.date || 'Date'}</label>
                                <div className="relative">
                                    <input
                                        type="date"
                                        required
                                        className={styles.input}
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                    />
                                    <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                                </div>
                            </div>
                            <div>
                                <label className={styles.label}>{modalText.time || 'Time'}</label>
                                <div className="relative">
                                    <input
                                        type="time"
                                        required
                                        className={styles.input}
                                        value={time}
                                        onChange={(e) => setTime(e.target.value)}
                                    />
                                    <Clock className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                                </div>
                            </div>
                        </div>

                        {/* Summary Price */}
                        <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-xl flex justify-between items-center border border-orange-200">
                            <span className="font-bold text-gray-700">Total Price (Video Call)</span>
                            <span className="font-bold text-2xl text-orange-600">PKR {vetFee || "1000"}</span>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-6 bg-white border border-gray-200 text-gray-700 font-bold py-3.5 rounded-xl hover:bg-gray-50 transition-colors"
                            >
                                {modalText.cancel || 'Cancel'}
                            </button>
                            <button
                                type="submit"
                                className="flex-1 bg-orange-500 text-white font-bold py-3.5 rounded-xl hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/30"
                            >
                                {modalText.confirm || 'Confirm Booking'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default BookingModal;
