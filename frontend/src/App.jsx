import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import { ShieldAlert, Info } from 'lucide-react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import AboutUs from './components/AboutUs';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import AIDiagnosis from './components/AIDiagnosis';
import Veterinarians from './components/Veterinarians';
import Consultation from './components/Consultation';
import MedicalHistory from './components/MedicalHistory';
import Profile from './components/Profile';
import VetDashboard from './components/VetDashboard';
import EmailVerification from './components/EmailVerification';
import FindVet from './components/FindVet/FindVet';
import PaymentModal from './components/PaymentModal';
import AdminPaymentDashboard from './components/AdminPaymentDashboard';
import Complaint from './components/Complaint';
import ComplaintCenter from './components/ComplaintCenter';
import { useAuth } from './contexts/AuthContext';
import { usePets } from './contexts/PetContext';
import { useConsultation } from './contexts/ConsultationContext';
import { requestConsultation, updateAppointmentStatus, cancelConsultation } from './utils/api';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isLoggedIn, userRole } = useAuth();
  if (!isLoggedIn) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(userRole)) return <Navigate to="/dashboard" />;
  return children;
};

// Extracted to handle param from route
const VerifyEmailWrapper = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    return <EmailVerification token={token} onBack={() => navigate('/login')} />;
};

const SuspendedOverlay = ({ user, onLogout, onNavigate, currentPath }) => {
    if (user?.account_status !== 'suspended' && user?.account_status !== 'deactivated') return null;
    if (currentPath === '/complaint') return null;

    return (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-8 text-center shadow-2xl animate-in fade-in zoom-in duration-300 border-4 border-red-500">
                <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <ShieldAlert className="w-10 h-10 text-red-600" />
                </div>
                <h2 className="text-2xl font-extrabold text-gray-900 mb-3">Account Restricted</h2>
                <p className="text-gray-600 mb-8 leading-relaxed">
                    Your account has been <strong>suspended</strong> or <strong>deactivated</strong> by the platform administration. You are currently restricted from performing any actions.
                </p>
                <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-8 text-left">
                    <p className="text-sm text-orange-800 font-medium flex gap-2">
                        <Info size={18} className="shrink-0 mt-0.5" />
                        Please contact the support center to appeal this decision or resolve any pending issues.
                    </p>
                </div>
                <div className="flex flex-col gap-3">
                    <button 
                        onClick={() => onNavigate && onNavigate('complaint')}
                        className="w-full py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-200"
                    >
                        Contact Support Center
                    </button>
                    <button 
                        onClick={onLogout}
                        className="w-full py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-all"
                    >
                        Log Out
                    </button>
                </div>
            </div>
        </div>
    );
};

