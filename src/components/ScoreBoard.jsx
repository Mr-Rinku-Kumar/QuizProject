import React, { useState, useEffect, useCallback, useMemo } from "react";
import PropTypes from 'prop-types';
import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from "recharts";
import "../styles/ScoreBoard.css";
import Progress from './Progress';
import Profile from './Profile';
import WinnerBox from "./WinnerBox";
import { FaCheckCircle } from "react-icons/fa";
import { GiMedal } from "react-icons/gi";

const COLORS = ["#4f46e5", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4"];

// Helper function to convert month name to number
const monthNameToNumber = (monthName) => {
  const months = {
    'january': 1, 'february': 2, 'march': 3, 'april': 4, 'may': 5, 'june': 6,
    'july': 7, 'august': 8, 'september': 9, 'october': 10, 'november': 11, 'december': 12,
    'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
    'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12
  };

  if (!monthName) return null;
  return months[monthName.toLowerCase()] || null;
};

// Helper function to get month name from number
const getMonthName = (monthValue) => {
  if (!monthValue && monthValue !== 0) return "Unknown";

  // If it's already a string month name, return it
  if (typeof monthValue === 'string' && isNaN(monthValue)) {
    return monthValue;
  }

  // Convert to number if it's a string number
  const month = parseInt(monthValue);

  // Check if it's a valid month (1-12)
  if (isNaN(month) || month < 1 || month > 12) {
    return `Month ${monthValue}`;
  }

  const date = new Date(2000, month - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'long' });
};

