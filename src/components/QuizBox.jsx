import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import Progress from './Progress';
import Question from './Question';
import Options from './Options';
import Profile from './Profile';
import WinnerBox from './WinnerBox';
import ThanksPopup from './ThanksPopup';
import Captcha from './Captcha';
import '../styles/QuizBox.css';

const QuizBox = ({
  onQuizSubmit,
  isLoggedIn,
  user,
  onLogout,
  onRequireLogin,
  onEditProfile,
  onChangePassword,
  onViewReport,
  onProfileUpdate,
  apiConfig = {
    baseUrl: 'https://dailyapi.indiastatquiz.com/api/ApiServices/QuizApi',
    examId: 2027,
    langId: 18
  }
}) => {
  const navigate = useNavigate();
  const timerRef = useRef(null);

  // Load saved state from localStorage on initial render
  const loadSavedState = (key, defaultValue) => {
    try {
      const saved = localStorage.getItem(`quiz_${key}`);
      return saved ? JSON.parse(saved) : defaultValue;
    } catch {
      return defaultValue;
    }
  };

  const [currentQuestion, setCurrentQuestion] = useState(() => loadSavedState('currentQuestion', 0));
  const [selectedOptions, setSelectedOptions] = useState(() => loadSavedState('selectedOptions', {}));
  const [totalPoints, setTotalPoints] = useState(() => loadSavedState('totalPoints', 0));
  const [positiveMarks, setPositiveMarks] = useState(() => loadSavedState('positiveMarks', 0));
  const [negativeMarks, setNegativeMarks] = useState(() => loadSavedState('negativeMarks', 0));
  const [negativeMarksCount, setNegativeMarksCount] = useState(() => loadSavedState('negativeMarksCount', 0));
  const [questionMarks, setQuestionMarks] = useState(() => loadSavedState('questionMarks', {}));
  const [questionCorrectness, setQuestionCorrectness] = useState(() => loadSavedState('questionCorrectness', {}));
  const [correctAnswers, setCorrectAnswers] = useState(() => loadSavedState('correctAnswers', 0));
  const [wrongAnswers, setWrongAnswers] = useState(() => loadSavedState('wrongAnswers', 0));
  const [timeTaken, setTimeTaken] = useState(() => loadSavedState('timeTaken', 0));
  const [captchaVerified, setCaptchaVerified] = useState(() => loadSavedState('captchaVerified', false));
  const [questionTimeLeft, setQuestionTimeLeft] = useState(() => loadSavedState('questionTimeLeft', 0));
  const [examTimeLeft, setExamTimeLeft] = useState(() => loadSavedState('examTimeLeft', 0));

  const [showAnswerPopup, setShowAnswerPopup] = useState(false);
  const [popupData, setPopupData] = useState({
    isCorrect: false,
    selectedOption: null,
    correctOption: null,
    apiResponse: null,
    marksEarned: 0
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth <= 768);
  const [quizData, setQuizData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('english');
  const [showThanksPopup, setShowThanksPopup] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [weeklyReport, setWeeklyReport] = useState([]);
  const [answerResults, setAnswerResults] = useState({});
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState(null);
  const [alreadyAttempted, setAlreadyAttempted] = useState(false);
  const [attemptError, setAttemptError] = useState(null);
  const [showAttemptErrorPopup, setShowAttemptErrorPopup] = useState(false);
  const [showReportPopup, setShowReportPopup] = useState(false);
  const [localUser, setLocalUser] = useState(user);
  const [loginClickBlocked, setLoginClickBlocked] = useState(false);
  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const [showCaptcha, setShowCaptcha] = useState(false);
  const [timeFlag, setTimeFlag] = useState(1);
  const [examTotalTime, setExamTotalTime] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [captchaRequired, setCaptchaRequired] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);

  // API Configuration
  const API_URL = apiConfig.baseUrl;
  const EXAM_ID = apiConfig.examId;
  const LANG_ID = apiConfig.langId;
  const BASE_URL = 'https://dailyapi.indiastatquiz.com';

  // Save state to localStorage whenever it changes
  useEffect(() => {
    if (quizStarted && quizData.length > 0 && !alreadyAttempted) {
      const stateToSave = {
        currentQuestion,
        selectedOptions,
        totalPoints,
        positiveMarks,
        negativeMarks,
        negativeMarksCount,
        questionMarks,
        questionCorrectness,
        correctAnswers,
        wrongAnswers,
        timeTaken,
        captchaVerified,
        questionTimeLeft,
        examTimeLeft
      };

      Object.entries(stateToSave).forEach(([key, value]) => {
        localStorage.setItem(`quiz_${key}`, JSON.stringify(value));
      });
      localStorage.setItem('quiz_started', 'true');
    }
  }, [
    currentQuestion, selectedOptions, totalPoints, positiveMarks,
    negativeMarks, negativeMarksCount, questionMarks, questionCorrectness,
    correctAnswers, wrongAnswers, timeTaken, captchaVerified,
    questionTimeLeft, examTimeLeft, quizStarted, quizData.length, alreadyAttempted
  ]);

  // Clear saved state when quiz is submitted
  const clearSavedState = useCallback(() => {
    const keysToRemove = [
      'currentQuestion', 'selectedOptions', 'totalPoints', 'positiveMarks',
      'negativeMarks', 'negativeMarksCount', 'questionMarks', 'questionCorrectness',
      'correctAnswers', 'wrongAnswers', 'timeTaken', 'captchaVerified',
      'questionTimeLeft', 'examTimeLeft', 'started', 'data'
    ];

    keysToRemove.forEach(key => localStorage.removeItem(`quiz_${key}`));
  }, []);

  // Update local user when prop changes
  useEffect(() => {
    setLocalUser(user);
  }, [user]);

  // Generate or load session ID
  useEffect(() => {
    const savedSessionId = localStorage.getItem('quiz_sessionId');
    if (savedSessionId) {
      setSessionId(savedSessionId);
    } else {
      const newSessionId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
      setSessionId(newSessionId);
      localStorage.setItem('quiz_sessionId', newSessionId);
    }
  }, []);

  // Timer effect based on timeFlag
  useEffect(() => {
    // Clear any existing timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    // Don't start timer if already attempted
    if (alreadyAttempted) {
      return;
    }

    // Don't start timer if conditions not met
    if (!isLoggedIn || loading || quizData.length === 0 || isSubmitted ||
      !timerActive) {
      return;
    }

    // Check if current question requires captcha and it's not verified
    const currentQ = quizData[currentQuestion];
    const needsCaptcha = currentQ &&
      currentQ.captchaFlag === 1 &&
      currentQ.captchaQno === (currentQuestion + 1) &&
      !captchaVerified;

    if (needsCaptcha) {
      return;
    }

    // Start timer
    timerRef.current = setInterval(() => {
      if (timeFlag === 0) return;

      if (timeFlag === 1) {
        setQuestionTimeLeft(prev => {
          if (prev <= 1) {
            handleQuestionTimeOut();
            return 0;
          }
          return prev - 1;
        });
      } else if (timeFlag === 2) {
        setExamTimeLeft(prev => {
          if (prev <= 1) {
            handleExamTimeOut();
            return 0;
          }
          return prev - 1;
        });
      }

      setTimeTaken(prev => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [loading, quizData, isSubmitted, alreadyAttempted, timeFlag, timerActive,
    currentQuestion, captchaVerified, isLoggedIn]);

  // Handle question timeout
  const handleQuestionTimeOut = useCallback(() => {
    if (currentQuestion < quizData.length - 1) {
      // Move to next question without answer
      setCurrentQuestion(prev => {
        const nextIndex = prev + 1;
        // Check if next question needs captcha
        const nextQuestion = quizData[nextIndex];
        const nextQuestionNumber = nextIndex + 1;

        if (nextQuestion && nextQuestion.captchaFlag === 1 &&
          nextQuestion.captchaQno === nextQuestionNumber) {
          setShowCaptcha(true);
        }
        return nextIndex;
      });

      // Reset captcha states
      setCaptchaVerified(false);
    } else {
      // Last question - submit quiz
      handleSubmit();
    }
  }, [currentQuestion, quizData]);

  // Handle exam timeout
  const handleExamTimeOut = useCallback(() => {
    handleSubmit();
  }, []);

  // Check if user has already attempted today's exam
  useEffect(() => {
    const checkPreviousAttempt = async () => {
      if (!isLoggedIn || !localUser?.email) {
        setInitialCheckDone(true);
        return;
      }

      try {
        const payload = {
          Data: [
            {
              type: "getquestions",
              examid: EXAM_ID,
              langid: LANG_ID,
              sessid: sessionId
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
          setInitialCheckDone(true);
          return;
        }

        const data = await response.json();

        if (data.Status === "error" && data.Message === "You have Attemted your exam with same date!!") {
          setAlreadyAttempted(true);
          setAttemptError(data.Message);
          setShowAttemptErrorPopup(true);
          clearSavedState();
        }
      } catch (err) {
        console.error('Error checking previous attempt:', err);
      } finally {
        setInitialCheckDone(true);
      }
    };

    checkPreviousAttempt();
  }, [isLoggedIn, localUser, sessionId, API_URL, EXAM_ID, LANG_ID, clearSavedState]);

  // Function to get full image URL
  const getFullImageUrl = useCallback((photoPath) => {
    if (!photoPath) return null;

    if (photoPath.startsWith('data:image') || photoPath.startsWith('http://') ||
      photoPath.startsWith('https://') || photoPath.startsWith('blob:')) {
      return photoPath;
    }

    if (photoPath.startsWith('/9j/') || photoPath.startsWith('iVBOR') ||
      photoPath.startsWith('R0lGOD')) {
      return `data:image/jpeg;base64,${photoPath}`;
    }

    if (photoPath.match(/^[A-Za-z0-9+/=]+$/) && photoPath.length > 100) {
      return `data:image/jpeg;base64,${photoPath}`;
    }

    if (photoPath.startsWith('/')) {
      return `${BASE_URL}${photoPath}`;
    }

    return `${BASE_URL}/${photoPath}`;
  }, [BASE_URL]);

  // Function to determine media type from file extension
  const getMediaType = useCallback((fileName) => {
    if (!fileName || fileName === "noPhoto.png") return null;

    const extension = fileName.split('.').pop().toLowerCase();
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
    const videoExtensions = ['mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv'];
    const audioExtensions = ['mp3', 'wav', 'ogg', 'm4a', 'aac'];

    if (imageExtensions.includes(extension)) return 'image';
    if (videoExtensions.includes(extension)) return 'video';
    if (audioExtensions.includes(extension)) return 'audio';

    return null;
  }, []);

  // Function to find correct option ID
  const findCorrectOptionId = useCallback((options, correctAnswerText) => {
    if (!correctAnswerText) return 'A';

    const cleanText = (text) => {
      if (!text) return '';
      return text.toString()
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
        .replace(/[०१२३४५६७८९]/g, (d) => '0123456789'['०१२३४५६७८९'.indexOf(d)]);
    };

    const cleanCorrectText = cleanText(correctAnswerText);

    for (const option of options) {
      const optionHindiClean = cleanText(option.hindi);
      const optionEnglishClean = cleanText(option.english);

      if (optionHindiClean === cleanCorrectText ||
        optionEnglishClean === cleanCorrectText ||
        cleanCorrectText.includes(optionHindiClean) ||
        cleanCorrectText.includes(optionEnglishClean)) {
        return option.id;
      }
    }

    if (['A', 'B', 'C', 'D'].includes(correctAnswerText)) {
      return correctAnswerText;
    }

    console.warn('Could not match correct answer text:', correctAnswerText);
    return 'A';
  }, []);

  // Map option letter to numeric ID
  const getOptionNumber = useCallback((optionId) => {
    const mapping = { 'A': 1, 'B': 2, 'C': 3, 'D': 4 };
    return mapping[optionId] || 1;
  }, []);

  // Map numeric ID to option letter
  const getOptionLetter = useCallback((optionNumber) => {
    const mapping = { 1: 'A', 2: 'B', 3: 'C', 4: 'D' };
    return mapping[optionNumber] || 'A';
  }, []);

  // Calculate cumulative marks up to current question
  const cumulativeMarks = useMemo(() => {
    let total = 0;
    for (let i = 0; i <= currentQuestion; i++) {
      const questionId = quizData[i]?.id;
      if (questionId && questionMarks[questionId] !== undefined) {
        total += questionMarks[questionId];
      }
    }
    return total;
  }, [currentQuestion, questionMarks, quizData]);

  const previousMarks = useMemo(() => {
    const currentQId = quizData[currentQuestion]?.id;
    return cumulativeMarks - (currentQId ? (questionMarks[currentQId] || 0) : 0);
  }, [cumulativeMarks, currentQuestion, questionMarks, quizData]);

  // Fetch quiz report
  const fetchQuizReport = useCallback(async (specificSessionId = null) => {
    if (!isLoggedIn || !localUser?.email) {
      return null;
    }

    try {
      const payload = {
        Data: [
          {
            type: "getreport",
            uid: localUser.email,
            examid: EXAM_ID,
            sessid: specificSessionId || sessionId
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
        const sortedData = data.Data.sort((a, b) =>
          new Date(b.ExamDate) - new Date(a.ExamDate)
        );

        const transformedData = sortedData.map(item => ({
          totalnoofq: parseInt(item.totalnoofq) || 0,
          correctans: parseInt(item.correctans) || 0,
          attemptq: parseInt(item.attemptq) || 0,
          ExamDate: item.ExamDate,
          name: item.name || localUser?.name || 'User',
          address1: item.address1 || '',
          ReFlag: item.ReFlag || 0,
          FinalMarks: parseFloat(item.FinalMarks) || 0,
          timeUsed: item.timeUsed || ''
        }));

        setWeeklyReport(transformedData);
        setReportData(transformedData[0]);
        return transformedData;
      }

      return null;
    } catch (err) {
      console.error('Error fetching quiz report:', err);
      return null;
    }
  }, [isLoggedIn, localUser, sessionId, API_URL, EXAM_ID]);

  // Submit individual answer to API
  const submitAnswerToApi = useCallback(async (questionId, optionId, timeRemaining, marksEarned, isCorrect) => {
    if (!isLoggedIn || !localUser?.email) {
      return null;
    }

    try {
      const optionNumber = getOptionNumber(optionId);
      const question = quizData.find(q => q.id === questionId);
      const marksToSend = marksEarned || (question?.positiveMarks || 15);
      const correctAnsValue = isCorrect ? "1" : "0";

      const payload = {
        Data: [
          {
            type: "optsubmitans",
            uid: localUser.email,
            examid: EXAM_ID,
            langid: LANG_ID,
            sessid: sessionId,
            qnsid: questionId.toString(),
            optid: optionNumber.toString(),
            rem: timeRemaining?.toString() || "200",
            marks: marksToSend.toString(),
            correctans: correctAnsValue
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

      if (data.Status === "error" && data.Message === "You have Attemted your exam with same date!!") {
        setAlreadyAttempted(true);
        setAttemptError(data.Message);
        setShowAttemptErrorPopup(true);
        return null;
      }

      if (data.Status === "success" && data.Data && data.Data.length > 0) {
        const result = data.Data[0];

        setAnswerResults(prev => ({
          ...prev,
          [questionId]: {
            correctAnswer: correctAnsValue,
            selectedOption: optionId,
            isCorrect: isCorrect,
            marksEarned: parseFloat(result.marks) || marksEarned
          }
        }));

        return { ...data, marksEarned: parseFloat(result.marks) || marksEarned };
      }

      return data;
    } catch (err) {
      console.error('Error submitting answer:', err);
      return null;
    }
  }, [isLoggedIn, localUser, sessionId, API_URL, EXAM_ID, LANG_ID, quizData, getOptionNumber]);

  // Submit final quiz results to API
  const submitQuizResultsToApi = useCallback(async (correctCount, attemptedCount) => {
    if (!isLoggedIn || !localUser?.email) {
      return null;
    }

    try {
      const payload = {
        Data: [
          {
            type: "submitans",
            uid: localUser.email,
            examid: EXAM_ID,
            correctans: correctCount.toString(),
            attemptq: attemptedCount.toString(),
            finalMarks: totalPoints.toString()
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
        const result = data.Data[0];
        setReportData({
          totalnoofq: parseInt(result.totalnoofq) || 0,
          correctans: parseInt(result.correctans) || 0,
          attemptq: parseInt(result.attemptq) || 0,
          ExamDate: result.ExamDate || new Date().toISOString().split('T')[0],
          name: result.name || localUser?.name || 'User',
          address1: result.address1 || '',
          ReFlag: result.ReFlag || 0,
          FinalMarks: parseFloat(result.FinalMarks) || totalPoints,
          timeUsed: result.timeUsed || ''
        });
      }

      return data;
    } catch (err) {
      console.error('Error submitting quiz results:', err);
      return null;
    }
  }, [isLoggedIn, localUser, API_URL, EXAM_ID, totalPoints]);

  // Fetch quiz data from API
  useEffect(() => {
    const fetchQuizData = async () => {
      try {
        setLoading(true);

        // Check if we have saved quiz data
        const savedQuizData = localStorage.getItem('quiz_data');
        if (savedQuizData && !alreadyAttempted) {
          const parsedData = JSON.parse(savedQuizData);
          setQuizData(parsedData);
          setQuizStarted(true);
        }

        const payload = {
          Data: [
            {
              type: "getquestions",
              examid: EXAM_ID,
              langid: LANG_ID,
              sessid: sessionId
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
          throw new Error('Failed to fetch quiz data');
        }

        const data = await response.json();

        if (data.Status === "success" && data.Data && data.Data.length > 0) {
          // Extract time flag from first question
          const firstQuestion = data.Data[0];
          const timeFlagValue = firstQuestion.TimeFlag !== undefined ? parseInt(firstQuestion.TimeFlag) : 1;
          setTimeFlag(timeFlagValue);

          // Set exam total time if timeFlag is 2
          if (timeFlagValue === 2 && firstQuestion.Examtime1) {
            const totalExamTime = parseInt(firstQuestion.Examtime1) || 1800;
            setExamTotalTime(totalExamTime);
            setExamTimeLeft(prev => prev || totalExamTime);
          }

          const transformedData = data.Data.map((item, index) => {
            const options = [
              {
                id: 'A',
                hindi: item.OPT_HND1 || item.OPT_ENG1 || "",
                english: item.OPT_ENG1 || item.OPT_HND1 || "",
                correct: false
              },
              {
                id: 'B',
                hindi: item.OPT_HND2 || item.OPT_ENG2 || "",
                english: item.OPT_ENG2 || item.OPT_HND2 || "",
                correct: false
              },
              {
                id: 'C',
                hindi: item.OPT_HND3 || item.OPT_ENG3 || "",
                english: item.OPT_ENG3 || item.OPT_HND3 || "",
                correct: false
              },
              {
                id: 'D',
                hindi: item.OPT_HND4 || item.OPT_ENG4 || "",
                english: item.OPT_ENG4 || item.OPT_HND4 || "",
                correct: false
              }
            ];

            const correctAnswerText = item.RIGHT_ANS || '';
            const correctOptionId = findCorrectOptionId(options, correctAnswerText);

            options.forEach(opt => {
              opt.correct = (opt.id === correctOptionId);
            });

            const hasMedia = item.UploadFile && item.UploadFile !== "noPhoto.png";
            const mediaType = hasMedia ? getMediaType(item.UploadFile) : null;

            return {
              id: item.QNS_ID || index + 1,
              question: {
                hindi: item.QNS_HND || item.QNS_ENG || "",
                english: item.QNS_ENG || item.QNS_HND || ""
              },
              options: options,
              hasMedia: hasMedia,
              mediaType: mediaType,
              mediaUrl: item.UploadFile_Path || '',
              poster: item.UploadFile_Path || '',
              timeLimit: item.TIME || 45,
              examId: item.Exam_Id,
              set: item.SETS,
              captchaFlag: item.CaptchaFlag !== undefined ? parseInt(item.CaptchaFlag) : 0,
              captchaQno: item.CaptchaQno !== undefined ? parseInt(item.CaptchaQno) : 0,
              rightAns: item.RIGHT_ANS,
              fileName: item.UploadFile,
              positiveMarks: parseFloat(item.PositiveMarks) || 15,
              negativeMarks: parseFloat(item.NegativeMarks) || -5
            };
          });

          setQuizData(transformedData);
          localStorage.setItem('quiz_data', JSON.stringify(transformedData));

          // Start timer after data is loaded (only if not already attempted)
          if (!alreadyAttempted) {
            setTimerActive(true);
            setQuizStarted(true);
          }
        } else {
          setQuizData([]);
        }
      } catch (err) {
        setError(err.message);
        console.error('Error fetching quiz data:', err);
      } finally {
        setLoading(false);
      }
    };

    if (sessionId && !alreadyAttempted) {
      fetchQuizData();
    } else {
      setLoading(false);
    }
  }, [API_URL, EXAM_ID, LANG_ID, sessionId, findCorrectOptionId, getMediaType, alreadyAttempted]);

  // Check captcha requirement when question changes
  useEffect(() => {
    if (quizData.length > 0 && currentQuestion < quizData.length && !alreadyAttempted) {
      const question = quizData[currentQuestion];
      if (question) {
        const questionNumber = currentQuestion + 1;
        const needsCaptcha = question.captchaFlag === 1 && question.captchaQno === questionNumber;

        setCaptchaRequired(needsCaptcha);

        if (needsCaptcha) {
          setShowCaptcha(true);
          setCaptchaVerified(false);
        } else {
          setShowCaptcha(false);
          setCaptchaVerified(true);
          if (timeFlag === 1 && questionTimeLeft === 0) {
            setQuestionTimeLeft(question.timeLimit || 45);
          }
        }
      }
    }
  }, [currentQuestion, quizData, timeFlag, alreadyAttempted]);

  // Handle captcha verification
  const handleCaptchaVerify = useCallback((isVerified) => {
    setCaptchaVerified(isVerified);
    if (isVerified) {
      setShowCaptcha(false);
      if (timeFlag === 1) {
        const question = quizData[currentQuestion];
        setQuestionTimeLeft(question?.timeLimit || 45);
      }
    }
  }, [currentQuestion, quizData, timeFlag]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle profile update
  const handleProfileUpdate = useCallback((updatedUser) => {
    setLocalUser(updatedUser);
    try {
      localStorage.setItem('userData', JSON.stringify(updatedUser));
    } catch (e) {
      console.error('Error saving user data:', e);
    }
    if (onProfileUpdate) {
      onProfileUpdate(updatedUser);
    }
  }, [onProfileUpdate]);

  const processAnswerSubmission = useCallback(async (questionId, optionId) => {
    if (alreadyAttempted) {
      setShowAttemptErrorPopup(true);
      return;
    }

    setSubmittingAnswer(true);

    try {
      const question = quizData.find(q => q.id === questionId);

      if (!question) {
        console.error('Question not found:', questionId);
        return;
      }

      const selectedOption = question.options.find(opt => opt.id === optionId);

      if (!selectedOption) {
        console.error('Selected option not found:', optionId);
        return;
      }

      const correctOption = question.options.find(opt => opt.correct);

      if (!correctOption) {
        console.error('Correct option not found for question:', questionId);
        return;
      }

      const isCorrect = selectedOption.correct;

      let marksEarned = 0;
      if (isCorrect) {
        marksEarned = question.positiveMarks;
      } else {
        marksEarned = question.negativeMarks;
      }

      let apiResponse = null;

      if (isLoggedIn) {
        apiResponse = await submitAnswerToApi(questionId, optionId, 200, marksEarned, isCorrect);

        if (apiResponse === null && alreadyAttempted) {
          setSubmittingAnswer(false);
          return;
        }

        if (apiResponse?.marksEarned !== undefined) {
          marksEarned = apiResponse.marksEarned;
        }
      }

      setSelectedOptions(prev => ({
        ...prev,
        [questionId]: optionId
      }));

      setQuestionMarks(prev => ({
        ...prev,
        [questionId]: marksEarned
      }));

      setQuestionCorrectness(prev => ({
        ...prev,
        [questionId]: isCorrect
      }));

      if (marksEarned > 0) {
        setPositiveMarks(prev => prev + marksEarned);
        setCorrectAnswers(prev => prev + 1);
      } else {
        setNegativeMarks(prev => prev + Math.abs(marksEarned));
        setNegativeMarksCount(prev => prev + 1);
        setWrongAnswers(prev => prev + 1);
      }

      setTotalPoints(prev => prev + marksEarned);

      setPopupData({
        isCorrect,
        selectedOption,
        correctOption,
        apiResponse,
        marksEarned
      });

      setShowAnswerPopup(true);

    } catch (error) {
      console.error('Error in processAnswerSubmission:', error);
    } finally {
      setSubmittingAnswer(false);
    }
  }, [alreadyAttempted, quizData, isLoggedIn, submitAnswerToApi]);

  const handleOptionSelect = useCallback(async (questionId, optionId) => {
    if (alreadyAttempted) {
      setShowAttemptErrorPopup(true);
      return;
    }

    const currentQ = quizData.find(q => q.id === questionId);
    const questionNumber = currentQuestion + 1;
    const needsCaptcha = currentQ &&
      currentQ.captchaFlag === 1 &&
      currentQ.captchaQno === questionNumber &&
      !captchaVerified;

    if (needsCaptcha) {
      setShowCaptcha(true);
      return;
    }

    if (!isLoggedIn) {
      setPendingQuestion({ questionId, optionId });
      setShowLoginPrompt(true);
      onRequireLogin();
      return;
    }

    if (loginClickBlocked) {
      setLoginClickBlocked(false);
      return;
    }

    if (selectedOptions[questionId] || submittingAnswer) {
      return;
    }

    await processAnswerSubmission(questionId, optionId);
  }, [alreadyAttempted, quizData, currentQuestion, captchaVerified, isLoggedIn,
    loginClickBlocked, selectedOptions, submittingAnswer, onRequireLogin, processAnswerSubmission]);

  // Handle successful login
  // Handle successful login/signup - With captcha check but NO auto-submit
  useEffect(() => {
    if (isLoggedIn && pendingQuestion && !alreadyAttempted) {
      // console.log('User logged in - checking captcha but NOT auto-submitting');

      // Check if captcha is needed for the current question
      const question = quizData.find(q => q.id === pendingQuestion.questionId);
      const questionNumber = currentQuestion + 1;
      const needsCaptcha = question &&
        question.captchaFlag === 1 &&
        question.captchaQno === questionNumber &&
        !captchaVerified;

      if (needsCaptcha) {
        // Show captcha if needed
        setShowCaptcha(true);
      }

      // CRITICAL: Clear pending question WITHOUT submitting
      // User must manually select option again
      setPendingQuestion(null);
      setShowLoginPrompt(false);
      setLoginClickBlocked(true);

      // NO processAnswerSubmission call here!
    }
  }, [isLoggedIn, pendingQuestion, captchaVerified, currentQuestion, quizData, alreadyAttempted]);

  const handleClosePopup = useCallback(() => {
    setShowAnswerPopup(false);
  }, []);

  const handleNextQuestion = useCallback(() => {
    if (currentQuestion < quizData.length - 1) {
      const nextIndex = currentQuestion + 1;
      setCurrentQuestion(nextIndex);

      setCaptchaVerified(false);
      setShowCaptcha(false);

      const nextQuestion = quizData[nextIndex];
      const nextQuestionNumber = nextIndex + 1;
      if (nextQuestion && nextQuestion.captchaFlag === 1 &&
        nextQuestion.captchaQno === nextQuestionNumber) {
        setShowCaptcha(true);
      }
    }
    setShowAnswerPopup(false);
  }, [currentQuestion, quizData]);

  const handleSubmit = useCallback(async () => {
    if (submittingQuiz || alreadyAttempted) return;

    setSubmittingQuiz(true);
    setShowAnswerPopup(false);

    try {
      const totalQuestions = quizData.length;
      const attemptedCount = Object.keys(selectedOptions).length;

      let reports = [];

      if (isLoggedIn) {
        await submitQuizResultsToApi(correctAnswers, attemptedCount);
        reports = await fetchQuizReport() || [];
      }

      clearSavedState();

      navigate('/thankpopup', {
        state: {
          weeklyReport: reports.length > 0 ? reports : weeklyReport,
          reportData: reportData || (reports && reports[0]),
          user: localUser,
          isGuest: !isLoggedIn,
          quizSummary: {
            totalPoints,
            positiveMarks,
            negativeMarks,
            negativeMarksCount,
            correctAnswers,
            wrongAnswers,
            timeTaken,
            attemptedCount,
            totalQuestions
          }
        }
      });

      if (onQuizSubmit) {
        onQuizSubmit({
          totalPoints,
          positiveMarks,
          negativeMarks,
          negativeMarksCount,
          quizData,
          correctAnswers,
          wrongAnswers,
          timeTaken,
          attemptedCount,
          totalQuestions
        });
      }

    } catch (error) {
      console.error('Error submitting quiz:', error);
    } finally {
      setSubmittingQuiz(false);
    }
  }, [submittingQuiz, quizData, selectedOptions, isLoggedIn, correctAnswers,
    fetchQuizReport, reportData, weeklyReport, localUser, totalPoints,
    positiveMarks, negativeMarks, negativeMarksCount, wrongAnswers, timeTaken,
    onQuizSubmit, navigate, clearSavedState, submitQuizResultsToApi, alreadyAttempted]);

  const handlePlayAgain = useCallback(() => {
    setCurrentQuestion(0);
    setSelectedOptions({});
    setTotalPoints(0);
    setPositiveMarks(0);
    setNegativeMarks(0);
    setNegativeMarksCount(0);
    setQuestionMarks({});
    setQuestionCorrectness({});
    setIsSubmitted(false);
    setTimeTaken(0);
    setCorrectAnswers(0);
    setWrongAnswers(0);
    setAnswerResults({});
    setReportData(null);
    setWeeklyReport([]);
    setPendingQuestion(null);
    setShowLoginPrompt(false);
    setLoginClickBlocked(false);
    setAlreadyAttempted(false);
    setAttemptError(null);
    setShowCaptcha(false);
    setCaptchaVerified(false);
    setCaptchaRequired(false);
    setTimerActive(true);
    clearSavedState();
    const newSessionId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    setSessionId(newSessionId);
    localStorage.setItem('quiz_sessionId', newSessionId);
    navigate('/');
  }, [navigate, clearSavedState]);

  const handleReviewAnswers = useCallback(() => {
    navigate('/');
    setCurrentQuestion(0);
  }, [navigate]);

  const handleLanguageChange = useCallback((lang) => {
    setSelectedLanguage(lang);
  }, []);

  const handleEditProfileClick = useCallback(() => {
    if (onEditProfile) {
      onEditProfile();
    }
  }, [onEditProfile]);

  const handleChangePasswordClick = useCallback(() => {
    if (onChangePassword) {
      onChangePassword();
    }
  }, [onChangePassword]);

  const handleLogoutClick = useCallback(() => {
    if (onLogout) {
      onLogout();
    }
    navigate('/');
  }, [onLogout, navigate]);

  const handleViewReportClick = useCallback(async () => {
    if (!isLoggedIn) {
      onRequireLogin();
      return;
    }

    try {
      const reports = await fetchQuizReport();

      if (reports && reports.length > 0) {
        navigate('/thankpopup', {
          state: {
            weeklyReport: reports,
            reportData: reports[0],
            user: localUser,
            isGuest: false
          }
        });
      } else {
        alert('No quiz reports found. Please take a quiz first.');
      }

      if (onViewReport) {
        onViewReport(reports);
      }
    } catch (error) {
      console.error('Error fetching report:', error);
      alert('Failed to load report. Please try again.');
    }
  }, [isLoggedIn, onRequireLogin, fetchQuizReport, navigate, localUser, onViewReport]);

  const handleCloseReportPopup = useCallback(() => {
    setShowReportPopup(false);
  }, []);

  const handleCloseAttemptError = useCallback(() => {
    setShowAttemptErrorPopup(false);
  }, []);

  // Render timer based on timeFlag - Show message if already attempted
  const renderTimer = useCallback(() => {
    if (!isLoggedIn) return null;

    // If already attempted, show message instead of timer
    if (alreadyAttempted) {
      return (
        <div className="already-attempted-message" role="alert">
          <div className="message-icon">⚠️</div>
          <div className="message-text">
            <strong>You have already attempted today's exam!</strong>
            <p>Come back tomorrow for new questions.</p>
          </div>
        </div>
      );
    }

    if (timeFlag === 0) return null;

    const currentQ = quizData[currentQuestion];
    const questionNumber = currentQuestion + 1;
    const needsCaptcha = currentQ &&
      currentQ.captchaFlag === 1 &&
      currentQ.captchaQno === questionNumber &&
      !captchaVerified;

    if (needsCaptcha) return null;

    if (timeFlag === 1) {
      const minutes = Math.floor(questionTimeLeft / 60);
      const seconds = questionTimeLeft % 60;
      const timePercentage = (questionTimeLeft / (quizData[currentQuestion]?.timeLimit || 45)) * 100;

      return (
        <div className="question-timer" role="timer" aria-label="Time remaining for this question">
          <div className="timer-label">Time for this question:</div>
          <div className="timer-display">
            <span className="timer-icon" aria-hidden="true">⏱️</span>
            <span className="timer-value">{minutes}:{seconds.toString().padStart(2, '0')}</span>
          </div>
          <div className="timer-progress">
            <div
              className="timer-progress-bar"
              style={{ width: `${timePercentage}%`, backgroundColor: timePercentage < 20 ? '#ff4444' : '#4CAF50' }}
              role="progressbar"
              aria-valuenow={timePercentage}
              aria-valuemin="0"
              aria-valuemax="100"
            ></div>
          </div>
        </div>
      );
    }

    if (timeFlag === 2) {
      const minutes = Math.floor(examTimeLeft / 60);
      const seconds = examTimeLeft % 60;
      const timePercentage = (examTimeLeft / examTotalTime) * 100;

      return (
        <div className="exam-timer" role="timer" aria-label="Total time remaining">
          <div className="timer-label">Total time remaining:</div>
          <div className="timer-display">
            <span className="timer-icon" aria-hidden="true">⏰</span>
            <span className="timer-value">{minutes}:{seconds.toString().padStart(2, '0')}</span>
          </div>
          <div className="timer-progress">
            <div
              className="timer-progress-bar"
              style={{ width: `${timePercentage}%`, backgroundColor: timePercentage < 20 ? '#ff4444' : '#4CAF50' }}
              role="progressbar"
              aria-valuenow={timePercentage}
              aria-valuemin="0"
              aria-valuemax="100"
            ></div>
          </div>
        </div>
      );
    }

    return null;
  }, [isLoggedIn, alreadyAttempted, timeFlag, quizData, currentQuestion, captchaVerified,
    questionTimeLeft, examTimeLeft, examTotalTime]);

  // Render bilingual text
  const renderBilingualText = useCallback((hindiText, englishText) => {
    if (!hindiText && !englishText) return '';

    switch (selectedLanguage) {
      case 'hindi':
        return hindiText || englishText;
      case 'english':
        return englishText || hindiText;
      case 'both':
      default:
        return (
          <>
            {hindiText && <span className="hindi-text">{hindiText}</span>}
            {hindiText && englishText && <br />}
            {englishText && <span className="english-text">{englishText}</span>}
          </>
        );
    }
  }, [selectedLanguage]);

  // Render media based on type
  const renderMedia = useCallback((question) => {
    if (!question.hasMedia || !question.mediaType) return null;

    switch (question.mediaType) {
      case 'image':
        return (
          <img
            src={question.mediaUrl}
            alt="Question media"
            className="question-media"
            loading="lazy"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        );

      case 'video':
        return (
          <video
            src={question.mediaUrl}
            poster={question.poster}
            controls
            className="question-media"
            onError={(e) => {
              console.error('Video failed to load:', question.mediaUrl);
              e.target.style.display = 'none';
            }}
          />
        );

      case 'audio':
        return (
          <div className="audio-container">
            <audio
              src={question.mediaUrl}
              controls
              className="question-audio"
              onError={(e) => {
                console.error('Audio failed to load:', question.mediaUrl);
                e.target.style.display = 'none';
              }}
            >
              Your browser does not support the audio element.
            </audio>
            {question.fileName && (
              <div className="audio-filename">{question.fileName}</div>
            )}
          </div>
        );

      default:
        return null;
    }
  }, []);

  if (loading || !initialCheckDone) {
    return (
      <div className="quiz-container">
        <div className="quiz-box loading-state" role="status" aria-label="Loading quiz">
          <div className="loader"></div>
          <p>Loading quiz questions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="quiz-container">
        <div className="quiz-box error-state" role="alert">
          <div className="error-icon" aria-hidden="true">⚠️</div>
          <h3>Failed to load quiz</h3>
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="btn-retry">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (alreadyAttempted) {
    return (
      <div className="quiz-container">
        <div className="quiz-box error-state" role="alert">
          <h1>Exam Already Attempted</h1>
          <h2 style={{ padding: "1rem 0" }}>
            You've completed today's quiz. New questions will be available tomorrow.
          </h2>
          <p>Keep learning and come back stronger! 💪</p>

          {isLoggedIn && (
            <div className="action-buttons-container">
              <button className="action-btn" onClick={handleEditProfileClick}>
                <i className="fa fa-edit"></i> Edit Profile
              </button>
              <button className="action-btn" onClick={handleChangePasswordClick}>
                <i className="fa fa-lock"></i> Change Password
              </button>
              <button className="action-btn" onClick={handleViewReportClick}>
                <i className="fa fa-chart-bar"></i> View Report
              </button>
              <button className="action-btn" onClick={handleLogoutClick}>
                <i className="fa fa-sign-out"></i> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!quizData.length) {
    return (
      <div className="quiz-container">
        <div className="quiz-box error-state">
          <h1>No Questions Available</h1>
          <p>Please check back later.</p>
        </div>
      </div>
    );
  }

  const currentQuizData = quizData[currentQuestion];

  if (!currentQuizData) {
    return (
      <div className="quiz-container">
        <div className="quiz-box error-state">
          <p>Question data not available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-container">
      <div className="quiz-box">
        <div className="quiz-header">
          <Progress
            current={currentQuestion + 1}
            total={quizData.length}
          />

          <div className="language-selector" role="group" aria-label="Language selection">
            <button
              className={`lang-btn ${selectedLanguage === 'hindi' ? 'active' : ''}`}
              onClick={() => handleLanguageChange('hindi')}
              aria-pressed={selectedLanguage === 'hindi'}
            >
              हिंदी
            </button>
            <button
              className={`lang-btn ${selectedLanguage === 'english' ? 'active' : ''}`}
              onClick={() => handleLanguageChange('english')}
              aria-pressed={selectedLanguage === 'english'}
            >
              English
            </button>
            <button
              className={`lang-btn ${selectedLanguage === 'both' ? 'active' : ''}`}
              onClick={() => handleLanguageChange('both')}
              aria-pressed={selectedLanguage === 'both'}
            >
              Both
            </button>
          </div>

          {isLoggedIn && (
            <Profile
              user={localUser}
              onLogout={handleLogoutClick}
              onEditProfile={handleEditProfileClick}
              onChangePassword={handleChangePasswordClick}
              onViewReport={handleViewReportClick}
              onProfileUpdate={handleProfileUpdate}
              showQuickStats={true}
              variant={isMobileView ? "compact" : "default"}
              key={localUser?.id || 'user-profile'}
            />
          )}

          <div className="points-display">
            <div className="points-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
                  fill="currentColor" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
            <span className="points-value">{totalPoints}</span>
            <span className="points-label">Today's Points</span>
          </div>
        </div>

        {showCaptcha && !alreadyAttempted && (
          <div className="captcha-container">
            <Captcha
              onVerify={handleCaptchaVerify}
              questionId={currentQuizData.id}
              questionNumber={currentQuestion + 1}
              siteKey="your-site-key"
            />
          </div>
        )}

        {renderTimer()}

        <div className="quiz-content">
          <div className="question-container">
            <div className="question-number" aria-label={`Question ${currentQuestion + 1} of ${quizData.length}`}>
              Question {currentQuestion + 1}
            </div>
            <div className="question-text">
              {renderBilingualText(
                currentQuizData.question.hindi,
                currentQuizData.question.english
              )}
            </div>
          </div>

          {currentQuizData.hasMedia && (
            <div className="media-container">
              {renderMedia(currentQuizData)}
            </div>
          )}

          <div className="options-container" role="group" aria-label="Answer options">
            {currentQuizData.options.map((option) => {
              const isSelected = selectedOptions[currentQuizData.id] === option.id;

              const questionNumber = currentQuestion + 1;
              const needsCaptcha = currentQuizData.captchaFlag === 1 &&
                currentQuizData.captchaQno === questionNumber &&
                !captchaVerified;

              const isDisabled = selectedOptions[currentQuizData.id] ||
                submittingAnswer ||
                isSubmitted ||
                alreadyAttempted ||
                needsCaptcha;

              return (
                <button
                  key={option.id}
                  className={`option-btn ${isSelected ? 'selected' : ''} ${submittingAnswer ? 'disabled' : ''} ${alreadyAttempted ? 'attempted' : ''}`}
                  onClick={() => handleOptionSelect(currentQuizData.id, option.id)}
                  disabled={isDisabled}
                  aria-label={`Option ${option.id}: ${option.english || option.hindi}`}
                  aria-pressed={isSelected}
                >
                  <span className="option-letter" aria-hidden="true">{option.id}</span>
                  <span className="option-text">
                    {renderBilingualText(option.hindi, option.english)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="quiz-footer">
          {Object.keys(selectedOptions).length === quizData.length && !isSubmitted && !alreadyAttempted && (
            <button
              className="btn-submit-quiz"
              onClick={handleSubmit}
              disabled={submittingQuiz}
              aria-label={submittingQuiz ? 'Submitting quiz...' : 'Submit Quiz'}
            >
              {submittingQuiz ? 'Submitting...' : 'Submit Quiz'}
            </button>
          )}
        </div>

        <WinnerBox />
      </div>

      {showAnswerPopup && popupData.selectedOption && popupData.correctOption && (
        <div className="answer-popup-overlay" role="dialog" aria-modal="true" aria-label="Answer result">
          <div className={`answer-popup ${popupData.isCorrect ? 'correct-popup' : 'incorrect-popup'}`}>
            <div className="popup-header">
              <div className="popup-icon" aria-hidden="true">
                {popupData.isCorrect ? '✓' : '✗'}
              </div>
              <h3>{popupData.isCorrect ? 'Correct Answer!' : 'Wrong Answer!'}</h3>
            </div>

            <div className="popup-content">
              {popupData.isCorrect ? (
                <div className="answer-details correct-only">
                  <div className="selected-answer correct">
                    <span className="answer-label">Your answer (correct):</span>
                    <span className="answer-value">
                      {popupData.selectedOption.id}. {renderBilingualText(
                        popupData.selectedOption.hindi,
                        popupData.selectedOption.english
                      )}
                    </span>
                  </div>
                  <div className="points-earned positive">
                    +{popupData.marksEarned} points
                  </div>
                </div>
              ) : (
                <div className="answer-details wrong-answer">
                  <div className="selected-answer wrong">
                    <span className="answer-label">Your answer (wrong):</span>
                    <span className="answer-value">
                      {popupData.selectedOption.id}. {renderBilingualText(
                        popupData.selectedOption.hindi,
                        popupData.selectedOption.english
                      )}
                    </span>
                  </div>
                  <div className="correct-answer">
                    <span className="answer-label">Correct answer:</span>
                    <span className="answer-value">
                      {popupData.correctOption.id}. {renderBilingualText(
                        popupData.correctOption.hindi,
                        popupData.correctOption.english
                      )}
                    </span>
                  </div>
                  <div className="points-earned negative">
                    {popupData.marksEarned} points
                  </div>
                </div>
              )}

              <div className="cumulative-popup-marks">
                <hr />
                <div className="cumulative-total">
                  <span>Total Marks So Far:</span>
                  <span className="cumulative-value">{cumulativeMarks} pts</span>
                </div>
              </div>
            </div>

            <div className="popup-footer">
              {currentQuestion < quizData.length - 1 ? (
                <button
                  className="btn-next-popup"
                  onClick={handleNextQuestion}
                  disabled={submittingAnswer}
                >
                  Next Question
                  <span className="arrow-animation" aria-hidden="true">→</span>
                </button>
              ) : (
                <button
                  className="btn-submit-popup"
                  onClick={handleSubmit}
                  disabled={submittingAnswer || submittingQuiz}
                >
                  {submittingQuiz ? (
                    <>
                      <i className="fa fa-spinner fa-spin" aria-hidden="true"></i>
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Quiz
                      <span className="arrow-animation" aria-hidden="true">✓</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showLoginPrompt && !isLoggedIn && (
        <div className="login-prompt-overlay" role="dialog" aria-modal="true" aria-label="Login required">
          <div className="login-prompt">
            <h3>Login Required</h3>
            <p>Please log in to submit your answer and track your progress.</p>
            <p className="login-note"><small>Note: You'll need to select your answer again after logging in.</small></p>
            <button onClick={() => setShowLoginPrompt(false)} className="btn-cancel">
              Cancel
            </button>
          </div>
        </div>
      )}

      {showAttemptErrorPopup && (
        <div className="attempt-error-overlay" role="alert" aria-label="Attempt error">
          <div className="attempt-error-popup">
            <div className="error-icon" aria-hidden="true">⚠️</div>
            <h3>Already Attempted</h3>
            <p>{attemptError || "You have already attempted today's exam. Please come back tomorrow for new questions."}</p>
            <div className="error-actions">
              <button onClick={handleViewReportClick} className="btn-view-report">
                <i className="fa fa-chart-bar" aria-hidden="true"></i> View Report
              </button>
              <button onClick={handleCloseAttemptError} className="btn-close">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

QuizBox.propTypes = {
  onQuizSubmit: PropTypes.func,
  isLoggedIn: PropTypes.bool.isRequired,
  user: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string,
    email: PropTypes.string,
    mobile: PropTypes.string,
    photo: PropTypes.string
  }),
  onLogout: PropTypes.func,
  onRequireLogin: PropTypes.func,
  onEditProfile: PropTypes.func,
  onChangePassword: PropTypes.func,
  onViewReport: PropTypes.func,
  onProfileUpdate: PropTypes.func,
  apiConfig: PropTypes.shape({
    baseUrl: PropTypes.string,
    examId: PropTypes.number,
    langId: PropTypes.number
  })
};

export default QuizBox;