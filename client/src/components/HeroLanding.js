import React, { useState, useRef, useEffect } from 'react';
import './HeroLanding.css';

const HeroLanding = ({ onVerify, onLogin }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setTimeout(() => setMounted(true), 50);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`hero-landing ${mounted ? 'hero-mounted' : ''}`}>
      <div className="hero-card">
        <h1 className="hero-logo">AXIOM</h1>
        <p className="hero-tagline">Blockchain Certificate Verification</p>

        <button className="hero-verify-btn" onClick={onVerify}>
          Verify a Certificate
        </button>

        <div className="hero-login-wrapper" ref={dropdownRef}>
          <button
            className={`hero-login-btn ${dropdownOpen ? 'open' : ''}`}
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            Log In
            <span className={`dropdown-arrow ${dropdownOpen ? 'rotated' : ''}`}>&#9662;</span>
          </button>

          {dropdownOpen && (
            <div className="hero-dropdown">
              <button
                className="hero-dropdown-item university"
                onClick={() => { setDropdownOpen(false); onLogin('university'); }}
              >
                <span className="dropdown-icon">🏛</span>
                <span className="dropdown-text">
                  <span className="dropdown-label">University</span>
                  <span className="dropdown-desc">Mint &amp; manage certificates</span>
                </span>
              </button>
              <button
                className="hero-dropdown-item student"
                onClick={() => { setDropdownOpen(false); onLogin('student'); }}
              >
                <span className="dropdown-icon">🎓</span>
                <span className="dropdown-text">
                  <span className="dropdown-label">Student</span>
                  <span className="dropdown-desc">View your certificates</span>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HeroLanding;
