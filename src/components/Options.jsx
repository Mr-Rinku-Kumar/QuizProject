import React from 'react';
import '../styles/Options.css';

const Options = ({ questionId, options, selectedOption, onSelect }) => {
  const handleOptionClick = (optionId) => {
    if (!selectedOption) {
      onSelect(questionId, optionId);
    }
  };

  return (
    <div className="options-container">
      {options.map((option) => (
        <div 
          key={option.id}
          className={`option-item ${selectedOption === option.id ? 'selected' : ''} ${selectedOption ? (option.correct ? 'correct' : 'incorrect') : ''}`}
          onClick={() => handleOptionClick(option.id)}
        >
          <div className="option-marker">
            <span className="option-letter">{option.id}</span>
          </div>
          <div className="option-content">
            {option.text}
            {selectedOption === option.id && option.correct && (
              <span className="option-feedback">
                <i className="fa fa-check"></i> Correct!
              </span>
            )}
            {selectedOption === option.id && !option.correct && (
              <span className="option-feedback">
                <i className="fa fa-times"></i> Incorrect
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default Options;