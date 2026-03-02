import React, { useState } from 'react';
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
import { getPets, addPet, getDiagnoses, updatePet, deletePet } from './utils/api';
import { useEffect } from 'react';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isLoggedIn, setIsLoggedIn] = useState(false); // Default false
  const [userRole, setUserRole] = useState('owner');
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState(localStorage.getItem('language') || 'en');

  // Owner Notifications
  const [ownerNotifications, setOwnerNotifications] = useState([]);

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  // Check for persisted login session on mount
  // Check for persisted login session on mount
  useEffect(() => {
    const checkSession = () => {
      const storedUser = localStorage.getItem('petCareUser');
      const storedRole = localStorage.getItem('petCareUserRole');
      const lastActive = localStorage.getItem('lastActiveTime');

      const SESSION_TIMEOUT = 10 * 60 * 1000; // 10 minutes

      if (storedUser) {
        // Check for timeout
        if (lastActive && (Date.now() - parseInt(lastActive) > SESSION_TIMEOUT)) {
          console.log("Session timed out");
          handleLogout();
          return;
        }

        try {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          setUserRole(storedRole || 'owner');
          setIsLoggedIn(true);

          if (currentPage === 'login' || currentPage === 'landing') {
            setCurrentPage('dashboard');
          }

          // Update last active time
          localStorage.setItem('lastActiveTime', Date.now().toString());
        } catch (e) {
          console.error("Failed to parse stored user session", e);
          handleLogout();
        }
      }
    };

    checkSession();
  }, []);

  // Session timeout tracking
  useEffect(() => {
    if (!isLoggedIn) return;

    const SESSION_TIMEOUT = 10 * 60 * 1000; // 10 minutes

    const updateActivity = () => {
      // Throttle updates to local storage to avoid performance hit
      const now = Date.now();
      const last = localStorage.getItem('lastActiveTime');
      if (!last || (now - parseInt(last) > 5000)) { // Update max once every 5 seconds
        localStorage.setItem('lastActiveTime', now.toString());
      }
    };

    const checkInactivity = () => {
      const lastActive = localStorage.getItem('lastActiveTime');
      if (lastActive && (Date.now() - parseInt(lastActive) > SESSION_TIMEOUT)) {
        handleLogout();
      }
    };

    // Events to track activity
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];

    events.forEach(event => {
      window.addEventListener(event, updateActivity);
    });

    // Check for inactivity every minute
    const intervalId = setInterval(checkInactivity, 60 * 1000);

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, updateActivity);
      });
      clearInterval(intervalId);
    };
  }, [isLoggedIn]);

  const [myPets, setMyPets] = useState([]); // Start empty
  const [recentDiagnoses, setRecentDiagnoses] = useState([]);

  useEffect(() => {
    if (isLoggedIn && user?.email) {
      getPets(user.email).then(pets => {
        // Map backend pet to frontend expected format
        const mappedPets = pets.map(p => ({
          id: p.id,
          name: p.name,
          details: `${p.breed} • ${p.age} • ${p.gender.toLowerCase()}`,
          image: p.image ? `http://127.0.0.1:8000${p.image}` : "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80", // Use backend image or fallback
          breed: p.breed,
          age: p.age,
          weight: p.weight || "N/A",
          gender: p.gender,
          pet_type: p.pet_type
        }));
        setMyPets(mappedPets.reverse());
      });

      // Fetch diagnoses
      getDiagnoses(user.email).then(diagnoses => {
        setRecentDiagnoses(diagnoses);
      });
    }
  }, [isLoggedIn, user]);

  const [selectedPetId, setSelectedPetId] = useState(1);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const handleAddPet = async (petData) => {
    if (!user?.email) return;

    try {
      const formData = new FormData();
      formData.append('name', petData.name);
      formData.append('breed', petData.breed);
      formData.append('age', petData.age);
      formData.append('gender', petData.gender);
      formData.append('pet_type', petData.pet_type || 'Dog');
      formData.append('owner_email', user.email);

      // Append image if it exists
      if (petData.image) {
        formData.append('image', petData.image);
      }

      const savedPet = await addPet(formData);

      const newPet = {
        id: savedPet.id,
        name: savedPet.name,
        details: `${savedPet.breed} • ${savedPet.age} • ${savedPet.gender.toLowerCase()}`,
        image: savedPet.image ? `http://127.0.0.1:8000${savedPet.image}` : "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80", // Use backend image or fallback
        breed: savedPet.breed,
        age: savedPet.age,
        weight: savedPet.weight || "N/A",
        gender: savedPet.gender,
        pet_type: savedPet.pet_type
      };
      setMyPets([newPet, ...myPets]);
    } catch (err) {
      console.error("Failed to add pet:", err);
      alert("Failed to add pet. Please try again.");
    }
  };

  const [appointments, setAppointments] = useState([
    {
      type: "Video Consultation",
      date: "2024-02-01 at 10:00",
      status: "pending",
      price: "$75",
      vetName: "Dr. Sarah Johnson",
      petOwner: "John Smith",
      petName: "Buddy",
      petType: "Golden Retriever",
      condition: "Skin irritation on paw"
    },
    {
      type: "Clinic Visit",
      date: "2024-02-01 at 14:30",
      status: "pending",
      price: "$120",
      vetName: "Dr. Sarah Johnson",
      petOwner: "Maria Garcia",
      petName: "Luna",
      petType: "Persian Cat",
      condition: "Recurring dermatitis"
    },
    {
      type: "Video Consultation",
      date: "2024-02-02 at 09:00",
      status: "confirmed",
      price: "$75",
      vetName: "Dr. Sarah Johnson",
      petOwner: "Lisa Brown",
      petName: "Max",
      petType: "Labrador"
    }
  ]);

  const handleBooking = (bookingData) => {
    const isEmergency = bookingData.specialty === 'emergency';
    const newAppointment = {
      type: bookingData.type === 'video' ? 'Video Consultation' : 'Clinic Visit',
      date: `${bookingData.date} at ${bookingData.time}`,
      status: isEmergency ? 'confirmed' : 'pending',
      price: bookingData.price,
      vetName: bookingData.vetName,
      petOwner: user?.full_name || 'Pet Owner',
      petName: myPets[0]?.name || 'Pet',
      petType: myPets[0]?.breed || bookingData.petBreed || 'Unknown',
      condition: bookingData.symptoms || 'No condition specified',
      specialty: bookingData.specialty || 'general',
      isEmergency: isEmergency,
      bookedAt: new Date().toISOString()
    };
    setAppointments(prev => [...prev, newAppointment]);

    // Notify owner
    if (isEmergency) {
      setOwnerNotifications(prev => [{
        id: Date.now(),
        text: `🚨 Emergency consultation with ${bookingData.vetName} confirmed! You can join now.`,
        time: 'Just now',
        read: false,
        type: 'emergency'
      }, ...prev]);
    } else {
      setOwnerNotifications(prev => [{
        id: Date.now(),
        text: `Appointment request sent to ${bookingData.vetName}. Waiting for confirmation.`,
        time: 'Just now',
        read: false,
        type: 'info'
      }, ...prev]);
    }

    setCurrentPage('dashboard');
  };

  const navigateToLogin = () => setCurrentPage('login');
  const navigateToHome = () => setCurrentPage('landing');

  const handleLogin = (userData) => {
    setIsLoggedIn(true);
    const role = userData.role || (userData.license_number ? 'vet' : 'owner');
    setUserRole(role);
    setUser(userData);
    setCurrentPage('dashboard');

    // Persist session
    localStorage.setItem('petCareUser', JSON.stringify(userData));
    localStorage.setItem('petCareUserRole', role);
    localStorage.setItem('lastActiveTime', Date.now().toString());
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
    setCurrentPage('landing');

    // Clear session
    localStorage.removeItem('petCareUser');
    localStorage.removeItem('petCareUserRole');
    localStorage.removeItem('lastActiveTime');
  };

  const handleJoinCall = (appointment) => {
    if (appointment.status === 'confirmed') {
      setSelectedAppointment(appointment);
      setCurrentPage('consultation');
    }
  };

  const handleCancelAppointment = (index) => {
    const updatedAppointments = appointments.filter((_, i) => i !== index);
    setAppointments(updatedAppointments);
  };

  const handleEditPet = async (petId, petData) => {
    try {
      const formData = new FormData();
      formData.append('name', petData.name);
      formData.append('breed', petData.breed);
      formData.append('age', petData.age);
      formData.append('gender', petData.gender);
      formData.append('pet_type', petData.pet_type || 'Dog');
      formData.append('owner_email', user.email);
      if (petData.image && petData.image instanceof File) {
        formData.append('image', petData.image);
      }
      const savedPet = await updatePet(petId, formData);
      const updatedPet = {
        id: savedPet.id,
        name: savedPet.name,
        details: `${savedPet.breed} • ${savedPet.age} • ${savedPet.gender.toLowerCase()}`,
        image: savedPet.image ? `http://127.0.0.1:8000${savedPet.image}` : 'https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80',
        breed: savedPet.breed,
        age: savedPet.age,
        weight: savedPet.weight || 'N/A',
        gender: savedPet.gender,
        pet_type: savedPet.pet_type
      };
      setMyPets(prev => prev.map(p => p.id === petId ? updatedPet : p));
    } catch (err) {
      console.error('Failed to update pet:', err);
      // Still update locally for demo
      setMyPets(prev => prev.map(p => {
        if (p.id !== petId) return p;
        return {
          ...p,
          name: petData.name,
          breed: petData.breed,
          age: petData.age,
          gender: petData.gender,
          pet_type: petData.pet_type || p.pet_type,
          details: `${petData.breed} • ${petData.age} • ${petData.gender.toLowerCase()}`
        };
      }));
    }
  };

  const handleDeletePet = async (petId) => {
    try {
      await deletePet(petId);
    } catch (err) {
      console.error('Failed to delete pet from server:', err);
    }
    setMyPets(prev => prev.filter(p => p.id !== petId));
  };

  const handleAcceptAppointment = (index) => {
    const updatedAppointments = [...appointments];
    updatedAppointments[index].status = 'confirmed';
    updatedAppointments[index].confirmedAt = new Date().toISOString();
    setAppointments(updatedAppointments);

    // Notify owner that vet accepted
    const apt = updatedAppointments[index];
    setOwnerNotifications(prev => [{
      id: Date.now(),
      text: `✅ ${apt.vetName} accepted your appointment! Scheduled: ${apt.date}. You can join the consultation now.`,
      time: 'Just now',
      read: false,
      type: 'accepted'
    }, ...prev]);
  };

  if (currentPage === 'dashboard' && isLoggedIn) {
    // Show VetDashboard for veterinarians
    if (userRole === 'vet') {
      return (
        <VetDashboard
          onLogout={handleLogout}
          userName={user?.full_name || 'Dr. Veterinarian'}
          language={language}
          setLanguage={setLanguage}
          onNavigate={(page) => setCurrentPage(page)}
          appointments={appointments}
          onJoinCall={handleJoinCall}
          onCancelAppointment={handleCancelAppointment}
          onAcceptAppointment={handleAcceptAppointment}
        />
      );
    }

    // Show regular Dashboard for pet owners
    return (
      <Dashboard
        onLogout={handleLogout}
        userName={user?.full_name || 'Pet Owner'}
        language={language}
        setLanguage={setLanguage}
        onNavigate={(page) => setCurrentPage(page)}
        appointments={appointments}
        myPets={myPets}
        recentDiagnoses={recentDiagnoses}
        onAddPet={handleAddPet}
        onEditPet={handleEditPet}
        onDeletePet={handleDeletePet}
        onJoinCall={handleJoinCall}
        onCancelAppointment={handleCancelAppointment}
        onAcceptAppointment={handleAcceptAppointment}
        notifications={ownerNotifications}
        setNotifications={setOwnerNotifications}
      />
    );
  }

  if (currentPage === 'diagnosis' && isLoggedIn) {
    const handleBackToDashboard = () => {
      // Refresh diagnoses when going back to dashboard
      if (user?.email) {
        getDiagnoses(user.email).then(diagnoses => {
          setRecentDiagnoses(diagnoses);
        });
      }
      setCurrentPage('dashboard');
    };

    return (
      <AIDiagnosis
        onBack={handleBackToDashboard}
        language={language}
        myPets={myPets}
        user={user}
      />
    );
  }

  if (currentPage === 'veterinarians' && isLoggedIn) {
    return (
      <Veterinarians
        onBack={() => setCurrentPage('dashboard')}
        language={language}
        onBookAppointment={handleBooking}
      />
    );
  }

  if (currentPage === 'consultation' && isLoggedIn && selectedAppointment) {
    const activePet = myPets.find(p => p.id === selectedPetId) || myPets[0];
    return (
      <Consultation
        onBack={() => {
          setCurrentPage('dashboard');
          setSelectedAppointment(null);
        }}
        language={language}
        setLanguage={setLanguage}
        pet={activePet}
        appointment={selectedAppointment}
      />
    );
  }

  if (currentPage === 'medical-history' && isLoggedIn) {
    return (
      <MedicalHistory
        onBack={() => setCurrentPage('dashboard')}
        language={language}
        diagnoses={recentDiagnoses}
      />
    );
  }

  if (currentPage === 'profile' && isLoggedIn) {
    return (
      <Profile
        onBack={() => setCurrentPage('dashboard')}
        language={language}
        setLanguage={setLanguage}
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  if (currentPage === 'login') {
    return <Login onLogin={handleLogin} onHome={navigateToHome} language={language} />;
  }

  // Email Verification Page
  if (currentPage.startsWith('verify-email/')) {
    const token = currentPage.split('/')[1];
    return <EmailVerification token={token} onBack={() => setCurrentPage('login')} />;
  }

  return (
    <div className="min-h-screen bg-[#FFF7ED]">
      <Navbar
        onGetStarted={navigateToLogin}
        onHome={navigateToHome}
        language={language}
        setLanguage={setLanguage}
      />
      <Hero
        onStart={navigateToLogin}
        language={language}
      />
      <Features language={language} />
      <AboutUs language={language} />
    </div>
  );
}

export default App;
