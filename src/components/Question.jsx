import React from 'react';
import '../styles/Question.css';

const Question = ({ data, number }) => {
  return (
    <div className="question-container">
      <div className="question-header">
        <span className="question-number">Question {number}</span>
        <div className="question-indicator">
          <div className="indicator-dot active"></div>
          <div className="indicator-line"></div>
          <div className="indicator-dot"></div>
        </div>
      </div>
      
      <div className="question-text">
        {data.question}
      </div>
      
      {data.hasMedia && data.mediaType === 'video' && (
        <div className="question-media">
          <video 
            controls 
            poster={data.poster}
            className="media-player"
          >
            <source src={data.mediaUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
      )}
    </div>
  );
};

export default Question;