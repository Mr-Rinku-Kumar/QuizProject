import React from 'react';
import '../styles/Progress.css';

const Progress = ({ current, total }) => {
  const percentage = (current / total) * 100;

  return (
    <div className="progress-container">
      <div className="progress-header">
        <div className="progress-number">
          <span className="current">{current}</span>
          <span className="total">/{total}</span>
        </div>
        <div className="progress-label">Question</div>
      </div>
      
      <div className="progress-bar">
        <div 
          className="progress-fill"
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
      
      {/* <div className="progress-stats">
        <span className="completed">{current} of {total} completed</span>
        <span className="percentage">{Math.round(percentage)}%</span>
      </div> */}
    </div>
  );
};

export default Progress;