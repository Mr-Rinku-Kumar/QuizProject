import React, { useEffect, useState } from 'react';
import '../styles/Feedback.css';

const Feedback = ({ type }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (type) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [type]);

  if (!type || !isVisible) return null;

  const feedbackConfig = {
    correct: {
      icon: 'fa-check-circle',
      title: 'You are Correct!',
      message: 'Great job! Keep it up.',
      color: '#4CAF50'
    },
    incorrect: {
      icon: 'fa-times-circle',
      title: 'Oops! Incorrect',
      message: 'Better luck next time!',
      color: '#f44336'
    }
  };

  const config = feedbackConfig[type];

  return (
    <div 
      className={`feedback-container feedback-${type}`}
      style={{ '--feedback-color': config.color }}
    >
      <div className="feedback-icon">
        <i className={`fa ${config.icon}`}></i>
      </div>
      <div className="feedback-content">
        <div className="feedback-title">{config.title}</div>
        <div className="feedback-message">{config.message}</div>
      </div>
      <div className="feedback-progress"></div>
    </div>
  );
};

export default Feedback;