const ScoreBoard = ({
  userEmail,
  examId = 2027,
  isLoggedIn = false,
  user,
  onEditProfile,
  onChangePassword,
  onLogout: propLogout,
  isGuest = false
}) => {
  const [apiData, setApiData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedWeek, setSelectedWeek] = useState("");
  const [isMobileView, setIsMobileView] = useState(window.innerWidth <= 768);
  const [localUser, setLocalUser] = useState(user);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Update local user when prop changes
  useEffect(() => {
    setLocalUser(user);
  }, [user]);

  // ================= API CALL =================
  useEffect(() => {
    const fetchScoreboardData = async () => {
      if (!isLoggedIn || !userEmail) {
        setLoading(false);
        setApiData([]);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const response = await fetch("https://dailyapi.indiastatquiz.com/api/ApiServices/QuizApi", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            Data: [
              {
                type: "getUserAllExam",
                uid: userEmail,
                examid: examId,
              },
            ],
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.Status === "success" && Array.isArray(data.Data)) {
          // Process and validate the data
          const processedData = data.Data.map(item => {
            // Parse the exam date
            const examDate = item.examsttime ? new Date(item.examsttime) : new Date();

            // Handle month - could be string name or number
            let monthNumber = null;
            if (item.month) {
              if (typeof item.month === 'string' && isNaN(item.month)) {
                // It's a month name like "November"
                monthNumber = monthNameToNumber(item.month);
              } else {
                // It's a number
                monthNumber = parseInt(item.month);
              }
            }

            return {
              ...item,
              FinalMarks: parseFloat(item.FinalMarks) || 0,
              correctans: parseInt(item.correctans) || 0,
              attemptq: parseInt(item.attemptq) || 0,
              totalnoofq: parseInt(item.totalnoofq) || 0,
              year: item.year || examDate.getFullYear(),
              month: monthNumber, // Store as number for filtering
              monthName: item.month || getMonthName(monthNumber), // Store original or formatted name
              week: item.week || Math.ceil(examDate.getDate() / 7),
              examsttime: item.examsttime || examDate.toISOString()
            };
          });

          setApiData(processedData);
        } else {
          setApiData([]);
          if (data.Message) {
            console.warn('API returned no data:', data.Message);
            setError(null);
          }
        }
      } catch (err) {
        console.error('Failed to fetch scoreboard data:', err);
        setError(err.message);
        setApiData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchScoreboardData();
  }, [userEmail, examId, isLoggedIn]);

  // Handle profile functions
  const handleLogout = () => {
    if (propLogout) {
      propLogout();
    }
  };

  const handleEditProfile = (e) => {
    e?.stopPropagation();
    if (onEditProfile) {
      onEditProfile();
    }
  };

  const handleChangePassword = (e) => {
    e?.stopPropagation();
    if (onChangePassword) {
      onChangePassword();
    }
  };

  const handleViewReport = () => {
    // This will reload the page to go back to ThanksPopup
    window.location.reload();
  };

  const handleViewScoreCard = () => {
    // Already on ScoreBoard, so just close dropdown
    // The Profile component will handle this
  };

  const handleProfileUpdate = (updatedUser) => {
    setLocalUser(updatedUser);
    try {
      localStorage.setItem('userData', JSON.stringify(updatedUser));
    } catch (e) {
      console.error('Error saving user data:', e);
    }
  };

  // ================= HANDLERS =================
  const handleYearChange = useCallback((e) => {
    setSelectedYear(e.target.value);
    setSelectedMonth("");
    setSelectedWeek("");
  }, []);

  const handleMonthChange = useCallback((e) => {
    setSelectedMonth(e.target.value);
    setSelectedWeek("");
  }, []);

  const handleWeekChange = useCallback((e) => {
    setSelectedWeek(e.target.value);
  }, []);

  // ================= CORE LOGIC =================
  const getCurrentData = useCallback(() => {
    if (!apiData.length) return [];

    let filtered = [...apiData];

    if (selectedYear) {
      filtered = filtered.filter((item) => item.year == selectedYear);
    }

    if (selectedMonth) {
      filtered = filtered.filter((item) => item.month == selectedMonth);
    }

    if (selectedWeek) {
      filtered = filtered.filter((item) => item.week == selectedWeek);
    }

    // Determine grouping key based on selection depth
    const groupKey = selectedWeek
      ? "examsttime"
      : selectedMonth
        ? "week"
        : selectedYear
          ? "month"
          : "year";

    const grouped = {};

    filtered.forEach((item) => {
      const examDate = new Date(item.examsttime);
      let key;

      if (groupKey === "examsttime") {
        key = examDate.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      } else if (groupKey === "week") {
        key = `Week ${item.week}`;
      } else if (groupKey === "month") {
        // Use month name for display
        key = getMonthName(item.month);
      } else {
        key = item.year.toString();
      }

      if (!grouped[key]) {
        grouped[key] = {
          name: key,
          totalPoints: 0,
          totalQuizzes: 0,
          totalCorrect: 0,
          totalAttempted: 0,
          totalQuestions: 0,
          sortDate: examDate,
          month: item.month, // Store for sorting
          year: item.year
        };
      }

      grouped[key].totalPoints += item.FinalMarks;
      grouped[key].totalQuizzes += 1;
      grouped[key].totalCorrect += item.correctans;
      grouped[key].totalAttempted += item.attemptq;
      grouped[key].totalQuestions += item.totalnoofq;
    });

    const result = Object.values(grouped).map((item) => ({
      ...item,
      avgPercent: item.totalQuestions
        ? Math.round((item.totalCorrect / item.totalQuestions) * 100)
        : 0,
    }));

    // Sort by date (oldest to newest)
    return result.sort((a, b) => {
      if (groupKey === "month") {
        // Sort months by number
        return (a.month || 0) - (b.month || 0);
      }
      return a.sortDate - b.sortDate;
    });
  }, [apiData, selectedYear, selectedMonth, selectedWeek]);

  // Memoized current data for performance
  const currentData = useMemo(() => getCurrentData(), [getCurrentData]);

  // Calculate total points
  const totalPoints = useMemo(() => {
    return currentData.reduce((sum, item) => sum + item.totalPoints, 0);
  }, [currentData]);

  const renderWrittenData = useCallback(() => {
    if (!currentData.length) {
      return <div className="scoreb-no-data">No quiz data available for your account</div>;
    }

    return currentData.map((item, i) => {
      // Generate a unique key
      const uniqueKey = `${item.name}-${item.sortDate?.getTime() || i}-${i}`;

      return (
        <div key={uniqueKey} className="scoreb-performance-item">
          <div className="scoreb-performance-info">
            <div className="scoreb-date">{item.name}</div>
            <div className="scoreb-status">
              <FaCheckCircle className="small-check" />
              <span>Avg: {item.avgPercent}%</span>
              <span>Quiz: {item.totalQuizzes}</span>
              <span>Correct: {item.totalCorrect}</span>
            </div>
          </div>
          <div className="scoreb-points">
            <GiMedal className="medal-small" />
            <span className="points-value">{item.totalPoints}</span>
            <span className="points-label">pts</span>
          </div>
        </div>
      );
    });
  }, [currentData]);

  // Get unique values for dropdowns with proper sorting
  const uniqueYears = useMemo(() => {
    return [...new Set(apiData.map((item) => item.year))]
      .filter(year => year) // Remove falsy values
      .sort((a, b) => b - a); // Sort descending (newest first)
  }, [apiData]);

  const uniqueMonths = useMemo(() => {
    if (!selectedYear) return [];

    // Get unique month numbers for the selected year
    const months = [...new Set(
      apiData
        .filter((item) => item.year == selectedYear)
        .map((item) => item.month)
    )]
      .filter(month => month) // Remove falsy values
      .sort((a, b) => a - b); // Sort ascending by month number

    // Return as objects with value and label
    return months.map(month => ({
      value: month,
      label: getMonthName(month)
    }));
  }, [apiData, selectedYear]);

  const uniqueWeeks = useMemo(() => {
    if (!selectedYear || !selectedMonth) return [];

    return [...new Set(
      apiData
        .filter(
          (item) =>
            item.year == selectedYear && item.month == selectedMonth
        )
        .map((item) => item.week)
    )]
      .filter(week => week) // Remove falsy values
      .sort((a, b) => a - b); // Sort ascending
  }, [apiData, selectedYear, selectedMonth]);

  // Custom tooltip component
  const CustomTooltip = useCallback(({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="scoreb-tooltip">
          <p className="tooltip-title">{data.name}</p>
          <p className="tooltip-points">Points: {data.totalPoints}</p>
          <p className="tooltip-quizzes">Quizzes: {data.totalQuizzes}</p>
          <p className="tooltip-correct">Correct: {data.totalCorrect}</p>
          <p className="tooltip-percent">Avg: {data.avgPercent}%</p>
        </div>
      );
    }
    return null;
  }, []);

  // If not logged in, show login message
  if (!isLoggedIn) {
    return (
      <div className="quiz-container">
        <div className="scoreb-wrapper">
          <div className="quiz-header">
            <Progress current={5} total={5} />
            <div className="points-display">
              <div className="points-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                    fill="currentColor" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
              <span className="points-value">0</span>
              <span className="points-label">Total Points</span>
            </div>
          </div>
          <div className="scoreb-login-required" role="alert">
            <div className="login-icon">🔒</div>
            <h3>Login Required</h3>
            <p>Please log in to view your personal scoreboard.</p>
          </div>
          <WinnerBox />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="quiz-container">
        <div className="scoreb-wrapper">
          <div className="quiz-header">
            <Progress current={5} total={5} />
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
              <span className="points-value">0</span>
              <span className="points-label">Total Points</span>
            </div>
          </div>
          <div className="scoreb-loading" role="status">
            <div className="loader"></div>
            <p>Loading your performance data...</p>
          </div>
          <WinnerBox />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="quiz-container">
        <div className="scoreb-wrapper">
          <div className="quiz-header">
            <Progress current={5} total={5} />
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
              <span className="points-value">0</span>
              <span className="points-label">Total Points</span>
            </div>
          </div>
          <div className="scoreb-error" role="alert">
            <div className="error-icon">⚠️</div>
            <h3>Failed to load data</h3>
            <p>{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="btn-retry"
            >
              Try Again
            </button>
          </div>
          <WinnerBox />
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-container">
      <div className="scoreb-wrapper">
        {/* Quiz Header - Exactly like ThanksPopup with Profile trigger that shows dropdown menu */}
        <div className="quiz-header">
          {/* <Progress
            current={5}
            total={5}
          /> */}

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
            <span className="points-value">{totalPoints}</span>
            <span className="points-label">Total Points</span>
          </div>
        </div>

        <h2 className="scoreb-title">Your Performance Dashboard</h2>

        {apiData.length === 0 ? (
          <div className="scoreb-no-data" role="status">
            <p>No quiz data available yet. Take your first quiz to see your performance!</p>
            <button
              onClick={() => window.location.href = '/'}
              className="btn-take-quiz"
            >
              Take Quiz Now
            </button>
          </div>
        ) : (
          <>
            <div className="scoreb-dropdowns" role="group" aria-label="Filter options">
              <select
                className="scoreb-dropdown"
                onChange={handleYearChange}
                value={selectedYear}
                aria-label="Select Year"
              >
                <option value="">All Years</option>
                {uniqueYears.map((year) => (
                  <option key={`year-${year}`} value={year}>
                    {year}
                  </option>
                ))}
              </select>

              <select
                className="scoreb-dropdown"
                onChange={handleMonthChange}
                value={selectedMonth}
                disabled={!selectedYear || uniqueMonths.length === 0}
                aria-label="Select Month"
              >
                <option value="">All Months</option>
                {uniqueMonths.map((month) => (
                  <option key={`month-${selectedYear}-${month.value}`} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>

              <select
                className="scoreb-dropdown"
                onChange={handleWeekChange}
                value={selectedWeek}
                disabled={!selectedMonth || uniqueWeeks.length === 0}
                aria-label="Select Week"
              >
                <option value="">All Weeks</option>
                {uniqueWeeks.map((week) => (
                  <option key={`week-${selectedYear}-${selectedMonth}-${week}`} value={week}>
                    Week {week}
                  </option>
                ))}
              </select>
            </div>

            {currentData.length === 0 ? (
              <div className="scoreb-no-data" role="status">
                <p>No data available for the selected filters</p>
              </div>
            ) : (
              <>
                <div className="scoreb-row">
                  <div className="scoreb-chart">
                    <ResponsiveContainer width="100%" height={300} className="ResponsiveContainer">
                      <PieChart>
                        <Pie
                          data={currentData}
                          dataKey="totalPoints"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius="80%"
                          label={!isMobileView}   // ✅ FIX
                          isAnimationActive={true}
                        >
                          {currentData.map((entry, index) => (
                            <Cell
                              key={index}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="scoreb-list" role="list" aria-label="Performance items">
                    {renderWrittenData()}
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {/* Guest Message - Exactly like ThanksPopup */}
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

        {/* WinnerBox - Exactly like ThanksPopup */}
        <WinnerBox />
      </div>
    </div>
  );
};

ScoreBoard.propTypes = {
  userEmail: PropTypes.string,
  examId: PropTypes.number,
  isLoggedIn: PropTypes.bool,
  user: PropTypes.object,
  onEditProfile: PropTypes.func,
  onChangePassword: PropTypes.func,
  onLogout: PropTypes.func,
  isGuest: PropTypes.bool
};

ScoreBoard.defaultProps = {
  examId: 2027,
  isLoggedIn: false,
  isGuest: false
};

export default ScoreBoard;