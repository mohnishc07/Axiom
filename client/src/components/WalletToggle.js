import React, { useState, useRef, useEffect } from 'react';
import Web3 from 'web3';
import './WalletToggle.css';

const GANACHE_URL = 'http://127.0.0.1:7545';

const WalletToggle = ({ walletMode, account, onWalletSwitch }) => {
  const [expanded, setExpanded] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingMode, setPendingMode] = useState(null);
  const [ganacheAccounts, setGanacheAccounts] = useState([]);
  const [ganacheLoading, setGanacheLoading] = useState(false);
  const [metamaskAccount, setMetamaskAccount] = useState('');
  const [metamaskConnecting, setMetamaskConnecting] = useState(false);
  const [error, setError] = useState('');
  const popoverRef = useRef(null);

  // Close popover on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setExpanded(false);
        setShowConfirm(false);
        setPendingMode(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load Ganache accounts when expanded and in ganache mode
  useEffect(() => {
    if (expanded && walletMode === 'ganache') {
      loadGanacheAccounts();
    }
  }, [expanded, walletMode]);

  const loadGanacheAccounts = async () => {
    setGanacheLoading(true);
    setError('');
    try {
      const provider = new Web3.providers.HttpProvider(GANACHE_URL);
      const web3 = new Web3(provider);
      const accounts = await web3.eth.getAccounts();
      setGanacheAccounts(accounts);
    } catch (err) {
      setError('Cannot connect to Ganache on port 7545.');
      setGanacheAccounts([]);
    } finally {
      setGanacheLoading(false);
    }
  };

  const handleToggleClick = () => {
    setExpanded(!expanded);
    setShowConfirm(false);
    setPendingMode(null);
    setError('');
  };

  const handleModeSwitch = (newMode) => {
    if (newMode === walletMode) return;

    // If the user has an active session, confirm before switching
    if (account) {
      setPendingMode(newMode);
      setShowConfirm(true);
    } else {
      performSwitch(newMode);
    }
  };

  const confirmSwitch = () => {
    if (pendingMode) {
      performSwitch(pendingMode);
    }
    setShowConfirm(false);
    setPendingMode(null);
  };

  const cancelSwitch = () => {
    setShowConfirm(false);
    setPendingMode(null);
  };

  const performSwitch = async (newMode) => {
    setError('');
    if (newMode === 'metamask') {
      await connectMetaMask();
    } else {
      // Switch to ganache -- clear everything, go to hero
      onWalletSwitch('ganache', null, '', '');
      setMetamaskAccount('');
      loadGanacheAccounts();
    }
  };

  const connectMetaMask = async () => {
    if (!window.ethereum) {
      setError('MetaMask not detected. Please install the MetaMask extension.');
      return;
    }
    setMetamaskConnecting(true);
    setError('');
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const web3 = new Web3(window.ethereum);
      const selectedAccount = accounts[0];
      setMetamaskAccount(selectedAccount);

      // Determine role: check if the account matches first 2 Ganache accounts
      let role = 'student';
      try {
        const ganacheProvider = new Web3.providers.HttpProvider(GANACHE_URL);
        const ganacheWeb3 = new Web3(ganacheProvider);
        const ganacheAccs = await ganacheWeb3.eth.getAccounts();
        if (ganacheAccs.length >= 2) {
          const isUni = ganacheAccs.slice(0, 2).some(
            (a) => a.toLowerCase() === selectedAccount.toLowerCase()
          );
          if (isUni) role = 'university';
        }
      } catch {
        // If Ganache not running, default to student
      }

      onWalletSwitch('metamask', web3, selectedAccount, role);
      setExpanded(false);
    } catch (err) {
      if (err.code === 4001) {
        setError('MetaMask connection rejected by user.');
      } else {
        setError('Failed to connect MetaMask: ' + (err.message || 'Unknown error'));
      }
    } finally {
      setMetamaskConnecting(false);
    }
  };

  const handleGanacheAccountSelect = async (acc) => {
    setError('');
    try {
      const provider = new Web3.providers.HttpProvider(GANACHE_URL);
      const web3 = new Web3(provider);

      // Determine role
      const allAccounts = await web3.eth.getAccounts();
      const accIndex = allAccounts.indexOf(acc);
      const role = accIndex < 2 ? 'university' : 'student';

      // Verify with eth.sign
      const challenge = `Sign this message to log in to Axiom: ${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const hexChallenge = web3.utils.utf8ToHex(challenge);
      const signature = await web3.eth.sign(hexChallenge, acc);
      const recovered = web3.eth.accounts.recover(challenge, signature);
      if (recovered.toLowerCase() !== acc.toLowerCase()) {
        throw new Error('Signature verification failed');
      }

      onWalletSwitch('ganache', web3, acc, role);
      setExpanded(false);
    } catch (err) {
      setError('Login failed: ' + (err.message || 'Unknown error'));
    }
  };

  const truncateAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getAccountLabel = (index) => {
    if (index < 2) return `Uni ${index + 1}`;
    return `Student ${index - 1}`;
  };

  return (
    <div className="wallet-toggle" ref={popoverRef}>
      {/* Confirmation Modal Overlay */}
      {showConfirm && (
        <div className="wt-confirm-overlay">
          <div className="wt-confirm-modal">
            <p className="wt-confirm-text">
              Switch wallet to <strong>{pendingMode === 'metamask' ? 'MetaMask' : 'Ganache'}</strong>?
              {account && ' You will be logged out of your current session.'}
            </p>
            <div className="wt-confirm-buttons">
              <button className="wt-confirm-btn" onClick={confirmSwitch}>Switch</button>
              <button className="wt-cancel-btn" onClick={cancelSwitch}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Popover */}
      {expanded && !showConfirm && (
        <div className="wt-popover">
          <div className="wt-header">
            <span className="wt-title">Wallet Provider</span>
          </div>

          {/* Toggle Switch */}
          <div className="wt-switch-row">
            <button
              className={`wt-mode-btn ${walletMode === 'ganache' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('ganache')}
            >
              Ganache
            </button>
            <button
              className={`wt-mode-btn ${walletMode === 'metamask' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('metamask')}
            >
              MetaMask
            </button>
          </div>

          {/* Error */}
          {error && <div className="wt-error">{error}</div>}

          {/* Ganache accounts dropdown */}
          {walletMode === 'ganache' && (
            <div className="wt-accounts-section">
              {ganacheLoading ? (
                <div className="wt-loading">Loading accounts...</div>
              ) : ganacheAccounts.length === 0 ? (
                <div className="wt-empty">No accounts found. Is Ganache running?</div>
              ) : (
                <div className="wt-accounts-list">
                  {ganacheAccounts.map((acc, i) => (
                    <button
                      key={acc}
                      className={`wt-account-item ${acc.toLowerCase() === account?.toLowerCase() ? 'selected' : ''}`}
                      onClick={() => handleGanacheAccountSelect(acc)}
                    >
                      <span className={`wt-role-dot ${i < 2 ? 'uni' : 'stu'}`}></span>
                      <span className="wt-acc-label">{getAccountLabel(i)}</span>
                      <span className="wt-acc-addr">{truncateAddress(acc)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MetaMask section */}
          {walletMode === 'metamask' && (
            <div className="wt-metamask-section">
              {metamaskAccount ? (
                <div className="wt-mm-connected">
                  <span className="wt-mm-dot connected"></span>
                  <span className="wt-mm-label">Connected</span>
                  <span className="wt-mm-addr">{truncateAddress(metamaskAccount)}</span>
                </div>
              ) : (
                <button
                  className="wt-mm-connect-btn"
                  onClick={connectMetaMask}
                  disabled={metamaskConnecting}
                >
                  {metamaskConnecting ? 'Connecting...' : 'Connect MetaMask'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsed pill / FAB */}
      <button className="wt-pill" onClick={handleToggleClick}>
        <span className={`wt-pill-dot ${walletMode === 'metamask' ? 'mm' : 'gc'}`}></span>
        <span className="wt-pill-label">
          {walletMode === 'metamask' ? 'MetaMask' : 'Ganache'}
        </span>
        {account && <span className="wt-pill-addr">{truncateAddress(account)}</span>}
      </button>
    </div>
  );
};

export default WalletToggle;
