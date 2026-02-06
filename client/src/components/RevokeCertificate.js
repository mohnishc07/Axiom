import React, { useState } from 'react';
import { getContract } from '../utils/getContract';
import './RevokeCertificate.css';

const RevokeCertificate = ({ web3, account }) => {
  const [certId, setCertId] = useState('');
  const [certDetails, setCertDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const lookupCertificate = async () => {
    if (!web3 || !account) { setError('Please connect your wallet first.'); return; }
    if (!certId) { setError('Please enter a certificate ID.'); return; }
    setLoading(true); setError(''); setCertDetails(null); setSuccess(null); setShowConfirm(false);
    try {
      const contract = await getContract(web3);
      const cert = await contract.methods.getCert(certId).call();
      const zeroHash = '0x0000000000000000000000000000000000000000000000000000000000000000';
      if (cert[1] === zeroHash) { setError('Certificate not found.'); return; }
      setCertDetails({ id: certId, cid: cert[0], hash: cert[1], student: cert[2], revoked: cert[3] });
    } catch (err) {
      setError('Failed to lookup certificate. ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!certDetails || certDetails.revoked) return;
    setRevoking(true); setError('');
    try {
      const contract = await getContract(web3);
      const tx = await contract.methods.revoke(certId).send({ from: account, gas: 100000 });
      setSuccess({ txHash: tx.transactionHash, certId });
      setCertDetails({ ...certDetails, revoked: true });
      setShowConfirm(false);
    } catch (err) {
      let msg = 'Failed to revoke. ';
      if (err.message.includes('university')) msg += 'Only the university can revoke.';
      else msg += err.message || '';
      setError(msg);
    } finally {
      setRevoking(false);
    }
  };

  const truncateHash = (h) => h ? `${h.slice(0, 10)}...${h.slice(-8)}` : '';
  const truncateAddress = (a) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : '';

  return (
    <div className="revoke-certificate">
      <div className="portal-container">
        <h1 className="portal-title">Revoke Certificate</h1>
        <div className="form-container">
          <div className="form-group">
            <label>Certificate ID</label>
            <div className="lookup-container">
              <input type="number" value={certId} onChange={(e) => setCertId(e.target.value)} placeholder="Enter certificate ID" min="1" disabled={loading || revoking} />
              <button className="lookup-button" onClick={lookupCertificate} disabled={loading || revoking || !certId}>{loading ? 'Looking up...' : 'Lookup'}</button>
            </div>
          </div>
          {certDetails && (
            <div className={`cert-details-card ${certDetails.revoked ? 'revoked' : ''}`}>
              <div className="cert-header">
                <h3>Certificate #{certDetails.id}</h3>
                {certDetails.revoked && <span className="revoked-badge">REVOKED</span>}
              </div>
              <div className="cert-info">
                <div className="info-item"><span className="info-label">CID:</span><span className="info-value">{truncateHash(certDetails.cid)}</span></div>
                <div className="info-item"><span className="info-label">Hash:</span><span className="info-value">{truncateHash(certDetails.hash)}</span></div>
                <div className="info-item"><span className="info-label">Student:</span><span className="info-value">{truncateAddress(certDetails.student)}</span></div>
                <div className="info-item"><span className="info-label">Status:</span><span className={`info-value ${certDetails.revoked ? 'revoked-text' : 'active-text'}`}>{certDetails.revoked ? 'Revoked' : 'Active'}</span></div>
              </div>
              {!certDetails.revoked && !showConfirm && <button className="revoke-button" onClick={() => setShowConfirm(true)}>Revoke Certificate</button>}
              {showConfirm && (
                <div className="confirm-section">
                  <p className="confirm-text">Are you sure you want to revoke Certificate #{certDetails.id}? This cannot be undone.</p>
                  <div className="confirm-buttons">
                    <button className="confirm-button" onClick={handleRevoke} disabled={revoking}>{revoking ? 'Revoking...' : 'Confirm Revoke'}</button>
                    <button className="cancel-button" onClick={() => setShowConfirm(false)} disabled={revoking}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          )}
          {error && <div className="error-message">{error}</div>}
          {success && (
            <div className="success-message">
              <div className="success-icon">✓</div>
              <div className="success-text">
                <strong>Certificate Revoked!</strong>
                <p>Tx: <span className="tx-hash">{success.txHash}</span></p>
                <p>Certificate ID: {success.certId}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RevokeCertificate;
