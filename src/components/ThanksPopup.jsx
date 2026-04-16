import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from './AuthContext';
import "../styles/ThanksPopup.css";
import { FaCheckCircle } from "react-icons/fa";
import { GiMedal } from "react-icons/gi";
import WinnerBox from "./WinnerBox";
import Profile from './Profile';
import Progress from './Progress';

function ThanksPopup({
  onEditProfile,
  onChangePassword
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout: authLogout, user: authUser } = useAuth();

  const [weeklyReport, setWeeklyReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processedData, setProcessedData] = useState([]);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth <= 768);
  const [localUser, setLocalUser] = useState(null);

  const [lastWeekTotalMarks, setLastWeekTotalMarks] = useState(null);
  const [lastWeekExamCount, setLastWeekExamCount] = useState(0);

  // Get data from navigation state with proper defaults
  const {
    weeklyReport: initialWeeklyReport = [],
    user: navUser,
    isGuest = false,
    quizSummary
  } = location.state || {};

  // Use auth user if available, otherwise fallback to nav user
  const user = authUser || navUser;

  // Update local user when prop changes
  useEffect(() => {
    setLocalUser(user);
  }, [user]);

  const API_URL = "https://dailyapi.indiastatquiz.com/api/ApiServices/QuizApi";
  const EXAM_ID = 2027;
  const SESSID = "638935360552243278";

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle profile functions
  const handleViewReport = () => {
    window.location.reload();
  };

  const handleLogout = () => {
    // console.log('Logout called from ThanksPopup');
    authLogout();
    navigate('/', { replace: true });
  };

  // These handlers will be passed to Profile component
  const handleEditProfile = (e) => {
    e?.stopPropagation();
    // console.log('Edit Profile clicked from ThanksPopup');
    if (onEditProfile) {
      onEditProfile();
    }
  };

  const handleChangePassword = (e) => {
    e?.stopPropagation();
    // console.log('Change Password clicked from ThanksPopup');
    if (onChangePassword) {
      onChangePassword();
    }
  };

  const handleProfileUpdate = (updatedUser) => {
    setLocalUser(updatedUser);
    try {
      localStorage.setItem('userData', JSON.stringify(updatedUser));
    } catch (e) {
      console.error('Error saving user data:', e);
    }
  };

  // Process API data
  const processReportData = (data) => {
    if (!data || !Array.isArray(data)) return [];

    const uniqueByDate = new Map();
    data.forEach(item => {
      const date = item.ExamDate;
      const existing = uniqueByDate.get(date);

      if (!existing) {
        uniqueByDate.set(date, item);
      } else {
        if (item.FinalMarks !== undefined && existing.FinalMarks === undefined) {
          uniqueByDate.set(date, item);
        } else if (item.FinalMarks !== undefined && existing.FinalMarks !== undefined) {
          if (item.FinalMarks > existing.FinalMarks) {
            uniqueByDate.set(date, item);
          }
        }
      }
    });

    return Array.from(uniqueByDate.values())
      .sort((a, b) => new Date(b.ExamDate) - new Date(a.ExamDate));
  };

  // Extract LastWeekTotalMarks from API response
  const extractLastWeekData = (data) => {
    if (!data || !Array.isArray(data) || data.length === 0) return;

    const firstItem = data[0];

    if (firstItem.LastWeekTotalMarks !== undefined &&
      firstItem.LastWeekTotalMarks !== null) {
      setLastWeekTotalMarks(firstItem.LastWeekTotalMarks);
    } else {
      setLastWeekTotalMarks(null);
    }

    if (firstItem.LastWeekExamCount !== undefined &&
      firstItem.LastWeekExamCount !== null) {
      setLastWeekExamCount(firstItem.LastWeekExamCount);
    } else {
      setLastWeekExamCount(0);
    }
  };

  // Calculate last 7 days points
  const calculateLast7DaysPoints = () => {
    if (processedData.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const last7DaysExams = processedData.filter(item => {
      if (!item.ExamDate) return false;
      const examDate = new Date(item.ExamDate);
      examDate.setHours(0, 0, 0, 0);
      return examDate >= sevenDaysAgo && examDate < today;
    });

    return last7DaysExams.reduce((sum, item) => sum + calculateTotalMarks(item), 0);
  };

  // Calculate last 7 days count
  const calculateLast7DaysCount = () => {
    if (processedData.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return processedData.filter(item => {
      if (!item.ExamDate) return false;
      const examDate = new Date(item.ExamDate);
      examDate.setHours(0, 0, 0, 0);
      return examDate >= sevenDaysAgo && examDate < today;
    }).length;
  };

  // Get display value for last week points
  const getLastWeekPointsDisplay = () => {
    if (lastWeekTotalMarks !== null && lastWeekTotalMarks > 0) {
      return lastWeekTotalMarks;
    }

    if (lastWeekTotalMarks === 0) {
      const ownLast7Days = calculateLast7DaysPoints();
      return ownLast7Days > 0 ? ownLast7Days : 0;
    }

    const ownLast7Days = calculateLast7DaysPoints();
    return ownLast7Days > 0 ? ownLast7Days : 0;
  };

  // Get last week exam count display
  const getLastWeekExamCountDisplay = () => {
    if (lastWeekExamCount > 0) return lastWeekExamCount;
    return calculateLast7DaysCount();
  };

  // Fetch report data from API
  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);

        // If guest user, use the passed data
        if (isGuest || !user?.email) {
          // console.log("Guest user, using passed data");
          const guestData = initialWeeklyReport.length > 0 ? initialWeeklyReport :
            (quizSummary ? [{
              totalnoofq: quizSummary.totalQuestions || 0,
              attemptq: quizSummary.attemptedCount || 0,
              correctans: quizSummary.correctAnswers || 0,
              ExamDate: new Date().toISOString().split('T')[0],
              name: user?.name || 'Guest User',
              FinalMarks: quizSummary.totalPoints || 0,
              positiveMarks: quizSummary.positiveMarks || 0,
              negativeMarks: quizSummary.negativeMarks || 0
            }] : []);

          setWeeklyReport(guestData);
          const processed = processReportData(guestData);
          setProcessedData(processed);

          setLastWeekTotalMarks(calculateLast7DaysPoints());
          setLastWeekExamCount(calculateLast7DaysCount());

          setLoading(false);
          return;
        }

        // For logged in users, fetch from API
        const payload = {
          Data: [
            {
              type: "getreport",
              uid: user.email,
              examid: EXAM_ID,
              sessid: SESSID
            }
          ]
        };

        const response = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.Status === "success" && data.Data && data.Data.length > 0) {
          extractLastWeekData(data.Data);
          const processed = processReportData(data.Data);
          setWeeklyReport(data.Data);
          setProcessedData(processed);
          setError(null);
        } else {
          const fallbackData = initialWeeklyReport.length > 0 ? initialWeeklyReport :
            (quizSummary ? [{
              totalnoofq: quizSummary.totalQuestions || 0,
              attemptq: quizSummary.attemptedCount || 0,
              correctans: quizSummary.correctAnswers || 0,
              ExamDate: new Date().toISOString().split('T')[0],
              name: user?.name || 'User',
              FinalMarks: quizSummary.totalPoints || 0,
              positiveMarks: quizSummary.positiveMarks || 0,
              negativeMarks: quizSummary.negativeMarks || 0
            }] : []);

          setWeeklyReport(fallbackData);
          const processed = processReportData(fallbackData);
          setProcessedData(processed);

          setLastWeekTotalMarks(calculateLast7DaysPoints());
          setLastWeekExamCount(calculateLast7DaysCount());
        }
      } catch (err) {
        console.error('Error fetching report:', err);
        setError(err.message);

        const fallbackData = initialWeeklyReport.length > 0 ? initialWeeklyReport :
          (quizSummary ? [{
            totalnoofq: quizSummary.totalQuestions || 0,
            attemptq: quizSummary.attemptedCount || 0,
            correctans: quizSummary.correctAnswers || 0,
            ExamDate: new Date().toISOString().split('T')[0],
            name: user?.name || 'User',
            FinalMarks: quizSummary.totalPoints || 0,
            positiveMarks: quizSummary.positiveMarks || 0,
            negativeMarks: quizSummary.negativeMarks || 0
          }] : []);

        setWeeklyReport(fallbackData);
        const processed = processReportData(fallbackData);
        setProcessedData(processed);

        setLastWeekTotalMarks(calculateLast7DaysPoints());
        setLastWeekExamCount(calculateLast7DaysCount());
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, [user, isGuest, initialWeeklyReport, quizSummary]);

  // Recalculate last week data when processedData changes
  useEffect(() => {
    if (processedData.length > 0 && lastWeekTotalMarks === null) {
      setLastWeekTotalMarks(calculateLast7DaysPoints());
      setLastWeekExamCount(calculateLast7DaysCount());
    }
  }, [processedData]);

  const handlePlayAgain = () => {
    navigate('/');
  };

  // Calculate total marks
  const calculateTotalMarks = (item) => {
    if (item.FinalMarks !== undefined && item.FinalMarks !== null) {
      return item.FinalMarks;
    }
    return (parseInt(item.correctans) || 0) * 15;
  };

  // Get header points
  const getHeaderPoints = () => {
    if (quizSummary?.totalPoints !== undefined) {
      return quizSummary.totalPoints;
    }
    if (processedData.length > 0) {
      return calculateTotalMarks(processedData[0]);
    }
    return 0;
  };

  // Loading state
  if (loading) {
    return (
      <div className="thanks-wrapper">
        <div className="loading-state">
          <div className="loader"></div>
          <p>Loading your report...</p>
        </div>
      </div>
    );
  }

  if (error && processedData.length === 0) {
    return (
      <div className="thanks-wrapper">
        <h2 className="thanks-title">
          Thanks for participating in our daily quiz!
        </h2>
        <div className="error-message">
          <p>Failed to load report data: {error}</p>
          <button className="primary-btn" onClick={handlePlayAgain}>
            Home
          </button>
        </div>
      </div>
    );
  }

  if (processedData.length === 0) {
    return (
      <div className="thanks-wrapper">
        <h2 className="thanks-title">
          Thanks for participating in our daily quiz!
        </h2>
        <div className="no-data-message">
          <p>No report data available</p>
          <button className="primary-btn" onClick={handlePlayAgain}>
            Home
          </button>
        </div>
      </div>
    );
  }

  // Calculate totals
  const totalQuestions = processedData.reduce(
    (sum, item) => sum + (parseInt(item.totalnoofq) || 0),
    0
  );

  const totalCorrect = processedData.reduce(
    (sum, item) => sum + (parseInt(item.correctans) || 0),
    0
  );

  const totalPoints = processedData.reduce(
    (sum, item) => sum + calculateTotalMarks(item),
    0
  );

  const totalPercentage =
    totalQuestions > 0
      ? Math.round((totalCorrect / totalQuestions) * 100)
      : 0;

  const todayPoints = processedData.length > 0
    ? calculateTotalMarks(processedData[0])
    : 0;

  const todayCorrect = processedData.length > 0
    ? (parseInt(processedData[0].correctans) || 0)
    : 0;

  const todayTotal = processedData.length > 0
    ? (parseInt(processedData[0].totalnoofq) || 0)
    : 0;

  const getDayName = (dateString) => {
    if (!dateString) return "Tuesday";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { weekday: 'long' });
    } catch (e) {
      return "Tuesday";
    }
  };

  const isFirstTimeUser = processedData.length === 1 &&
    new Date(processedData[0].ExamDate).toDateString() === new Date().toDateString();

  return (
    <>
      <div className="quiz-container">
        <div className="thanks-wrapper">
          {/* Quiz Header */}
          <div className="quiz-header">
            <Progress
              current={5}
              total={5}
            />

            {!isGuest && localUser && (
              <Profile
                user={localUser}
                onLogout={handleLogout}
                onEditProfile={handleEditProfile}
                onChangePassword={handleChangePassword}
                onViewReport={handleViewReport}
                onProfileUpdate={handleProfileUpdate}
                showQuickStats={false}
                variant={isMobileView ? "compact" : "default"}
                key={localUser?.id || 'user-profile'}
              />
            )}

            <div className="points-display">
              <div className="points-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                    fill="currentColor" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
              <span className="points-value">{getHeaderPoints()}</span>
              <span className="points-label">Today's Points</span>
            </div>
          </div>

          <h2 className="thanks-title">
            Thanks for participating in our daily quiz!
          </h2>

          {/* Overall Score */}
          <div className="thanks-score">
            <FaCheckCircle className="check-icon" />
            <span className="percent">{totalPercentage}%</span>
            <span className="correct-text">
              {totalCorrect}/{totalQuestions} correct
            </span>
          </div>

          {/* Points Cards */}
          <div className="points-cards">
            <div className="points-card today">
              <div className="medal-icon">
                <GiMedal />
              </div>
              <p>Today's Score</p>
              <h3>{todayPoints}</h3>
              <span className="correct-breakdown">
                {todayCorrect}/{todayTotal} correct
              </span>
            </div>

            <div className="points-card week">
              <div className="medal-icon purple">
                <GiMedal />
              </div>
              <p>Last Week's Points</p>
              <h3 className="last-week-marks">
                {getLastWeekPointsDisplay()}
              </h3>

              {getLastWeekExamCountDisplay() > 0 && (
                <span className="exam-count-badge">
                  {getLastWeekExamCountDisplay()} {
                    getLastWeekExamCountDisplay() === 1 ? 'Quiz' : 'Quizzes'
                  }
                </span>
              )}

              {isFirstTimeUser && getLastWeekExamCountDisplay() === 0 && (
                <span className="no-data-message-small">
                  This is your first quiz! 🎉
                </span>
              )}

              {!isFirstTimeUser && getLastWeekExamCountDisplay() === 0 && (
                <span className="no-data-message-small">
                  No exams in last 7 days
                </span>
              )}
            </div>
          </div>

          {/* Points Table */}
          <div className="points-table">
            <h3>PERFORMANCE HISTORY</h3>

            {processedData.map((item, index) => {
              const totalQ = parseInt(item.totalnoofq) || 0;
              const correct = parseInt(item.correctans) || 0;
              const attempted = parseInt(item.attemptq) || 0;
              const percentage = totalQ > 0 ? Math.round((correct / totalQ) * 100) : 0;
              const marks = calculateTotalMarks(item);
              const isToday = index === 0;

              return (
                <div className={`table-row ${isToday ? 'today-row' : ''}`} key={`${item.ExamDate}-${index}`}>
                  <div className="day">
                    {getDayName(item.ExamDate)}
                    <span className="date-small">
                      {item.ExamDate ? new Date(item.ExamDate).toLocaleDateString() : ""}
                    </span>
                  </div>

                  <div className="table-score">
                    <FaCheckCircle className="small-check" />
                    <span>{percentage}%</span>
                    <span>
                      {correct}/{totalQ} correct
                    </span>
                    {attempted > 0 && attempted !== totalQ && (
                      <span className="attempted-badge">
                        {attempted} attempted
                      </span>
                    )}
                  </div>

                  <div className="points-cell">
                    <GiMedal className="medal-small" />
                    <span className={`points-value ${marks < 0 ? 'negative' : ''}`}>{marks}</span>
                    <span className="points-label">pts</span>
                  </div>
                </div>
              );
            })}

            {/* Total Row */}
            <div className="table-row total">
              <div className="day">
                <strong>TOTAL</strong>
              </div>
              <div className="table-score">
                <FaCheckCircle className="small-check" />
                <span>{totalPercentage}%</span>
                <span>
                  {totalCorrect}/{totalQuestions} correct
                </span>
              </div>
              <div className="points-cell">
                <GiMedal className="medal-small" />
                <span className={`points-value ${totalPoints < 0 ? 'negative' : ''}`}>{totalPoints}</span>
                <span className="points-label">pts</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="action-buttons" style={{ marginTop: "25px", textAlign: "center" }}>
            <button className="primary-btn" onClick={handlePlayAgain}>
              Home
            </button>
          </div>

          {/* Guest Message */}
          {isGuest && (
            <div className="guest-message" style={{
              marginTop: "20px",
              color: "#666",
              fontSize: "14px",
              textAlign: "center",
              padding: "10px",
              background: "#f5f5f5",
              borderRadius: "8px"
            }}>
              <p>✨ Login to track your progress and compete with others! ✨</p>
            </div>
          )}
          <WinnerBox />
        </div>
      </div>
    </>
  );
}

export default ThanksPopup;