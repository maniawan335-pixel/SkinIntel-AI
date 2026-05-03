import React, { useMemo } from 'react';
import { GoogleMap, Marker } from '@react-google-maps/api';
import { ArrowLeft, Navigation, MapPin, Clock } from 'lucide-react';

const mapContainerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '0.75rem'
};

const VetMap = ({ selectedVet, userLocation, onBack }) => {
  const vetCenter = useMemo(() => ({ lat: selectedVet.lat, lng: selectedVet.lng }), [selectedVet]);

  const handleGetDirections = () => {
    if (userLocation) {
      const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${selectedVet.lat},${selectedVet.lng}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto py-10">
      <div className="flex items-center justify-between mb-8 border-b border-gray-200 pb-5">
        <button 
          onClick={onBack} 
          className="flex items-center text-gray-600 hover:text-orange-600 transition font-bold text-lg"
        >
          <div className="p-2 mr-2 rounded-full hover:bg-orange-100 transition">
            <ArrowLeft className="w-5 h-5" />
          </div>
          Back to List
        </button>
        
        {userLocation && (
          <button 
            onClick={handleGetDirections}
            className="flex items-center bg-orange-500 hover:bg-orange-600 active:scale-95 text-white px-6 py-3 rounded-lg shadow-md transition font-bold text-sm tracking-wide"
          >
            <Navigation className="w-4 h-4 mr-2" />
            GET DIRECTIONS
          </button>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-8 mt-2">
        <div className="lg:col-span-1 bg-white p-8 rounded-xl shadow-md border border-orange-100 flex flex-col justify-center">
          <h2 className="text-3xl font-extrabold text-gray-800 mb-4">{selectedVet.name}</h2>
          
          <div className="flex items-start text-gray-600 mb-4">
            <MapPin className="w-5 h-5 mr-3 mt-1 flex-shrink-0 text-orange-500" />
            <p className="text-base text-gray-700 leading-relaxed font-medium">{selectedVet.vicinity}</p>
          </div>
          
          <div className="flex items-center text-gray-600 mb-6">
            <Clock className="w-5 h-5 mr-3 text-orange-500" />
            {selectedVet.isOpen === true && (
              <span className="px-3 py-1 text-sm font-bold tracking-wide rounded-full shadow-sm bg-green-50 text-green-700">
                🟢 OPEN NOW
              </span>
            )}
            {selectedVet.isOpen === false && (
              <span className="px-3 py-1 text-sm font-bold tracking-wide rounded-full shadow-sm bg-red-50 text-red-700">
                🔴 CLOSED NOW
              </span>
            )}
            {selectedVet.isOpen === null && (
              <span className="px-3 py-1 text-sm font-bold tracking-wide rounded-full shadow-sm bg-gray-100 text-gray-700">
                HOURS UNKNOWN
              </span>
            )}
          </div>

          <div className="mt-auto pt-6 border-t border-gray-100">
            <p className="text-gray-500 font-medium">Distance from your location: <span className="font-bold text-orange-600 text-lg ml-1">{selectedVet.distance} km</span></p>
          </div>
        </div>

        <div className="lg:col-span-2 relative">
          <div className="rounded-xl shadow-md bg-gray-100 border border-gray-200 p-1" style={{ height: '500px' }}>
            <GoogleMap
              mapContainerStyle={mapContainerStyle}
              center={vetCenter}
              zoom={14}
              options={{ disableDefaultUI: false }}
            >
              <Marker
                position={vetCenter}
                title={selectedVet.name}
              />
              {userLocation && (
                <Marker
                  position={{ lat: userLocation.lat, lng: userLocation.lng }}
                  title="Your Location"
                  icon={{
                    url: "https://maps.google.com/mapfiles/ms/icons/blue-dot.png"
                  }}
                />
              )}
            </GoogleMap>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VetMap;
