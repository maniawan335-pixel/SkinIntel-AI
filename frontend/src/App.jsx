import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams } from 'react-router-dom';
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
import { useAuth } from './contexts/AuthContext';
import { usePets } from './contexts/PetContext';
import { useConsultation } from './contexts/ConsultationContext';
import { requestConsultation, updateAppointmentStatus } from './utils/api';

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
        condition: bookingData.symptoms || 'No condition specified',
        price: bookingData.price || '1000',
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

  return (
    <>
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
                    vetName: c.vet_name,
                    vetEmail: c.vet_email,
                    petName: c.pet_name,
                    status: 'confirmed',
                    type: 'Video Consultation',
                  });
                  navigate('/consultation');
                }}
                onConsultationsUpdated={refreshConsultations}
              />
            )}
          </ProtectedRoute>
        } />

        <Route path="/diagnosis" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <AIDiagnosis onBack={() => { refreshConsultations(); navigate('/dashboard'); }} language={language} myPets={myPets} user={user} />
          </ProtectedRoute>
        } />

        <Route path="/veterinarians" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <Veterinarians onBack={() => navigate('/dashboard')} language={language} onBookAppointment={handleBooking} hideMap={false} myPets={myPets} />
          </ProtectedRoute>
        } />

        <Route path="/book_consultation" element={
          <ProtectedRoute allowedRoles={['owner']}>
            <Veterinarians onBack={() => navigate('/dashboard')} language={language} onBookAppointment={handleBooking} hideMap={true} myPets={myPets} />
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
            <FindVet onBack={() => navigate('/dashboard')} />
          </ProtectedRoute>
        } />

        <Route path="/profile" element={
          <ProtectedRoute>
            <Profile onBack={() => navigate('/dashboard')} language={language} setLanguage={setLanguage} user={user} onLogout={() => { logout(); navigate('/'); }} />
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
