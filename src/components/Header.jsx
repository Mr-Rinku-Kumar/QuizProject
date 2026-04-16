import React from 'react';
import '../styles/Header.css';
import crown from '../assets/crown.svg';

const Header = () => {
  return (
    <header className="header">
      <div className="header-content">
        <div className="logo">
          <img src={crown} alt="Indiastat Quiz" />
          <h1>Daily Quiz</h1>
        </div>
        <div className="tagline">
          <span>Test your knowledge daily</span>
          <small>Earn points & win rewards</small>
        </div>
      </div>
    </header>
  );
};

export default Header;