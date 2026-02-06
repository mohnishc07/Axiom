const UltraLiteDegreeAnchor = artifacts.require("UltraLiteDegreeAnchor");
const TestableUltraLiteDegreeAnchor = artifacts.require("TestableUltraLiteDegreeAnchor");

module.exports = function (deployer, network, accounts) {
  // Deploy the production contract (uses hardcoded UNIV address)
  deployer.deploy(UltraLiteDegreeAnchor);

  // Deploy the testable variant only on development/test networks
  if (network === "development" || network === "test") {
    deployer.deploy(TestableUltraLiteDegreeAnchor, accounts[0]);
  }
};
