import React, { useState, useEffect } from 'react';
import { getContract } from '../utils/getContract';
import './CertificateHistory.css';

const CertificateHistory = ({ web3, account }) => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedCert, setSelectedCert] = useState(null);

  useEffect(() => {
    if (web3) loadHistory();
  }, [web3]);

  const loadHistory = async () => {
    if (!web3) { setError('Please connect your wallet first.'); return; }
    setLoading(true); setError('');
    try {
      const contract = await getContract(web3);
      const totalCerts = await contract.methods.getTotalCerts().call();
      if (parseInt(totalCerts) === 0) { setCertificates([]); setLoading(false); return; }
      const events = await contract.getPastEvents('Minted', { fromBlock: 0, toBlock: 'latest' });
      const certPromises = events.map(async (event) => {
        const id = event.returnValues.id;
        const cert = await contract.methods.getCert(id).call();
        const block = await web3.eth.getBlock(event.blockNumber);
        return { id: id.toString(), cid: cert[0], hash: cert[1], student: event.returnValues.student, revoked: cert[3], blockNumber: event.blockNumber, timestamp: block.timestamp, txHash: event.transactionHash };
      });
      const certs = await Promise.all(certPromises);
      certs.sort((a, b) => parseInt(b.id) - parseInt(a.id));
      setCertificates(certs);
    } catch (err) {
      setError('Failed to load history. ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (ts) => ts ? new Date(parseInt(ts) * 1000).toLocaleString() : 'N/A';
  const truncateAddress = (a) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : '';

  return (
    <div className="certificate-history">
      <div className="portal-container">
        <h1 className="portal-title">Certificate History</h1>
        <div className="form-container">
          {loading ? (
            <div className="loading-message">Loading history...</div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : certificates.length === 0 ? (
            <div className="empty-message"><div className="empty-icon">📜</div><p>No certificates minted yet.</p></div>
          ) : (
            <>
              <div className="history-header">
                <p className="total-count">Total: {certificates.length}</p>
                <button className="refresh-button" onClick={loadHistory} disabled={loading}>{loading ? 'Refreshing...' : 'Refresh'}</button>
              </div>
              <div className="history-table">
                <div className="table-header">
                  <div className="col-id">ID</div>
                  <div className="col-student">Student</div>
                  <div className="col-status">Status</div>
                  <div className="col-time">Minted</div>
                  <div className="col-actions">Actions</div>
                </div>
                <div className="table-body">
                  {certificates.map((cert) => (
                    <div key={cert.id} className={`table-row ${cert.revoked ? 'revoked' : ''}`}>
                      <div className="col-id">#{cert.id}</div>
                      <div className="col-student">{truncateAddress(cert.student)}</div>
                      <div className="col-status">{cert.revoked ? <span className="status-badge revoked-badge">REVOKED</span> : <span className="status-badge active-badge">ACTIVE</span>}</div>
                      <div className="col-time">{formatTimestamp(cert.timestamp)}</div>
                      <div className="col-actions"><button className="view-button" onClick={() => setSelectedCert(cert)}>View</button></div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
          {selectedCert && (
            <div className="cert-modal">
              <div className="modal-content">
                <div className="modal-header">
                  <h2>Certificate #{selectedCert.id}</h2>
                  <button className="close-modal-button" onClick={() => setSelectedCert(null)}>×</button>
                </div>
                <div className="modal-body">
                  <div className="modal-detail"><span className="modal-label">CID:</span><span className="modal-value">{selectedCert.cid}</span></div>
                  <div className="modal-detail"><span className="modal-label">Hash:</span><span className="modal-value">{selectedCert.hash}</span></div>
                  <div className="modal-detail"><span className="modal-label">Student:</span><span className="modal-value">{selectedCert.student}</span></div>
                  <div className="modal-detail"><span className="modal-label">Status:</span><span className={`modal-value ${selectedCert.revoked ? 'revoked-text' : 'active-text'}`}>{selectedCert.revoked ? 'Revoked' : 'Active'}</span></div>
                  <div className="modal-detail"><span className="modal-label">Block:</span><span className="modal-value">{selectedCert.blockNumber}</span></div>
                  <div className="modal-detail"><span className="modal-label">Tx Hash:</span><span className="modal-value tx-hash">{selectedCert.txHash}</span></div>
                  <div className="modal-detail"><span className="modal-label">Minted:</span><span className="modal-value">{formatTimestamp(selectedCert.timestamp)}</span></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CertificateHistory;
