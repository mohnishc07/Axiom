const TestableUltraLiteDegreeAnchorV2 = artifacts.require("TestableUltraLiteDegreeAnchorV2");

module.exports = function (deployer, network, accounts) {
  // Deploy V2 contract only on development/test networks
  if (network === "development" || network === "test") {
    deployer.deploy(TestableUltraLiteDegreeAnchorV2, accounts[0], accounts[1]);
  }
};
