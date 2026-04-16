import React, { useState, useEffect } from 'react';
import '../styles/Captcha.css'; // Create this CSS file for styling

const Captcha = ({ onVerify, questionId, questionNumber, siteKey }) => {
  const [captchaValue, setCaptchaValue] = useState('');
  const [captchaImage, setCaptchaImage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Generate a simple math captcha or fetch from API
  const generateCaptcha = () => {
    // Simple math captcha
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    const operation = Math.random() > 0.5 ? '+' : '-';
    
    let result;
    if (operation === '+') {
      result = num1 + num2;
    } else {
      result = num1 - num2;
      // Ensure positive result
      if (result < 0) {
        return generateCaptcha(); // Regenerate if negative
      }
    }
    
    const captchaText = `${num1} ${operation} ${num2} = ?`;
    setCaptchaImage(captchaText);
    localStorage.setItem(`captcha_${questionId}_${questionNumber}`, result.toString());
  };

  useEffect(() => {
    generateCaptcha();
  }, [questionId, questionNumber]);

  const handleVerify = () => {
    const correctAnswer = localStorage.getItem(`captcha_${questionId}_${questionNumber}`);
    
    if (captchaValue.trim() === correctAnswer) {
      setError('');
      onVerify(true);
    } else {
      setError('Incorrect captcha. Please try again.');
      generateCaptcha(); // Generate new captcha on failure
      setCaptchaValue('');
    }
  };

  const handleRefresh = () => {
    generateCaptcha();
    setCaptchaValue('');
    setError('');
  };

  return (
    <div className="captcha-wrapper">
      <div className="captcha-box">
        <div className="captcha-header">
          <span>Verification for Question {questionNumber}</span>
          <button className="captcha-refresh" onClick={handleRefresh} title="Refresh Captcha">
            ↻
          </button>
        </div>
        
        <div className="captcha-display">
          {captchaImage}
        </div>
        
        <input
          type="text"
          className="captcha-input"
          placeholder="Enter the result"
          value={captchaValue}
          onChange={(e) => setCaptchaValue(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleVerify()}
        />
        
        {error && <div className="captcha-error">{error}</div>}
        
        <button 
          className="captcha-verify-btn"
          onClick={handleVerify}
          disabled={!captchaValue.trim()}
        >
          Verify
        </button>
      </div>
    </div>
  );
};

export default Captcha;