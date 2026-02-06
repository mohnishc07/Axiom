import React, { useState } from 'react';
import Web3 from 'web3';
import { getContract } from '../utils/getContract';
import './BatchMintPortal.css';

const BatchMintPortal = ({ web3, account }) => {
  const [rows, setRows] = useState([{ id: 1, cid: '', pdfFile: null, studentAddress: '' }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [hashingProgress, setHashingProgress] = useState(0);

  const arrayBufferToHex = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) hex += ('0' + (bytes[i] & 0xFF).toString(16)).slice(-2);
    return '0x' + hex;
  };

  const hashPDF = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try { resolve(Web3.utils.keccak256(arrayBufferToHex(e.target.result))); }
        catch (err) { reject(err); }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const addRow = () => {
    const newId = Math.max(...rows.map(r => r.id), 0) + 1;
    setRows([...rows, { id: newId, cid: '', pdfFile: null, studentAddress: '' }]);
  };

  const removeRow = (id) => { if (rows.length > 1) setRows(rows.filter(r => r.id !== id)); };
  const updateRow = (id, field, value) => setRows(rows.map(r => r.id === id ? { ...r, [field]: value } : r));

  const handleBatchMint = async () => {
    if (!web3 || !account) { setError('Please connect your wallet first.'); return; }
    for (const row of rows) {
      if (!row.cid || !row.pdfFile || !row.studentAddress) { setError(`Row ${row.id}: Fill all fields.`); return; }
      if (!Web3.utils.isAddress(row.studentAddress)) { setError(`Row ${row.id}: Invalid address.`); return; }
    }
    setLoading(true); setError(''); setSuccess(null); setHashingProgress(0);
    try {
      const cids = [], hashes = [], students = [];
      for (let i = 0; i < rows.length; i++) {
        cids.push(Web3.utils.keccak256(rows[i].cid));
        hashes.push(await hashPDF(rows[i].pdfFile));
        students.push(rows[i].studentAddress);
        setHashingProgress(Math.round(((i + 1) / rows.length) * 100));
      }
      const contract = await getContract(web3);
      const tx = await contract.methods.batchMint(cids, hashes, students).send({ from: account, gas: 500000 + (rows.length * 100000) });
      const mintedEvents = tx.events.Minted ? (Array.isArray(tx.events.Minted) ? tx.events.Minted : [tx.events.Minted]) : [];
      const certIds = mintedEvents.map(e => e.returnValues ? e.returnValues.id : 'N/A');
      setSuccess({ txHash: tx.transactionHash, certIds, students });
      setRows([{ id: 1, cid: '', pdfFile: null, studentAddress: '' }]);
      setHashingProgress(0);
    } catch (err) {
      setError('Failed to batch mint. ' + (err.message || ''));
      setHashingProgress(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="batch-mint-portal">
      <div className="portal-container">
        <h1 className="portal-title">Batch Mint Certificates</h1>
        <div className="form-container">
          {rows.map((row) => (
            <div key={row.id} className="batch-row">
              <div className="row-header">
                <h3>Certificate {row.id}</h3>
                {rows.length > 1 && <button className="remove-row-button" onClick={() => removeRow(row.id)} disabled={loading}>Remove</button>}
              </div>
              <div className="form-group">
                <label>IPFS CID</label>
                <input type="text" value={row.cid} onChange={(e) => updateRow(row.id, 'cid', e.target.value)} placeholder="Enter IPFS CID" disabled={loading} />
              </div>
              <div className="form-group">
                <label>Certificate PDF</label>
                <div className="file-upload-area">
                  <input type="file" id={`pdf-${row.id}`} accept=".pdf" onChange={(e) => updateRow(row.id, 'pdfFile', e.target.files[0])} disabled={loading} style={{ display: 'none' }} />
                  <label htmlFor={`pdf-${row.id}`} className="file-upload-label">
                    {row.pdfFile ? <span className="file-name">{row.pdfFile.name}</span> : <><span className="upload-icon">📄</span><span>Click to upload</span></>}
                  </label>
                </div>
              </div>
              <div className="form-group">
                <label>Student Wallet Address</label>
                <input type="text" value={row.studentAddress} onChange={(e) => updateRow(row.id, 'studentAddress', e.target.value)} placeholder="0x..." disabled={loading} />
              </div>
            </div>
          ))}
          <button className="add-row-button" onClick={addRow} disabled={loading}>+ Add Row</button>
          {hashingProgress > 0 && hashingProgress < 100 && (
            <div className="progress-container">
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${hashingProgress}%` }}></div></div>
              <p className="progress-text">Hashing files... {hashingProgress}%</p>
            </div>
          )}
          {error && <div className="error-message">{error}</div>}
          {success && (
            <div className="success-message">
              <div className="success-icon">✓</div>
              <div className="success-text">
                <strong>Batch Mint Successful!</strong>
                <p>Tx: <span className="tx-hash">{success.txHash}</span></p>
                <p>Certificates: {success.certIds.length}</p>
                <div className="cert-ids-list">{success.certIds.map((id, i) => <div key={i} className="cert-id-item">#{id} → {success.students[i].slice(0,10)}...</div>)}</div>
              </div>
            </div>
          )}
          <button className="batch-mint-button" onClick={handleBatchMint} disabled={loading || rows.some(r => !r.cid || !r.pdfFile || !r.studentAddress)}>
            {loading ? 'Minting...' : `Batch Mint ${rows.length} Certificate${rows.length > 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BatchMintPortal;
