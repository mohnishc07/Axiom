import Web3 from 'web3';

/**
 * Gets a web3 instance based on the connection mode
 * @param {string} mode - 'metamask' or 'ganache'
 * @returns {Promise<Web3>} Web3 instance
 */
export const getWeb3 = async (mode) => {
  if (mode === 'metamask') {
    if (window.ethereum) {
      const web3 = new Web3(window.ethereum);
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      return web3;
    } else {
      throw new Error('MetaMask is not installed. Please install it to continue.');
    }
  } else if (mode === 'ganache') {
    const provider = new Web3.providers.HttpProvider('http://127.0.0.1:7545');
    const web3 = new Web3(provider);
    return web3;
  } else {
    throw new Error('Invalid connection mode. Use "metamask" or "ganache".');
  }
};
