import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userRole, setUserRole] = useState('owner');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Load user from local storage on mount
        const storedUser = localStorage.getItem('petCareUser');
        const token = localStorage.getItem('accessToken');
        
        if (storedUser && token) {
            try {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser);
                setUserRole(parsedUser.role || 'owner');
                setIsLoggedIn(true);
            } catch (e) {
                console.error("Failed to parse stored user", e);
                logout();
            }
        }
        setLoading(false);
    }, []);

    const login = (userData, tokens) => {
        setUser(userData);
        setUserRole(userData.role || 'owner');
        setIsLoggedIn(true);
        
        localStorage.setItem('petCareUser', JSON.stringify(userData));
        localStorage.setItem('accessToken', tokens.access);
        localStorage.setItem('refreshToken', tokens.refresh);
    };

    const logout = () => {
        setUser(null);
        setUserRole('owner');
        setIsLoggedIn(false);
        
        localStorage.removeItem('petCareUser');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        
        window.location.href = '/'; // Force redirect to home
    };

    // Update user data in both state and localStorage (e.g. after profile pic change)
    const updateUser = (partialUpdate) => {
        setUser(prev => {
            const updated = { ...prev, ...partialUpdate };
            localStorage.setItem('petCareUser', JSON.stringify(updated));
            return updated;
        });
    };

    const value = {
        user,
        userRole,
        isLoggedIn,
        login,
        logout,
        updateUser,
        loading
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
