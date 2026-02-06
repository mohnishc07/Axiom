import React, { useState, useEffect } from 'react';
import Web3 from 'web3';
import './LoginScreen.css';

const getAccountLabel = (index, role) => {
  if (role === 'university') {
    return `University Account ${index + 1}`;
  }
  // Student accounts start from index 2 in the full list
  return `Student Account ${index - 1}`;
};

const verifyAccount = async (web3, account) => {
  const challenge = `Sign this message to log in to Axiom: ${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const hexChallenge = web3.utils.utf8ToHex(challenge);
  const signature = await web3.eth.sign(hexChallenge, account);
  const recovered = web3.eth.accounts.recover(challenge, signature);
  if (recovered.toLowerCase() !== account.toLowerCase()) {
    throw new Error('Signature verification failed — recovered address does not match');
  }
  return true;
};

const LoginScreen = ({ role, onLogin, onBack }) => {
  const [accounts, setAccounts] = useState([]);
  const [allAccounts, setAllAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(null);
  const [error, setError] = useState('');
  const [fadeOut, setFadeOut] = useState(false);

  const isUniversity = role === 'university';
  const portalTitle = isUniversity ? 'University Portal' : 'Student Portal';

  useEffect(() => {
    loadAccounts();
  }, [role]);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError('');
      const provider = new Web3.providers.HttpProvider('http://127.0.0.1:7545');
      const web3 = new Web3(provider);
      const fetchedAccounts = await web3.eth.getAccounts();

      if (fetchedAccounts.length === 0) {
        setError('No Ganache accounts found. Is Ganache running on port 7545?');
        setLoading(false);
        return;
      }

      setAllAccounts(fetchedAccounts);

      // Filter based on role
      if (isUniversity) {
        setAccounts(fetchedAccounts.slice(0, 2));
      } else {
        setAccounts(fetchedAccounts.slice(2));
      }
    } catch (err) {
      setError('Failed to connect to Ganache. Make sure it is running on port 7545.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountClick = async (account, originalIndex) => {
    setVerifying(account);
    setError('');

    try {
      const provider = new Web3.providers.HttpProvider('http://127.0.0.1:7545');
      const web3 = new Web3(provider);

      await verifyAccount(web3, account);

      setFadeOut(true);
      setTimeout(() => {
        onLogin(account, web3);
      }, 600);
    } catch (err) {
      setError('Signature verification failed: ' + (err.message || 'Unknown error'));
      setVerifying(null);
    }
  };

  const truncateAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 8)}...${address.slice(-6)}`;
  };

  // Get original index in the full accounts array
  const getOriginalIndex = (acc) => {
    return allAccounts.indexOf(acc);
  };

  return (
    <div className={`login-screen ${fadeOut ? 'fade-out' : ''}`}>
      <div className="login-container">
        {onBack && (
          <button className="login-back-button" onClick={onBack}>
            ← Back to Home
          </button>
        )}
        <h1 className="login-logo">AXIOM</h1>
        <h2 className="login-title">{portalTitle}</h2>
        <p className="login-subtitle">
          Select a {isUniversity ? 'university' : 'student'} account to sign in with Web3 signature verification
        </p>

        {loading && (
          <div className="login-loading">
            <div className="spinner"></div>
            <p>Connecting to Ganache...</p>
          </div>
        )}

        {error && <div className="login-error">{error}</div>}

        {!loading && accounts.length > 0 && (
          <div className="accounts-list">
            {accounts.map((acc) => {
              const origIdx = getOriginalIndex(acc);
              return (
                <button
                  key={acc}
                  className={`account-card ${verifying === acc ? 'verifying' : ''} ${isUniversity ? 'university' : 'student'}`}
                  onClick={() => handleAccountClick(acc, origIdx)}
                  disabled={verifying !== null}
                >
                  <div className="account-card-header">
                    <span className="account-label">{getAccountLabel(origIdx, role)}</span>
                    <span className={`role-badge ${isUniversity ? 'role-university' : 'role-student'}`}>
                      {isUniversity ? 'University' : 'Student'}
                    </span>
                    {verifying === acc && <span className="verifying-badge">Verifying...</span>}
                  </div>
                  <div className="account-address">{truncateAddress(acc)}</div>
                </button>
              );
            })}
          </div>
        )}

        {!loading && accounts.length === 0 && !error && (
          <div className="login-empty">
            <p>No accounts available.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginScreen;
