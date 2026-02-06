// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

/// @notice V2 of TestableUltraLiteDegreeAnchor with auto-incrementing IDs,
///         student-to-certificate mapping, batch minting, and additional getters.
contract TestableUltraLiteDegreeAnchorV2 {
    mapping(address => bool) public isUniversity;
    uint256 public nextId = 1;

    struct Cert {
        bytes32 cid;
        bytes32 hash;
        address student;
        bool    revoked;
    }

    mapping(uint256 => Cert) public certs;
    mapping(address => uint256[]) private studentCertIds;

    event Minted(uint256 indexed id, address indexed student, bytes32 cid, bytes32 hash);
    event Revoked(uint256 indexed id);

    constructor(address _univ1, address _univ2) {
        isUniversity[_univ1] = true;
        isUniversity[_univ2] = true;
    }

    function mint(bytes32 cid, bytes32 hash, address student) external returns (uint256) {
        require(isUniversity[msg.sender], "Only university can mint");
        require(hash != 0, "Hash cannot be zero");
        uint256 id = nextId++;
        certs[id] = Cert(cid, hash, student, false);
        studentCertIds[student].push(id);
        emit Minted(id, student, cid, hash);
        return id;
    }

    function batchMint(
        bytes32[] calldata cids,
        bytes32[] calldata hashes,
        address[] calldata students
    ) external returns (uint256[] memory) {
        require(isUniversity[msg.sender], "Only university can mint");
        require(cids.length == hashes.length && hashes.length == students.length, "Array length mismatch");
        require(cids.length > 0, "Empty batch");

        uint256[] memory ids = new uint256[](cids.length);
        for (uint256 i = 0; i < cids.length; i++) {
            require(hashes[i] != 0, "Hash cannot be zero");
            uint256 id = nextId++;
            certs[id] = Cert(cids[i], hashes[i], students[i], false);
            studentCertIds[students[i]].push(id);
            emit Minted(id, students[i], cids[i], hashes[i]);
            ids[i] = id;
        }
        return ids;
    }

    function revoke(uint256 id) external {
        require(isUniversity[msg.sender], "Only university can revoke");
        Cert storage c = certs[id];
        require(c.hash != 0, "Certificate does not exist");
        require(!c.revoked, "Certificate already revoked");
        c.revoked = true;
        emit Revoked(id);
    }

    function verify(uint256 id, bytes32 h) external view returns (bool) {
        Cert storage c = certs[id];
        return c.hash == h && !c.revoked;
    }

    function getCert(uint256 id) external view returns (bytes32, bytes32, address, bool) {
        Cert storage c = certs[id];
        return (c.cid, c.hash, c.student, c.revoked);
    }

    function getStudentCerts(address student) external view returns (uint256[] memory) {
        return studentCertIds[student];
    }

    function getTotalCerts() external view returns (uint256) {
        return nextId - 1;
    }
}