function App() {
  const { user, userRole, isLoggedIn, logout } = useAuth();
  const { myPets, handleAddPet, handleUpdatePet, handleDeletePet } = usePets();
  const { appointments, consultations, recentDiagnoses, refreshAppointments, refreshConsultations } = useConsultation();
  const [language, setLanguage] = useState(localStorage.getItem('language') || 'en');
  
  // Modals & Temp State
  const [paymentConsultation, setPaymentConsultation] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [ownerNotifications, setOwnerNotifications] = useState([]);

  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  const handleBooking = async (bookingData) => {
    if (!user?.email) return;
    try {
      const payload = {
        owner_email: user.email,
        vet_email: bookingData.vetEmail,
        pet_name: bookingData.petName || 'Unknown Pet',
        pet_type: bookingData.petType || 'Unknown',
        pet_breed: bookingData.petBreed || '',
        pet_age: bookingData.petAge || '',
        pet_gender: bookingData.petGender || '',
        condition: bookingData.symptoms || 'No condition specified',
        price: bookingData.price || '1000',
        diagnosis_id: bookingData.diagnosisId,
      };
      await requestConsultation(payload);
      refreshConsultations();
      alert('✅ Consultation request sent! You will be notified when the vet accepts.');
    } catch (err) {
      console.error('Failed to send consultation request:', err);
      alert('Failed to send request. Please try again.');
    }
  };

  const handleJoinCall = (appointment) => {
    const joinableStatuses = ['confirmed', 'paid', 'in_session'];
    if (joinableStatuses.includes(appointment.status)) {
      setSelectedAppointment(appointment);
      navigate('/consultation');
    } else {
      console.warn("Attempted to join call with non-joinable status:", appointment.status);
    }
  };

  const handleCancelAppointment = async (idOrIndex, type = 'appointment') => {
    try {
      if (type === 'consultation') {
        await cancelConsultation(idOrIndex);
        refreshConsultations();
      } else {
        const apt = appointments[idOrIndex];
        if (!apt?.id) return;
        await updateAppointmentStatus(apt.id, 'rejected');
        refreshAppointments();
      }
    } catch (err) {
      console.error("Failed to cancel/reject:", err);
      alert("Action failed: " + err.message);
    }
  };

  const handleAcceptAppointment = async (index) => {
    const apt = appointments[index];
    if (!apt?.id) return;
    try {
      await updateAppointmentStatus(apt.id, 'confirmed');
      refreshAppointments();
    } catch (err) {
      console.error("Failed to accept appointment:", err);
    }
  };

  const location = useLocation();

  return (
    <>
      <SuspendedOverlay 
        user={user} 
        onLogout={() => { logout(); navigate('/'); }} 
        onNavigate={(page) => navigate(`/${page}`)} 
        currentPath={location.pathname}
      />
      <Routes>
        <Route path="/" element={
          <div className="min-h-screen bg-[#FFF7ED]">
            <Navbar onGetStarted={() => navigate('/login')} onHome={() => navigate('/')} language={language} setLanguage={setLanguage} />
            <Hero onStart={() => navigate('/login')} language={language} />
            <Features language={language} />
            <AboutUs language={language} />
          </div>
        } />
        
        <Route path="/login" element={<Login onLogin={() => navigate('/dashboard')} onHome={() => navigate('/')} language={language} />} />
        
        <Route path="/verify-email/:token" element={<VerifyEmailWrapper />} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            {userRole === 'vet' ? (
              <VetDashboard
                user={user}
                onLogout={() => { logout(); navigate('/'); }}
                userName={user?.full_name || 'Dr. Veterinarian'}
                language={language}
                setLanguage={setLanguage}
                onNavigate={(page) => navigate(`/${page}`)}
                appointments={appointments}
                consultations={consultations}
                onJoinCall={handleJoinCall}
                onCancelAppointment={handleCancelAppointment}
                onAcceptAppointment={handleAcceptAppointment}
                onConsultationsUpdated={refreshConsultations}
              />
            ) : (
              <Dashboard
                onLogout={() => { logout(); navigate('/'); }}
                userName={user?.full_name || 'Pet Owner'}
                language={language}
                setLanguage={setLanguage}
                onNavigate={(page) => navigate(`/${page}`)}
                appointments={appointments}
                myPets={myPets}
                recentDiagnoses={recentDiagnoses}
                onAddPet={handleAddPet}
                onEditPet={handleUpdatePet}
                onDeletePet={handleDeletePet}
                onJoinCall={handleJoinCall}
                onCancelAppointment={handleCancelAppointment}
                onAcceptAppointment={handleAcceptAppointment}
                notifications={ownerNotifications}
                setNotifications={setOwnerNotifications}
                consultations={consultations}
                onPayConsultation={(c) => { setPaymentConsultation(c); setShowPaymentModal(true); }}
                onJoinConsultation={(c) => {
                  setSelectedAppointment({
                    id: c.appointment_id,
                    vet_name: c.vet_name,
                    vet_email: c.vet_email,
                    pet_name: c.pet_name,
                    pet_type: c.pet_type,
                    pet_age: c.pet_age,
                    pet_breed: c.pet_breed,
                    pet_gender: c.pet_gender,
                    pet_owner_name: c.pet_owner_name,
                    user_email: c.pet_owner_email,
                    condition: c.condition,
                    status: 'confirmed',
                    type: 'Video Consultation',
                  });
                  navigate('/consultation');
                }}
                onConsultationsUpdated={refreshConsultations}
                user={user}
              />
            )}
          </ProtectedRoute>
        } />

        <Route path="/diagnosis" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <AIDiagnosis 
              onBack={() => { refreshConsultations(); navigate('/dashboard'); }} 
              language={language} 
              myPets={myPets} 
              user={user} 
              onBookConsultation={(result) => {
                navigate('/book_consultation', { state: { diagnosisId: result.diagnosis_id, symptoms: `AI Detected: ${result.disease}. Symptoms: ${result.symptoms?.join(', ') || ''}` } });
              }}
            />
          </ProtectedRoute>
        } />

        <Route path="/veterinarians" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <Veterinarians onBack={() => navigate('/dashboard')} language={language} onBookAppointment={handleBooking} hideMap={false} myPets={myPets} />
          </ProtectedRoute>
        } />

        <Route path="/book_consultation" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <Veterinarians onBack={() => navigate(-1)} language={language} onBookAppointment={handleBooking} hideMap={true} myPets={myPets} />
          </ProtectedRoute>
        } />

        <Route path="/consultation" element={
          <ProtectedRoute>
            {selectedAppointment ? (
              <Consultation
                onBack={() => { navigate('/dashboard'); setSelectedAppointment(null); }}
                onEndCall={() => refreshAppointments()}
                language={language}
                setLanguage={setLanguage}
                pet={myPets[0]} // Simplification for now
                appointment={selectedAppointment}
                userRole={userRole}
              />
            ) : (
              <Navigate to="/dashboard" />
            )}
          </ProtectedRoute>
        } />

        <Route path="/medical-history" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <MedicalHistory onBack={() => navigate('/dashboard')} language={language} diagnoses={recentDiagnoses} appointments={appointments} />
          </ProtectedRoute>
        } />

        <Route path="/find-vet" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <FindVet onBack={() => navigate('/dashboard')} user={user} myPets={myPets} onBookAppointment={handleBooking} />
          </ProtectedRoute>
        } />

        <Route path="/profile" element={
          <ProtectedRoute>
            <Profile onBack={() => navigate('/dashboard')} language={language} setLanguage={setLanguage} user={user} onLogout={() => { logout(); navigate('/'); }} />
          </ProtectedRoute>
        } />

        <Route path="/complaint" element={
          <ProtectedRoute>
            <Complaint />
          </ProtectedRoute>
        } />

        <Route path="/support" element={
          <ProtectedRoute>
            <ComplaintCenter onBack={() => navigate('/dashboard')} user={user} />
          </ProtectedRoute>
        } />

        <Route path="/admin/payments" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminPaymentDashboard onBack={() => navigate('/dashboard')} />
          </ProtectedRoute>
        } />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>

      {/* Global Modals */}
      {showPaymentModal && paymentConsultation && (
        <PaymentModal
          consultationId={paymentConsultation.id}
          amount={paymentConsultation.total_amount}
          vetName={paymentConsultation.vet_name}
          onClose={() => { setShowPaymentModal(false); setPaymentConsultation(null); }}
          onSuccess={() => { setShowPaymentModal(false); setPaymentConsultation(null); refreshConsultations(); }}
        />
      )}
    </>
  );
}

export default App;
