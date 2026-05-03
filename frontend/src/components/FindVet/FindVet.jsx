import React, { useState } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';
import VetList from './VetList';
import VetMap from './VetMap';

const libraries = ['places', 'geocoding'];

const FindVet = ({ onBack }) => {
  const [selectedVet, setSelectedVet] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_KEY,
    libraries: libraries
  });

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#FFF7ED] flex items-center justify-center p-6">
        <div className="bg-red-50 text-red-700 p-6 rounded-xl border border-red-200 text-center max-w-lg">
          <h2 className="text-xl font-bold mb-2">Error Loading Maps</h2>
          <p>Failed to load Google Maps API. Please check your network connection or API key configuration.</p>
          <button onClick={onBack} className="mt-4 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#FFF7ED] flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mb-4"></div>
        <p className="text-lg text-gray-600 font-medium">Loading Google Maps...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF7ED]">
      {selectedVet ? (
        <VetMap 
          selectedVet={selectedVet} 
          userLocation={userLocation} 
          onBack={() => setSelectedVet(null)} 
        />
      ) : (
        <VetList 
          onSelectVet={setSelectedVet} 
          userLocation={userLocation}
          setUserLocation={setUserLocation}
          onBack={onBack}
        />
      )}
    </div>
  );
};

export default FindVet;
