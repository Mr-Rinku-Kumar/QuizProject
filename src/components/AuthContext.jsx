import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check for saved user on app load
  useEffect(() => {
    const loadUserFromStorage = () => {
      try {
        const savedUser = localStorage.getItem('quizUser');
        const savedAuth = localStorage.getItem('isLoggedIn');
        
        // console.log('AuthContext - Loading from storage:', { savedAuth, hasUser: !!savedUser });
        
        if (savedAuth === 'true' && savedUser) {
          const userData = JSON.parse(savedUser);
          setUser(userData);
          setIsLoggedIn(true);
          // console.log('AuthContext - User loaded:', userData.email);
        }
      } catch (error) {
        console.error('AuthContext - Error loading user:', error);
        // Clear invalid data
        localStorage.removeItem('quizUser');
        localStorage.removeItem('isLoggedIn');
      } finally {
        setLoading(false);
      }
    };

    loadUserFromStorage();
  }, []);

  const login = (userData, token) => {
    // console.log('AuthContext - Login called with:', userData.email);
    
    // Ensure userData has all required fields
    const userToStore = {
      id: userData.id || userData.Id || userData.userId || userData.UserId || '',
      name: userData.name || userData.Name || '',
      email: userData.email || userData.Email || '',
      mobile: userData.mobile || userData.Mobile || '',
      photo: userData.photo || userData.Photo || userData.avatar || userData.profilePic || '',
      role: userData.role || userData.Role || 'user'
    };

    setUser(userToStore);
    setIsLoggedIn(true);
    
    // Save to localStorage
    localStorage.setItem('quizUser', JSON.stringify(userToStore));
    localStorage.setItem('isLoggedIn', 'true');
    
    if (token) {
      localStorage.setItem('authToken', token);
    }
    
    // console.log('AuthContext - User logged in and saved');
  };

  const logout = () => {
    // console.log('AuthContext - Logout called');
    setUser(null);
    setIsLoggedIn(false);
    
    // Clear localStorage
    localStorage.removeItem('quizUser');
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('authToken');
    localStorage.removeItem('quiz_sessionId');
    
    // Clear any quiz data
    const keysToRemove = [
      'quiz_currentQuestion', 'quiz_selectedOptions', 'quiz_totalPoints',
      'quiz_positiveMarks', 'quiz_negativeMarks', 'quiz_negativeMarksCount',
      'quiz_questionMarks', 'quiz_questionCorrectness', 'quiz_correctAnswers',
      'quiz_wrongAnswers', 'quiz_timeTaken', 'quiz_captchaVerified',
      'quiz_questionTimeLeft', 'quiz_examTimeLeft', 'quiz_started', 'quiz_data'
    ];
    
    keysToRemove.forEach(key => localStorage.removeItem(key));
  };

  const updateUser = (userData) => {
    // console.log('AuthContext - Updating user:', userData.email);
    
    const updatedUser = {
      ...user,
      ...userData,
      // Ensure photo is properly handled
      photo: userData.photo || userData.Photo || user.photo || ''
    };

    setUser(updatedUser);
    setIsLoggedIn(true);
    localStorage.setItem('quizUser', JSON.stringify(updatedUser));
    
    // console.log('AuthContext - User updated');
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoggedIn,
      login, 
      logout, 
      updateUser, 
      loading 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};