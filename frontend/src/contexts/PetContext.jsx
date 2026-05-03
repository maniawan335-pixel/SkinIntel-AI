import React, { createContext, useContext, useState, useEffect } from 'react';
import { getPets, addPet, updatePet, deletePet } from '../utils/api';
import { useAuth } from './AuthContext';

const PetContext = createContext();

export const PetProvider = ({ children }) => {
    const [myPets, setMyPets] = useState([]);
    const [loading, setLoading] = useState(false);
    const { isLoggedIn, user } = useAuth();

    const fetchPets = async () => {
        if (!isLoggedIn || !user?.email) return;
        setLoading(true);
        try {
            const pets = await getPets();
            const mappedPets = pets.map(p => ({
                id: p.id,
                name: p.name,
                details: `${p.breed} • ${p.age} • ${p.gender?.toLowerCase() || 'unknown'}`,
                image: p.image ? `http://127.0.0.1:8000${p.image}` : "https://images.unsplash.com/photo-1552053831-71594a27632d?ixlib=rb-4.0.3&auto=format&fit=crop&w=150&q=80",
                breed: p.breed,
                age: p.age,
                weight: p.weight || "N/A",
                gender: p.gender,
                pet_type: p.pet_type
            }));
            setMyPets(mappedPets);
        } catch (error) {
            console.error("Failed to fetch pets", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPets();
    }, [isLoggedIn, user]);

    const handleAddPet = async (petData) => {
        try {
            const formData = new FormData();
            formData.append('name', petData.name);
            formData.append('breed', petData.breed);
            formData.append('age', petData.age);
            formData.append('gender', petData.gender);
            formData.append('pet_type', petData.pet_type || 'Dog');
            
            if (petData.image) {
                formData.append('image', petData.image);
            }

            await addPet(formData);
            await fetchPets();
            return true;
        } catch (err) {
            console.error("Failed to add pet", err);
            throw err;
        }
    };

    const handleUpdatePet = async (id, formData) => {
        try {
            await updatePet(id, formData);
            await fetchPets();
            return true;
        } catch (err) {
            console.error("Failed to update pet", err);
            throw err;
        }
    };

    const handleDeletePet = async (id) => {
        try {
            await deletePet(id);
            setMyPets(myPets.filter(p => p.id !== id));
            return true;
        } catch (err) {
            console.error("Failed to delete pet", err);
            throw err;
        }
    };

    return (
        <PetContext.Provider value={{ myPets, loading, refreshPets: fetchPets, handleAddPet, handleUpdatePet, handleDeletePet }}>
            {children}
        </PetContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePets = () => useContext(PetContext);
