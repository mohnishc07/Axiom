const TestableUltraLiteDegreeAnchor = artifacts.require("TestableUltraLiteDegreeAnchor");

contract("UltraLiteDegreeAnchor", (accounts) => {
  const [university, student, stranger] = accounts;

  const CERT_ID     = 1;
  const CERT_ID_2   = 2;
  const SAMPLE_CID  = web3.utils.keccak256("QmSampleIPFSHash");
  const SAMPLE_HASH = web3.utils.keccak256("sample-pdf-content");
  const ZERO_HASH   = "0x0000000000000000000000000000000000000000000000000000000000000000";

  let anchor;

  beforeEach(async () => {
    anchor = await TestableUltraLiteDegreeAnchor.new(university, { from: university });
  });

  describe("Deployment", () => {
    it("should set the correct university address", async () => {
      const univ = await anchor.UNIV();
      assert.equal(univ, university, "UNIV address mismatch");
    });
  });

  describe("mint()", () => {
    it("should allow the university to mint a certificate", async () => {
      await anchor.mint(CERT_ID, SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      const cert = await anchor.certs(CERT_ID);
      assert.equal(cert.cid, SAMPLE_CID);
      assert.equal(cert.hash, SAMPLE_HASH);
      assert.equal(cert.student, student);
      assert.equal(cert.revoked, false);
    });

    it("should emit a Minted event", async () => {
      const tx = await anchor.mint(CERT_ID, SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      assert.equal(tx.logs.length, 1);
      assert.equal(tx.logs[0].event, "Minted");
      assert.equal(tx.logs[0].args.id.toNumber(), CERT_ID);
    });

    it("should revert when a non-university address tries to mint", async () => {
      try {
        await anchor.mint(CERT_ID, SAMPLE_CID, SAMPLE_HASH, student, { from: stranger });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should revert when minting with a zero hash", async () => {
      try {
        await anchor.mint(CERT_ID, SAMPLE_CID, ZERO_HASH, student, { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should revert when minting with a duplicate certificate ID", async () => {
      await anchor.mint(CERT_ID, SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      try {
        const anotherHash = web3.utils.keccak256("another-pdf");
        await anchor.mint(CERT_ID, SAMPLE_CID, anotherHash, student, { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });
  });

  describe("revoke()", () => {
    beforeEach(async () => {
      await anchor.mint(CERT_ID, SAMPLE_CID, SAMPLE_HASH, student, { from: university });
    });

    it("should allow the university to revoke a certificate", async () => {
      await anchor.revoke(CERT_ID, { from: university });
      const cert = await anchor.certs(CERT_ID);
      assert.equal(cert.revoked, true);
    });

    it("should emit a Revoked event", async () => {
      const tx = await anchor.revoke(CERT_ID, { from: university });
      assert.equal(tx.logs[0].event, "Revoked");
    });

    it("should revert when a non-university address tries to revoke", async () => {
      try {
        await anchor.revoke(CERT_ID, { from: stranger });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should revert when revoking a non-existent certificate", async () => {
      try {
        await anchor.revoke(999, { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should revert when revoking an already-revoked certificate", async () => {
      await anchor.revoke(CERT_ID, { from: university });
      try {
        await anchor.revoke(CERT_ID, { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });
  });

  describe("verify()", () => {
    beforeEach(async () => {
      await anchor.mint(CERT_ID, SAMPLE_CID, SAMPLE_HASH, student, { from: university });
    });

    it("should return true for a valid, non-revoked certificate", async () => {
      const result = await anchor.verify(CERT_ID, SAMPLE_HASH);
      assert.equal(result, true);
    });

    it("should return false when the hash does not match", async () => {
      const wrongHash = web3.utils.keccak256("wrong-content");
      const result = await anchor.verify(CERT_ID, wrongHash);
      assert.equal(result, false);
    });

    it("should return false for a revoked certificate", async () => {
      await anchor.revoke(CERT_ID, { from: university });
      const result = await anchor.verify(CERT_ID, SAMPLE_HASH);
      assert.equal(result, false);
    });

    it("should return false for a non-existent certificate ID", async () => {
      const result = await anchor.verify(999, SAMPLE_HASH);
      assert.equal(result, false);
    });
  });
});
