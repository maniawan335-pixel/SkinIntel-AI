import React, { useEffect, useState, useRef, useCallback } from 'react';
import { ArrowLeft, MapPin, Clock, Search } from 'lucide-react';

const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; 
};

const VetList = ({ onSelectVet, userLocation, setUserLocation, onBack }) => {
  const [vets, setVets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [locationLabel, setLocationLabel] = useState('Islamabad, Pakistan');
  
  // Autocomplete state
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  
  const placesDivRef = useRef(null);
  const didFetchRef = useRef(false);
  const dropdownRef = useRef(null);
  const autocompleteService = useRef(null);
  const debounceTimer = useRef(null);

  useEffect(() => {
    if (!userLocation && !didFetchRef.current) {
      didFetchRef.current = true;
      setUserLocation({ lat: 33.6844, lng: 73.0479 }); // Islamabad
      setLocationLabel('Islamabad, Pakistan');
    }
  }, [userLocation, setUserLocation]);

  useEffect(() => {
    if (!userLocation || !placesDivRef.current) return;
    
    setLoading(true);
    setErrorMsg('');

    const location = new window.google.maps.LatLng(userLocation.lat, userLocation.lng);
    const service = new window.google.maps.places.PlacesService(placesDivRef.current);
    
    const request = {
      location,
      radius: 5000, // 5km
      keyword: 'veterinary clinic'
    };

    service.nearbySearch(request, (results, status) => {
      if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
        const sortedVets = results.map(vet => {
          const lat = vet.geometry.location.lat();
          const lng = vet.geometry.location.lng();
          const distance = getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, lat, lng);
          
          let isOpen = null;
          if (vet.opening_hours && typeof vet.opening_hours.isOpen === 'function') {
            isOpen = vet.opening_hours.isOpen();
          }

          return {
            id: vet.place_id,
            name: vet.name || "Veterinary Clinic",
            vicinity: vet.vicinity || "Unknown Address",
            lat,
            lng,
            distance: distance.toFixed(1),
            isOpen
          };
        }).sort((a, b) => a.distance - b.distance);
        
        setVets(sortedVets);
      } else if (status === window.google.maps.places.PlacesServiceStatus.ZERO_RESULTS) {
        setVets([]);
      } else {
        setErrorMsg("Failed to find nearby vets. Please try again later.");
        setVets([]);
      }
      setLoading(false);
    });
  }, [userLocation]);

  // Click outside listener for dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchSuggestions = useCallback((inputText) => {
    if (!inputText || inputText.length < 2) {
      setSuggestions([]);
      setIsFetchingSuggestions(false);
      return;
    }

    if (!autocompleteService.current && window.google && window.google.maps && window.google.maps.places) {
      autocompleteService.current = new window.google.maps.places.AutocompleteService();
    }

    if (autocompleteService.current) {
      autocompleteService.current.getPlacePredictions(
        {
          input: inputText,
          types: ["(cities)"],
          componentRestrictions: { country: "pk" }
        },
        (predictions, status) => {
          setIsFetchingSuggestions(false);
          if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
            setSuggestions(predictions);
          } else {
            setSuggestions([]);
          }
        }
      );
    }
  }, []);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    
    if (value.length >= 2) {
      setShowDropdown(true);
      setIsFetchingSuggestions(true);
    } else {
      setShowDropdown(false);
    }
    
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 300);
  };

  const handleSearch = (query = searchInput) => {
    if (!query.trim()) return;
    setLoading(true);
    setErrorMsg('');
    setShowDropdown(false);
    
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ address: query }, (results, status) => {
      if (status === window.google.maps.GeocoderStatus.OK && results && results[0]) {
        const loc = results[0].geometry.location;
        setUserLocation({ lat: loc.lat(), lng: loc.lng() });
        setLocationLabel(results[0].formatted_address);
      } else {
        setErrorMsg("City/Area not found. Please try a different location.");
        setVets([]);
        setLoading(false);
      }
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const handleSelectSuggestion = (suggestion) => {
    setSearchInput(suggestion.description);
    setShowDropdown(false);
    handleSearch(suggestion.description);
  };

  const handleUseMyLocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      setErrorMsg('');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setUserLocation({ lat, lng });
          
          const geocoder = new window.google.maps.Geocoder();
          geocoder.geocode({ location: { lat, lng } }, (results, status) => {
            if (status === window.google.maps.GeocoderStatus.OK && results && results[0]) {
              setLocationLabel("Your Location (" + results[0].formatted_address + ")");
            } else {
              setLocationLabel("Your Location");
            }
          });
        },
        (error) => {
          setErrorMsg("Location access denied or unavailable. Please enable location services to find nearby vets.");
          setLoading(false);
        }
      );
    } else {
      setErrorMsg("Geolocation is not supported by your browser.");
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto py-10">
      <div ref={placesDivRef} style={{ display: 'none' }}></div>
      <div className="flex items-center mb-8">
        {onBack && (
          <button onClick={onBack} className="mr-4 p-2 rounded-full hover:bg-orange-100 transition text-orange-600">
            <ArrowLeft className="w-6 h-6" />
          </button>
        )}
        <h1 className="text-3xl font-bold text-gray-800">Find a Vet Nearby</h1>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row items-center gap-4">
        <div className="flex-1 w-full relative" ref={dropdownRef}>
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all text-gray-700 font-medium"
            placeholder="Search by city or area (e.g., Lahore, F-10 Islamabad)"
            value={searchInput}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => { if (searchInput.length >= 2) setShowDropdown(true); }}
          />

          {showDropdown && (
            <div className="absolute z-50 w-full mt-2 bg-white rounded-xl shadow-lg border border-gray-100 max-h-60 overflow-y-auto">
              {isFetchingSuggestions ? (
                <div className="p-4 text-center text-gray-500 flex justify-center items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-500 mr-2"></div>
                  <span className="text-sm font-medium">Loading suggestions...</span>
                </div>
              ) : suggestions.length > 0 ? (
                <ul className="py-2">
                  {suggestions.map((item) => (
                    <li 
                      key={item.place_id} 
                      className="px-4 py-3 hover:bg-orange-50 cursor-pointer flex items-center transition-colors"
                      onClick={() => handleSelectSuggestion(item)}
                    >
                      <MapPin className="w-5 h-5 mr-3 text-orange-400 flex-shrink-0" />
                      <div className="flex flex-col overflow-hidden">
                        <span className="font-bold text-gray-800 truncate">
                          {item.structured_formatting?.main_text || item.description}
                        </span>
                        {item.structured_formatting?.secondary_text && (
                          <span className="text-xs text-gray-500 truncate">
                            {item.structured_formatting.secondary_text}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 text-center text-gray-500 text-sm font-medium">
                  No results found
                </div>
              )}
            </div>
          )}
        </div>
        
        <button
          onClick={() => handleSearch()}
          className="w-full md:w-auto px-8 py-3 bg-gray-800 hover:bg-gray-900 text-white font-bold rounded-xl shadow-md transition-all whitespace-nowrap active:scale-95"
        >
          Search
        </button>

        <button
          onClick={handleUseMyLocation}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-orange-100 hover:bg-orange-200 text-orange-700 font-bold rounded-xl shadow-sm transition-all whitespace-nowrap active:scale-95 border border-orange-200"
        >
          📍 Use My Location
        </button>
      </div>

      {userLocation && !loading && !errorMsg && (
        <div className="mb-6 px-2">
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Showing results for: <span className="text-orange-600">{locationLabel}</span>
          </p>
        </div>
      )}

      {loading && !errorMsg && (
        <div className="flex items-center justify-center p-12">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mb-4"></div>
            <p className="text-lg text-gray-600 font-medium">Discovering nearby clinics...</p>
          </div>
        </div>
      )}
      
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 p-5 mb-6 rounded-xl shadow-sm flex items-start">
          <p className="text-red-700 font-medium">{errorMsg}</p>
        </div>
      )}

      {!loading && !errorMsg && vets.length === 0 && (
        <div className="text-center p-12 bg-white rounded-xl shadow-sm border border-gray-100 mt-4">
          <p className="text-gray-600 text-lg font-medium">No veterinary clinics found within a 5km radius of this area. Try searching a nearby city.</p>
        </div>
      )}

      {vets.length > 0 && !loading && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {vets.map((vet) => (
            <div 
              key={vet.id}
              onClick={() => onSelectVet(vet)}
              className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 cursor-pointer transition-all duration-300 hover:shadow-lg hover:border-orange-300 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div>
                <h2 className="text-xl font-bold mb-3 text-gray-800 leading-tight">{vet.name}</h2>
                <div className="flex items-start text-gray-500 mb-3">
                  <MapPin className="w-4 h-4 mr-2 mt-1 flex-shrink-0 text-orange-400" />
                  <p className="text-sm leading-relaxed">{vet.vicinity}</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-50">
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1 text-gray-400" />
                  {vet.isOpen === true && (
                    <span className="text-sm tracking-wide font-bold text-green-600">
                      🟢 OPEN
                    </span>
                  )}
                  {vet.isOpen === false && (
                    <span className="text-sm tracking-wide font-bold text-red-600">
                      🔴 CLOSED
                    </span>
                  )}
                  {vet.isOpen === null && (
                    <span className="text-sm tracking-wide font-bold text-gray-400">
                      HOURS UNKNOWN
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold bg-orange-50 text-orange-600 py-1 px-3 rounded-full shadow-sm">
                  {vet.distance} km
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VetList;
