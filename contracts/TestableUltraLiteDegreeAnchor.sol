// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

/// @notice Test-only variant where the university address is set by the deployer
///         so that Truffle/Ganache accounts can call mint() and revoke().
///         The logic is identical to UltraLiteDegreeAnchor.
contract TestableUltraLiteDegreeAnchor {
    address public immutable UNIV;

    struct Cert {
        bytes32 cid;
        bytes32 hash;
        address student;
        bool    revoked;
    }

    mapping(uint256 => Cert) public certs;

    event Minted(uint256 indexed id, address indexed student, bytes32 cid, bytes32 hash);
    event Revoked(uint256 indexed id);

    constructor(address _univ) {
        UNIV = _univ;
    }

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
