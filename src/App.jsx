import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './components/AuthContext';
import QuizBox from './components/QuizBox';
import LoginPopup from './components/LoginPopup';
import RegisterPopup from './components/RegisterPopup';
import ThanksPopup from './components/ThanksPopup';
import EditProfilePopup from './components/EditProfilePopup';
import ForgotPasswordPopup from './components/ForgotPasswordPopup';
import ChangePasswordPopup from './components/ChangePasswordPopup';
import ScoreBoard from './components/ScoreBoard';
import './App.css';

function AppContent() {
  const navigate = useNavigate();
  const { user, isLoggedIn, login, logout, updateUser, loading: authLoading } = useAuth();

  // ---------------- POPUP STATES ----------------
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);

  // ---------------- QUIZ MODE ----------------
  const [quizMode, setQuizMode] = useState('quiz');

  // ---------------- REPORT ----------------
  const [weeklyReport, setWeeklyReport] = useState([]);
  const [reportData, setReportData] = useState({
    score: 0,
    points: 0,
    correctAnswers: 0,
    totalQuestions: 0,
    timeTaken: 0,
    quizData: [],
    selectedOptions: {}
  });

  const [isLoading, setIsLoading] = useState(false);

  // ===================================================
  // LOGIN / SIGNUP HANDLERS
  // ===================================================

  const handleLogin = useCallback((userData) => {
    // console.log('App - Login received userData:', userData);
    login(userData);
    setShowLogin(false);
  }, [login]);

  const handleSignupSuccess = useCallback((userData) => {
    // console.log('App - Signup received userData:', userData);
    login(userData);
    setShowRegister(false);
    navigate('/');
    // console.log('App - Welcome! Account created and saved to storage');
  }, [login, navigate]);

  const handleLogout = useCallback(() => {
    logout();
    setQuizMode('quiz');
    navigate('/');
    // console.log('User logged out and storage cleared');
  }, [logout, navigate]);

  // ===================================================
  // PROFILE UPDATE
  // ===================================================

  const handleProfileUpdate = useCallback((updatedUser) => {
    // console.log('App - Profile update received:', updatedUser);
    updateUser(updatedUser);
    setShowEditProfile(false);
  }, [updateUser]);

  // ===================================================
  // FETCH REPORT
  // ===================================================

  const fetchReport = useCallback(async () => {
    if (!isLoggedIn || !user?.email) {
      console.warn("User not logged in or email not found. Report API skipped.");
      return [];
    }

    try {
      const response = await fetch(
        "https://dailyapi.indiastatquiz.com/api/ApiServices/QuizApi",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            Data: [
              {
                type: "getreport",
                uid: user.email,
                examid: 2027,
                sessid: localStorage.getItem('quiz_sessionId') || "638935360552243278"
              }
            ]
          })
        }
      );

      const data = await response.json();
      // console.log("Report API Response:", data);

      if (data?.Status === "success" && Array.isArray(data.Data)) {
        setWeeklyReport(data.Data);
        return data.Data;
      } else {
        setWeeklyReport([]);
        return [];
      }

    } catch (error) {
      console.error("Report API Error:", error);
      setWeeklyReport([]);
      return [];
    }
  }, [user?.email, isLoggedIn]);

  // ===================================================
  // QUIZ SUBMIT
  // ===================================================

  const handleQuizSubmit = useCallback((
    finalScore,
    quizData,
    quizPoints,
    correctCount,
    time,
    selectedOptions
  ) => {
    const newReportData = {
      score: finalScore,
      points: quizPoints,
      correctAnswers: correctCount,
      totalQuestions: quizData.length,
      timeTaken: time || 0,
      quizData: quizData,
      selectedOptions: selectedOptions || {}
    };

    setReportData(newReportData);

    // Create a single report entry for today's quiz
    const todayReport = [{
      totalnoofq: quizData.length,
      correctans: correctCount,
      attemptq: Object.keys(selectedOptions || {}).length,
      ExamDate: new Date().toISOString(),
      name: user?.name || (isLoggedIn ? 'User' : 'Guest User'),
      FinalMarks: quizPoints || 0
    }];

    // Navigate to thankpopup with state
    navigate('/thankpopup', {
      state: {
        weeklyReport: weeklyReport.length > 0 ? weeklyReport : todayReport,
        reportData: newReportData,
        user: user,
        isGuest: !isLoggedIn,
        quizSummary: {
          points: quizPoints,
          correctAnswers: correctCount,
          timeTaken: time || 0,
          attemptedCount: Object.keys(selectedOptions || {}).length,
          totalQuestions: quizData.length
        }
      }
    });

  }, [isLoggedIn, weeklyReport, user, navigate]);

  // ===================================================
  // VIEW REPORT
  // ===================================================

  const handleViewReport = useCallback(async () => {
    if (!isLoggedIn) {
      openPopup('login');
      return;
    }

    try {
      const reports = await fetchReport();

      if (reports && reports.length > 0) {
        navigate('/thankpopup', {
          state: {
            weeklyReport: reports,
            reportData: reports[0],
            user: user,
            isGuest: false
          }
        });
      } else {
        alert('No quiz reports found. Please take a quiz first.');
      }
    } catch (error) {
      console.error('Error fetching report:', error);
      alert('Failed to load report. Please try again.');
    }
  }, [isLoggedIn, user, navigate, fetchReport]);

  // ===================================================
  // VIEW SCOREBOARD
  // ===================================================

  const handleViewScoreBoard = useCallback(() => {
    if (!isLoggedIn) {
      openPopup('login');
      return;
    }
    
    navigate('/scoreBoard');
  }, [isLoggedIn, navigate]);

  // ===================================================
  // PLAY AGAIN
  // ===================================================

  const handlePlayAgain = useCallback(() => {
    setQuizMode('quiz');
    navigate('/');
  }, [navigate]);

  // ===================================================
  // POPUP HANDLER
  // ===================================================

  const openPopup = (type) => {
    setShowLogin(false);
    setShowRegister(false);
    setShowForgotPassword(false);
    setShowEditProfile(false);
    setShowChangePassword(false);

    if (type === 'login') setShowLogin(true);
    if (type === 'register') setShowRegister(true);
    if (type === 'forgot') setShowForgotPassword(true);
    if (type === 'edit') setShowEditProfile(true);
    if (type === 'changePassword') setShowChangePassword(true);
  };

  // ===================================================
  // RETURN
  // ===================================================

  // Agar initial loading chal rahi hai to kuch mat dikhao
  if (authLoading) {
    return (
      <div className="App">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <main className="main-content">
        <Routes>
          <Route path="/" element={
            <QuizBox
              onQuizSubmit={handleQuizSubmit}
              isLoggedIn={isLoggedIn}
              user={user}
              onLogout={handleLogout}
              onRequireLogin={() => openPopup('login')}
              onEditProfile={() => openPopup('edit')}
              onChangePassword={() => openPopup('changePassword')}
              onViewReport={handleViewReport}
              onProfileUpdate={handleProfileUpdate}
              key={user?.id || 'guest'}
            />
          } />
          
          {/* Updated ThanksPopup route with props */}
          <Route 
            path="/thankpopup" 
            element={
              <ThanksPopup 
                onEditProfile={() => openPopup('edit')}
                onChangePassword={() => openPopup('changePassword')}
              />
            } 
          />
          
          {/* Updated ScoreBoard route with ALL required props */}
          <Route 
            path='/scoreBoard' 
            element={
              <ScoreBoard 
                userEmail={user?.email}
                isLoggedIn={isLoggedIn}
                examId={2027}
                user={user}
                onEditProfile={() => openPopup('edit')}
                onChangePassword={() => openPopup('changePassword')}
                onLogout={handleLogout}
                isGuest={!isLoggedIn}
              />
            }
          />
        </Routes>
      </main>

      {/* Popups */}
      {showLogin && (
        <LoginPopup
          onClose={() => setShowLogin(false)}
          onLogin={handleLogin}
          onSwitchToRegister={() => openPopup('register')}
          onSwitchToForgotPassword={() => openPopup('forgot')}
        />
      )}

      {showRegister && (
        <RegisterPopup
          onClose={() => setShowRegister(false)}
          onRegister={handleLogin}
          onSwitchToLogin={() => openPopup('login')}
          onSignupSuccess={handleSignupSuccess}
        />
      )}

      {showEditProfile && (
        <EditProfilePopup
          onClose={() => setShowEditProfile(false)}
          user={user}
          onUpdate={handleProfileUpdate}
        />
      )}

      {showForgotPassword && (
        <ForgotPasswordPopup
          onClose={() => setShowForgotPassword(false)}
        />
      )}

      {showChangePassword && (
        <ChangePasswordPopup
          onClose={() => setShowChangePassword(false)}
          user={user}
          onChangePassword={(result) => {
            // console.log('Password changed:', result);
            // Optional: Show success message or handle post-change logic
          }}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;