import React, { useState, useEffect } from 'react';
import { getContract } from '../utils/getContract';
import './StudentDashboard.css';

const StudentDashboard = ({ web3, account }) => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (web3 && account) loadCertificates();
  }, [web3, account]);

  const loadCertificates = async () => {
    if (!web3 || !account) { setError('Please connect your wallet first.'); return; }
    setLoading(true);
    setError('');
    try {
      const contract = await getContract(web3);
      const certIds = await contract.methods.getStudentCerts(account).call();
      if (certIds.length === 0) { setCertificates([]); setLoading(false); return; }
      const certPromises = certIds.map(async (id) => {
        const cert = await contract.methods.getCert(id).call();
        return { id: id.toString(), cid: cert[0], hash: cert[1], student: cert[2], revoked: cert[3] };
      });
      setCertificates(await Promise.all(certPromises));
    } catch (err) {
      setError('Failed to load certificates. ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  };

  const truncateHash = (h) => h ? `${h.slice(0, 10)}...${h.slice(-8)}` : '';
  const truncateAddress = (a) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : '';

  return (
    <div className="student-dashboard">
      <div className="portal-container">
        <h1 className="portal-title">My Certificates</h1>
        <div className="form-container">
          {!account ? (
            <div className="error-message">Please connect your wallet to view your certificates.</div>
          ) : loading ? (
            <div className="loading-message">Loading certificates...</div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : certificates.length === 0 ? (
            <div className="empty-message"><div className="empty-icon">📜</div><p>You don't have any certificates yet.</p></div>
          ) : (
            <div className="certificates-grid">
              {certificates.map((cert) => (
                <div key={cert.id} className={`cert-card ${cert.revoked ? 'revoked' : ''}`}>
                  <div className="cert-header">
                    <h3>Certificate #{cert.id}</h3>
                    {cert.revoked && <span className="revoked-badge">REVOKED</span>}
                  </div>
                  <div className="cert-details">
                    <div className="detail-item"><span className="detail-label">CID:</span><span className="detail-value">{truncateHash(cert.cid)}</span></div>
                    <div className="detail-item"><span className="detail-label">Hash:</span><span className="detail-value">{truncateHash(cert.hash)}</span></div>
                    <div className="detail-item"><span className="detail-label">Status:</span><span className={`detail-value ${cert.revoked ? 'revoked-text' : 'active-text'}`}>{cert.revoked ? 'Revoked' : 'Active'}</span></div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {account && certificates.length > 0 && (
            <button className="refresh-button" onClick={loadCertificates} disabled={loading}>{loading ? 'Refreshing...' : 'Refresh'}</button>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
