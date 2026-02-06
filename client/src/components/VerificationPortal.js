import React, { useState } from 'react';
import Web3 from 'web3';
import { getContract } from '../utils/getContract';
import VerifiedOverlay from './VerifiedOverlay';
import './VerificationPortal.css';

const VerificationPortal = ({ web3: web3Prop, account }) => {
  const [certId, setCertId] = useState('');
  const [cid, setCid] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(null);
  const [certDetails, setCertDetails] = useState(null);
  const [localWeb3, setLocalWeb3] = useState(null);

  // Create a read-only web3 instance if none provided
  React.useEffect(() => {
    if (!web3Prop) {
      try {
        const provider = new Web3.providers.HttpProvider('http://127.0.0.1:7545');
        setLocalWeb3(new Web3(provider));
      } catch (err) {
        console.error('Failed to create read-only web3:', err);
      }
    }
  }, [web3Prop]);

  const web3 = web3Prop || localWeb3;

  const arrayBufferToHex = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += ('0' + (bytes[i] & 0xFF).toString(16)).slice(-2);
    }
    return '0x' + hex;
  };

  const hashPDF = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const hexString = arrayBufferToHex(e.target.result);
          const hash = Web3.utils.keccak256(hexString);
          resolve(hash);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please upload a PDF file.');
        return;
      }
      setPdfFile(file);
      setError('');
    }
  };

  const handleVerify = async () => {
    if (!web3) {
      setError('Cannot connect to blockchain. Please ensure Ganache is running on port 7545.');
      return;
    }
    if (!certId || !cid || !pdfFile) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');
    setVerified(null);
    setCertDetails(null);

    try {
      const cidHash = Web3.utils.keccak256(cid);
      const pdfHash = await hashPDF(pdfFile);
      const contract = await getContract(web3);

      const cert = await contract.methods.getCert(certId).call();
      const onChainVerify = await contract.methods.verify(certId, pdfHash).call();

      const cidMatch = cidHash === cert[0];
      const hashMatch = pdfHash === cert[1];
      const isVerified = cidMatch && onChainVerify;

      setCertDetails({
        id: certId,
        cid: cert[0],
        hash: cert[1],
        student: cert[2],
        revoked: cert[3]
      });

      if (isVerified) {
        setVerified(true);
      } else {
        setVerified(false);
        let reason = '';
        if (!cidMatch) reason = 'CID does not match.';
        else if (cert[3]) reason = 'Certificate has been revoked.';
        else if (!hashMatch) reason = 'PDF hash does not match.';
        else reason = 'Verification failed.';
        setError(reason);
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError('Failed to verify: ' + (err.message || 'Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="verification-portal">
      <div className="portal-container">
        <h1 className="portal-title">Verify Certificate</h1>

        <div className="form-container">
          <div className="form-group">
            <label htmlFor="certId">Certificate ID</label>
            <input
              type="number"
              id="certId"
              value={certId}
              onChange={(e) => setCertId(e.target.value)}
              placeholder="Enter certificate ID"
              min="1"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="cid">IPFS CID</label>
            <input
              type="text"
              id="cid"
              value={cid}
              onChange={(e) => setCid(e.target.value)}
              placeholder="Enter IPFS CID"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="pdf">Certificate PDF</label>
            <div className="file-upload-area">
              <input
                type="file"
                id="pdf"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                disabled={loading}
                style={{ display: 'none' }}
              />
              <label htmlFor="pdf" className="file-upload-label">
                {pdfFile ? (
                  <span className="file-name">{pdfFile.name}</span>
                ) : (
                  <>
                    <span className="upload-icon">📄</span>
                    <span>Drop PDF here or click to upload</span>
                  </>
                )}
              </label>
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          {verified === false && (
            <div className="not-verified-card">
              <div className="not-verified-icon">✗</div>
              <div className="not-verified-text">
                <strong>Not Verified</strong>
                <p>{error || 'Certificate verification failed.'}</p>
              </div>
            </div>
          )}

          <button
            className="verify-button"
            onClick={handleVerify}
            disabled={loading || !certId || !cid || !pdfFile || !web3}
          >
            {loading ? 'Verifying...' : 'Verify Certificate'}
          </button>
        </div>
      </div>

      {verified === true && certDetails && (
        <VerifiedOverlay
          certDetails={certDetails}
          onClose={() => setVerified(null)}
        />
      )}
    </div>
  );
};

export default VerificationPortal;
