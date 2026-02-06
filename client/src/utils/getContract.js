import contractArtifact from '../TestableUltraLiteDegreeAnchorV2.json';

/**
 * Gets the contract instance
 * @param {Web3} web3 - Web3 instance
 * @returns {Promise<Contract>} Contract instance
 */
export const getContract = async (web3) => {
  try {
    // Get the current network ID
    const networkId = await web3.eth.net.getId();
    
    // Get the deployed contract address from the artifact
    const deployedNetwork = contractArtifact.networks[networkId];
    
    if (!deployedNetwork) {
      throw new Error(`Contract not deployed on network ${networkId}. Please run 'truffle migrate' first.`);
    }
    
    const contractAddress = deployedNetwork.address;
    const contractABI = contractArtifact.abi;
    
    // Create and return the contract instance
    const contract = new web3.eth.Contract(contractABI, contractAddress);
    
    return contract;
  } catch (error) {
    if (error.message.includes('not deployed')) {
      throw error;
    }
    throw new Error(`Failed to load contract: ${error.message}`);
  }
};
