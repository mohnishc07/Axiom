// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

/// @title UltraLiteDegreeAnchor – Soulbound certificate anchor (no transfers)
contract UltraLiteDegreeAnchor {
    address constant UNIV = 0x1Ef330a6978fD23B026f3Db36822A9bc6CD578d7;

    struct Cert {
        bytes32 cid;       // IPFS pointer to encrypted certificate
        bytes32 hash;      // SHA-256 fingerprint of original PDF
        address student;   // credential owner  (packed with `revoked` in one slot)
        bool    revoked;
    }

    mapping(uint256 => Cert) public certs;   // public → free getter

    event Minted(uint256 indexed id, address indexed student, bytes32 cid, bytes32 hash);
    event Revoked(uint256 indexed id);

    function mint(uint256 id, bytes32 cid, bytes32 hash, address student) external {
        require(msg.sender == UNIV);
        require(hash != 0 && certs[id].hash == 0);
        certs[id] = Cert(cid, hash, student, false);
        emit Minted(id, student, cid, hash);
    }

    function revoke(uint256 id) external {
        require(msg.sender == UNIV);
        Cert storage c = certs[id];
        require(c.hash != 0 && !c.revoked);
        c.revoked = true;
        emit Revoked(id);
    }

    function verify(uint256 id, bytes32 h) external view returns (bool) {
        Cert storage c = certs[id];
        return c.hash == h && !c.revoked;
    }
}
