import React from 'react';
import './VerifiedOverlay.css';

const VerifiedOverlay = ({ certDetails, onClose }) => {
  const truncateHash = (hash) => {
    if (!hash) return '';
    return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
  };

  const truncateAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <div className="verified-overlay">
      <div className="expanding-circle"></div>
      <div className="verified-content">
        <div className="verified-icon">✓</div>
        <h1 className="verified-title">Verified Certificate</h1>

        <div className="verified-details">
          <div className="detail-item">
            <span className="detail-label">Certificate ID</span>
            <span className="detail-value">{certDetails.id}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Student</span>
            <span className="detail-value">{truncateAddress(certDetails.student)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">CID</span>
            <span className="detail-value">{truncateHash(certDetails.cid)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Hash</span>
            <span className="detail-value">{truncateHash(certDetails.hash)}</span>
          </div>
        </div>

        <button className="close-button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};

export default VerifiedOverlay;
