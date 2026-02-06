import React, { useState, useCallback } from 'react';
import HeroLanding from './components/HeroLanding';
import LoginScreen from './components/LoginScreen';
import VerificationPortal from './components/VerificationPortal';
import UniversityPortal from './components/UniversityPortal';
import StudentDashboard from './components/StudentDashboard';
import BatchMintPortal from './components/BatchMintPortal';
import RevokeCertificate from './components/RevokeCertificate';
import CertificateHistory from './components/CertificateHistory';
import WalletToggle from './components/WalletToggle';
import './App.css';

function App() {
  const [view, setView] = useState('hero');           // hero | verify | login | university | student
  const [loginRole, setLoginRole] = useState('');      // university | student
  const [walletMode, setWalletMode] = useState('ganache'); // ganache | metamask
  const [currentPage, setCurrentPage] = useState('');
  const [web3, setWeb3] = useState(null);
  const [account, setAccount] = useState('');

  const handleVerify = () => {
    setView('verify');
  };

  const handleLoginStart = (role) => {
    setLoginRole(role);
    setView('login');
  };

  const handleLoginSuccess = (selectedAccount, web3Instance) => {
    setAccount(selectedAccount);
    setWeb3(web3Instance);
    if (loginRole === 'university') {
      setCurrentPage('mint');
      setView('university');
    } else {
      setCurrentPage('dashboard');
      setView('student');
    }
  };

  const handleLogout = () => {
    setAccount('');
    setWeb3(null);
    setLoginRole('');
    setCurrentPage('');
    setView('hero');
  };

  const handleBackToHero = () => {
    setView('hero');
    setLoginRole('');
  };

  const handleWalletSwitch = useCallback((newMode, newWeb3, newAccount, role) => {
    setWalletMode(newMode);
    setWeb3(newWeb3);
    setAccount(newAccount);
    if (newAccount && role) {
      setLoginRole(role);
      if (role === 'university') {
        setCurrentPage('mint');
        setView('university');
      } else {
        setCurrentPage('dashboard');
        setView('student');
      }
    } else {
      setLoginRole('');
      setCurrentPage('');
      setView('hero');
    }
  }, []);

  const truncateAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  // Determine theme class based on current view
  const getThemeClass = () => {
    switch (view) {
      case 'verify': return 'theme-verify';
      case 'university': return 'theme-university';
      case 'student': return 'theme-student';
      case 'login':
        return loginRole === 'university' ? 'theme-university' : 'theme-student';
      default: return '';
    }
  };

  /* ========== HERO ========== */
  if (view === 'hero') {
    return (
      <div className="App">
        <HeroLanding onVerify={handleVerify} onLogin={handleLoginStart} />
        <WalletToggle
          walletMode={walletMode}
          account={account}
          onWalletSwitch={handleWalletSwitch}
        />
      </div>
    );
  }

  /* ========== VERIFY (no login needed) ========== */
  if (view === 'verify') {
    return (
      <div className={`App ${getThemeClass()}`}>
        <nav className="navbar">
          <div className="nav-left">
            <button className="back-button" onClick={handleBackToHero}>
              ← Back
            </button>
          </div>
          <div className="nav-center">
            <h1 className="logo" onClick={handleBackToHero}>AXIOM</h1>
          </div>
          <div className="nav-right"></div>
        </nav>
        <main className="main-content view-wrapper" key="verify">
          <VerificationPortal web3={web3} account={account} />
        </main>
        <WalletToggle
          walletMode={walletMode}
          account={account}
          onWalletSwitch={handleWalletSwitch}
        />
      </div>
    );
  }

  /* ========== LOGIN ========== */
  if (view === 'login') {
    return (
      <div className={`App ${getThemeClass()}`}>
        <LoginScreen
          role={loginRole}
          onLogin={handleLoginSuccess}
          onBack={handleBackToHero}
        />
        <WalletToggle
          walletMode={walletMode}
          account={account}
          onWalletSwitch={handleWalletSwitch}
        />
      </div>
    );
  }

  /* ========== UNIVERSITY PORTAL ========== */
  if (view === 'university') {
    return (
      <div className={`App ${getThemeClass()}`}>
        <nav className="navbar">
          <div className="nav-left">
            <button
              className={`nav-link ${currentPage === 'mint' ? 'active' : ''}`}
              onClick={() => setCurrentPage('mint')}
            >
              Mint
            </button>
            <button
              className={`nav-link ${currentPage === 'batch' ? 'active' : ''}`}
              onClick={() => setCurrentPage('batch')}
            >
              Batch Mint
            </button>
            <button
              className={`nav-link ${currentPage === 'revoke' ? 'active' : ''}`}
              onClick={() => setCurrentPage('revoke')}
            >
              Revoke
            </button>
            <button
              className={`nav-link ${currentPage === 'history' ? 'active' : ''}`}
              onClick={() => setCurrentPage('history')}
            >
              History
            </button>
            <button
              className={`nav-link ${currentPage === 'uverify' ? 'active' : ''}`}
              onClick={() => setCurrentPage('uverify')}
            >
              Verify
            </button>
          </div>
          <div className="nav-center">
            <h1 className="logo" onClick={handleBackToHero}>AXIOM</h1>
          </div>
          <div className="nav-right">
            <div className="account-info">
              <span className="account-pill">{truncateAddress(account)}</span>
              <button className="logout-button" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </div>
        </nav>
        <main className="main-content view-wrapper" key={`university-${currentPage}`}>
          {currentPage === 'mint' && <UniversityPortal web3={web3} account={account} />}
          {currentPage === 'batch' && <BatchMintPortal web3={web3} account={account} />}
          {currentPage === 'revoke' && <RevokeCertificate web3={web3} account={account} />}
          {currentPage === 'history' && <CertificateHistory web3={web3} account={account} />}
          {currentPage === 'uverify' && <VerificationPortal web3={web3} account={account} />}
        </main>
        <WalletToggle
          walletMode={walletMode}
          account={account}
          onWalletSwitch={handleWalletSwitch}
        />
      </div>
    );
  }

  /* ========== STUDENT PORTAL ========== */
  if (view === 'student') {
    return (
      <div className={`App ${getThemeClass()}`}>
        <nav className="navbar">
          <div className="nav-left">
            <button
              className={`nav-link ${currentPage === 'dashboard' ? 'active' : ''}`}
              onClick={() => setCurrentPage('dashboard')}
            >
              My Certificates
            </button>
            <button
              className={`nav-link ${currentPage === 'sverify' ? 'active' : ''}`}
              onClick={() => setCurrentPage('sverify')}
            >
              Verify
            </button>
          </div>
          <div className="nav-center">
            <h1 className="logo" onClick={handleBackToHero}>AXIOM</h1>
          </div>
          <div className="nav-right">
            <div className="account-info">
              <span className="account-pill">{truncateAddress(account)}</span>
              <button className="logout-button" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </div>
        </nav>
        <main className="main-content view-wrapper" key={`student-${currentPage}`}>
          {currentPage === 'dashboard' && <StudentDashboard web3={web3} account={account} />}
          {currentPage === 'sverify' && <VerificationPortal web3={web3} account={account} />}
        </main>
        <WalletToggle
          walletMode={walletMode}
          account={account}
          onWalletSwitch={handleWalletSwitch}
        />
      </div>
    );
  }

  return null;
}

export default App;
