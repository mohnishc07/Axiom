const TestableUltraLiteDegreeAnchorV2 = artifacts.require("TestableUltraLiteDegreeAnchorV2");

contract("TestableUltraLiteDegreeAnchorV2", (accounts) => {
  const [university, student, student2, stranger] = accounts;

  const SAMPLE_CID  = web3.utils.keccak256("QmSampleIPFSHash");
  const SAMPLE_HASH = web3.utils.keccak256("sample-pdf-content");
  const ZERO_HASH   = "0x0000000000000000000000000000000000000000000000000000000000000000";

  let anchor;

  beforeEach(async () => {
    anchor = await TestableUltraLiteDegreeAnchorV2.new(university, { from: university });
  });

  describe("Deployment", () => {
    it("should set the correct university address", async () => {
      const univ = await anchor.UNIV();
      assert.equal(univ, university);
    });

    it("should initialize nextId to 1", async () => {
      const nextId = await anchor.nextId();
      assert.equal(nextId.toNumber(), 1);
    });

    it("should return 0 total certs initially", async () => {
      const total = await anchor.getTotalCerts();
      assert.equal(total.toNumber(), 0);
    });
  });

  describe("mint() - Auto-incrementing ID", () => {
    it("should assign ID 1 to the first certificate", async () => {
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      const cert = await anchor.certs(1);
      assert.equal(cert.hash, SAMPLE_HASH);
      assert.equal(cert.student, student);
    });

    it("should auto-increment IDs", async () => {
      const cid2 = web3.utils.keccak256("QmSecondIPFSHash");
      const hash2 = web3.utils.keccak256("second-pdf");
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      await anchor.mint(cid2, hash2, student2, { from: university });
      const nextId = await anchor.nextId();
      assert.equal(nextId.toNumber(), 3);
    });

    it("should emit Minted event with correct ID", async () => {
      const tx = await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      assert.equal(tx.logs[0].event, "Minted");
      assert.equal(tx.logs[0].args.id.toNumber(), 1);
    });

    it("should revert when a non-university address tries to mint", async () => {
      try {
        await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: stranger });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should revert when minting with a zero hash", async () => {
      try {
        await anchor.mint(SAMPLE_CID, ZERO_HASH, student, { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should update studentCertIds mapping", async () => {
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      const certIds = await anchor.getStudentCerts(student);
      assert.equal(certIds.length, 1);
      assert.equal(certIds[0].toNumber(), 1);
    });
  });

  describe("batchMint()", () => {
    it("should mint multiple certificates in one transaction", async () => {
      const cid1 = web3.utils.keccak256("QmFirst");
      const hash1 = web3.utils.keccak256("first-pdf");
      const cid2 = web3.utils.keccak256("QmSecond");
      const hash2 = web3.utils.keccak256("second-pdf");

      const tx = await anchor.batchMint([cid1, cid2], [hash1, hash2], [student, student2], { from: university });
      assert.equal(tx.logs.length, 2);
      assert.equal(tx.logs[0].args.id.toNumber(), 1);
      assert.equal(tx.logs[1].args.id.toNumber(), 2);
    });

    it("should revert when array lengths don't match", async () => {
      try {
        await anchor.batchMint([SAMPLE_CID], [SAMPLE_HASH], [student, student2], { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should revert when batch is empty", async () => {
      try {
        await anchor.batchMint([], [], [], { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });

    it("should revert when a non-university address tries to batch mint", async () => {
      try {
        await anchor.batchMint([SAMPLE_CID], [SAMPLE_HASH], [student], { from: stranger });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });
  });

  describe("getStudentCerts()", () => {
    it("should return empty array for student with no certs", async () => {
      const certIds = await anchor.getStudentCerts(student);
      assert.equal(certIds.length, 0);
    });

    it("should return all cert IDs for a student", async () => {
      const cid2 = web3.utils.keccak256("QmSecond");
      const hash2 = web3.utils.keccak256("second-pdf");
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      await anchor.mint(cid2, hash2, student, { from: university });
      const certIds = await anchor.getStudentCerts(student);
      assert.equal(certIds.length, 2);
    });
  });

  describe("getCert()", () => {
    it("should return correct cert data", async () => {
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      const cert = await anchor.getCert(1);
      assert.equal(cert[0], SAMPLE_CID);
      assert.equal(cert[1], SAMPLE_HASH);
      assert.equal(cert[2], student);
      assert.equal(cert[3], false);
    });

    it("should return zero values for non-existent cert", async () => {
      const cert = await anchor.getCert(999);
      assert.equal(cert[1], ZERO_HASH);
    });
  });

  describe("revoke()", () => {
    beforeEach(async () => {
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
    });

    it("should allow the university to revoke", async () => {
      await anchor.revoke(1, { from: university });
      const cert = await anchor.getCert(1);
      assert.equal(cert[3], true);
    });

    it("should revert when revoking a non-existent cert", async () => {
      try {
        await anchor.revoke(999, { from: university });
        assert.fail("Expected revert not received");
      } catch (error) {
        assert(error.message.includes("revert"));
      }
    });
  });

  describe("verify()", () => {
    beforeEach(async () => {
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
    });

    it("should return true for valid cert", async () => {
      const result = await anchor.verify(1, SAMPLE_HASH);
      assert.equal(result, true);
    });

    it("should return false for wrong hash", async () => {
      const result = await anchor.verify(1, web3.utils.keccak256("wrong"));
      assert.equal(result, false);
    });

    it("should return false for revoked cert", async () => {
      await anchor.revoke(1, { from: university });
      const result = await anchor.verify(1, SAMPLE_HASH);
      assert.equal(result, false);
    });
  });

  describe("getTotalCerts()", () => {
    it("should return correct count after minting", async () => {
      await anchor.mint(SAMPLE_CID, SAMPLE_HASH, student, { from: university });
      const total = await anchor.getTotalCerts();
      assert.equal(total.toNumber(), 1);
    });
  });
});
