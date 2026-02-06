import React, { useState } from 'react';
import Web3 from 'web3';
import { getContract } from '../utils/getContract';
import './UniversityPortal.css';

const UniversityPortal = ({ web3, account }) => {
  const [cid, setCid] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [studentAddress, setStudentAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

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

  const isValidAddress = (address) => Web3.utils.isAddress(address);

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

  const handleMint = async () => {
    if (!web3 || !account) {
      setError('Please connect your wallet first.');
      return;
    }
    if (!cid || !pdfFile || !studentAddress) {
      setError('Please fill in all fields.');
      return;
    }
    if (!isValidAddress(studentAddress)) {
      setError('Invalid student wallet address.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/1a08ea83-2da6-4db4-b3c0-0dd8e927e452',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'UniversityPortal.js:handleMint:pre',message:'Mint attempt',data:{account,accountLower:account?.toLowerCase()},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1,H2,H3'})}).catch(()=>{});
      // #endregion
      const cidHash = Web3.utils.keccak256(cid);
      const pdfHash = await hashPDF(pdfFile);
      const contract = await getContract(web3);

      // #region agent log
      const isUniv = await contract.methods.isUniversity(account).call();
      const netId = await web3.eth.net.getId();
      fetch('http://127.0.0.1:7242/ingest/1a08ea83-2da6-4db4-b3c0-0dd8e927e452',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'UniversityPortal.js:handleMint:contract',message:'Contract isUniversity check',data:{account,isUniversity:isUniv,networkId:netId},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'H1,H2,H3,H4'})}).catch(()=>{});
      // #endregion

      const tx = await contract.methods.mint(cidHash, pdfHash, studentAddress).send({
        from: account,
        gas: 300000
      });

      const mintedEvent = tx.events.Minted || tx.events[0];
      const certId = mintedEvent ? mintedEvent.returnValues.id : 'N/A';

      setSuccess({ txHash: tx.transactionHash, certId: certId });
      setCid('');
      setPdfFile(null);
      setStudentAddress('');
    } catch (err) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/1a08ea83-2da6-4db4-b3c0-0dd8e927e452',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'UniversityPortal.js:handleMint:catch',message:'Mint failed',data:{account,errMsg:err?.message,errCode:err?.code},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H5'})}).catch(()=>{});
      // #endregion
      console.error('Minting error:', err);
      let errorMessage = 'Failed to mint certificate. ';
      if (err.message.includes('revert')) {
        if (err.message.includes('university')) errorMessage += 'Only the university account can mint.';
        else errorMessage += 'Transaction was rejected.';
      } else {
        errorMessage += err.message || 'Please try again.';
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="university-portal">
      <div className="portal-container">
        <h1 className="portal-title">Mint a Certificate</h1>
        <div className="form-container">
          <div className="form-group">
            <label htmlFor="cid">IPFS CID</label>
            <input type="text" id="cid" value={cid} onChange={(e) => setCid(e.target.value)} placeholder="Enter IPFS CID" disabled={loading} />
          </div>
          <div className="form-group">
            <label htmlFor="pdf">Certificate PDF</label>
            <div className="file-upload-area">
              <input type="file" id="pdf" accept=".pdf,application/pdf" onChange={handleFileChange} disabled={loading} style={{ display: 'none' }} />
              <label htmlFor="pdf" className="file-upload-label">
                {pdfFile ? <span className="file-name">{pdfFile.name}</span> : <><span className="upload-icon">📄</span><span>Drop PDF here or click to upload</span></>}
              </label>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="studentAddress">Student Wallet Address</label>
            <input type="text" id="studentAddress" value={studentAddress} onChange={(e) => setStudentAddress(e.target.value)} placeholder="0x..." disabled={loading} />
          </div>
          {error && <div className="error-message">{error}</div>}
          {success && (
            <div className="success-message">
              <div className="success-icon">✓</div>
              <div className="success-text">
                <strong>Certificate Minted Successfully!</strong>
                <p>Transaction Hash: <span className="tx-hash">{success.txHash}</span></p>
                <p>Auto-assigned Certificate ID: {success.certId}</p>
              </div>
            </div>
          )}
          <button className="mint-button" onClick={handleMint} disabled={loading || !cid || !pdfFile || !studentAddress}>
            {loading ? 'Minting...' : 'Mint Certificate'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UniversityPortal;
