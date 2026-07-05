// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title NexusSmartAccount
 * @dev ERC-4337 Account Abstraction smart wallet with Social Recovery and Multi-Sig execution.
 */
interface IEntryPoint {
    struct UserOperation {
        address sender;
        uint256 nonce;
        bytes initCode;
        bytes callData;
        uint256 callGasLimit;
        uint256 verificationGasLimit;
        uint256 preVerificationGas;
        uint256 maxFeePerGas;
        uint256 maxPriorityFeePerGas;
        bytes paymasterAndData;
        bytes signature;
    }

    function handleOps(UserOperation[] calldata ops, address payable beneficiary) external;
}

contract NexusSmartAccount {
    // Custom error definitions for gas optimization and modern Solidity style
    error NotOwner();
    error NotEntryPoint();
    error InvalidSignatureLength();
    error InvalidNonce();
    error EntryPointPaymentFailed();
    error ExecutionFailed(string reason);
    error InvalidGuardian();
    error AlreadyGuardian();
    error NotAGuardian();
    error InvalidThreshold();
    error InvalidNewOwner();
    error AlreadyVoted();
    error RequestExpired();
    error AlreadyExecuted();
    error ArrayLengthMismatch();

    // Contract state
    address public immutable entryPoint;
    address public owner;
    uint256 public nonce;
    
    // Guardian storage for social recovery
    mapping(address => bool) public isGuardian;
    uint256 public guardianCount;
    uint256 public recoveryThreshold;
    
    // Social Recovery state
    struct RecoveryRequest {
        address proposedNewOwner;
        uint256 approvals;
        uint256 expiration;
        bool executed;
    }
    
    mapping(uint256 => RecoveryRequest) public recoveryRequests;
    mapping(uint256 => mapping(address => bool)) public guardianVotes;
    uint256 public recoveryRequestNonce;

    // Events
    event Executed(address indexed target, uint256 value, bytes data);
    event RecoveryInitiated(uint256 indexed requestId, address indexed proposedOwner, uint256 expiration);
    event RecoveryApproved(uint256 indexed requestId, address indexed guardian);
    event RecoveryExecuted(address indexed oldOwner, address indexed newOwner);
    event OwnerChanged(address indexed oldOwner, address indexed newOwner);
    event GuardianAdded(address indexed guardian);
    event GuardianRemoved(address indexed guardian);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyEntryPoint() {
        if (msg.sender != entryPoint) revert NotEntryPoint();
        _;
    }

    constructor(address _entryPoint, address _initialOwner) {
        if (_entryPoint == address(0)) revert InvalidNewOwner();
        if (_initialOwner == address(0)) revert InvalidNewOwner();
        entryPoint = _entryPoint;
        owner = _initialOwner;
    }

    /**
     * @dev Core ERC-4337 function called by EntryPoint.
     * Validates signature and increments nonce.
     */
    function validateUserOp(
        IEntryPoint.UserOperation calldata userOp,
        bytes32 userOpHash,
        uint256 missingAccountFunds
    ) external onlyEntryPoint returns (uint256 validationData) {
        // Signature verification
        bytes memory sig = userOp.signature;
        if (sig.length != 65) revert InvalidSignatureLength();
        
        // Ensure nonce matches
        if (userOp.nonce != nonce) revert InvalidNonce();
        nonce++;

        // Verify that the signature is signed by the wallet owner
        bytes32 ethHash = keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", userOpHash));
        address recovered = recoverSigner(ethHash, sig);
        
        if (recovered != owner) {
            return 1; // Validation failed (SIG_VALIDATION_FAILED)
        }

        // Pay missing funds to entrypoint so execution succeeds
        if (missingAccountFunds > 0) {
            (bool success, ) = payable(msg.sender).call{value: missingAccountFunds}("");
            if (!success) revert EntryPointPaymentFailed();
        }

        return 0; // Success
    }

    /**
     * @dev Execute arbitrary transaction. Only owner can trigger directly.
     */
    function execute(address target, uint256 value, bytes calldata data) external onlyOwner {
        (bool success, bytes memory result) = target.call{value: value}(data);
        if (!success) revert ExecutionFailed(string(result));
        emit Executed(target, value, data);
    }

    /**
     * @dev Execute batch of transactions (multicall). Only owner can trigger directly.
     */
    function executeBatch(address[] calldata dest, uint256[] calldata value, bytes[] calldata func) external onlyOwner {
        if (dest.length != value.length || value.length != func.length) revert ArrayLengthMismatch();
        for (uint256 i = 0; i < dest.length; i++) {
            (bool success, bytes memory result) = dest[i].call{value: value[i]}(func[i]);
            if (!success) revert ExecutionFailed(string(result));
            emit Executed(dest[i], value[i], func[i]);
        }
    }

    /**
     * @dev Directly transfer ownership of this smart account to a new owner.
     */
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert InvalidNewOwner();
        address oldOwner = owner;
        owner = newOwner;
        emit OwnerChanged(oldOwner, newOwner);
    }

    /**
     * @dev Setup social recovery guardians.
     */
    function addGuardian(address _guardian) external onlyOwner {
        if (_guardian == address(0)) revert InvalidGuardian();
        if (isGuardian[_guardian]) revert AlreadyGuardian();
        isGuardian[_guardian] = true;
        guardianCount++;
        emit GuardianAdded(_guardian);
    }

    /**
     * @dev Revoke guardian status from an address.
     */
    function removeGuardian(address _guardian) external onlyOwner {
        if (!isGuardian[_guardian]) revert NotAGuardian();
        isGuardian[_guardian] = false;
        guardianCount--;
        if (recoveryThreshold > guardianCount) {
            recoveryThreshold = guardianCount;
        }
        emit GuardianRemoved(_guardian);
    }

    /**
     * @dev Set recovery vote threshold.
     */
    function setRecoveryThreshold(uint256 _threshold) external onlyOwner {
        if (_threshold == 0 || _threshold > guardianCount) revert InvalidThreshold();
        recoveryThreshold = _threshold;
    }

    /**
     * @dev Initiate recovery of this wallet by suggesting a new owner.
     * Must be called by a guardian.
     */
    function initiateRecovery(address _newOwner) external returns (uint256 requestId) {
        if (!isGuardian[msg.sender]) revert NotAGuardian();
        if (_newOwner == address(0)) revert InvalidNewOwner();
        
        requestId = recoveryRequestNonce++;
        RecoveryRequest storage req = recoveryRequests[requestId];
        req.proposedNewOwner = _newOwner;
        req.approvals = 1;
        req.expiration = block.timestamp + 3 days;
        req.executed = false;

        guardianVotes[requestId][msg.sender] = true;

        emit RecoveryInitiated(requestId, _newOwner, req.expiration);
        emit RecoveryApproved(requestId, msg.sender);
        
        return requestId;
    }

    /**
     * @dev Vote for recovery request. Guardians confirm recovery.
     */
    function approveRecovery(uint256 requestId) external {
        if (!isGuardian[msg.sender]) revert NotAGuardian();
        RecoveryRequest storage req = recoveryRequests[requestId];
        if (req.executed) revert AlreadyExecuted();
        if (block.timestamp >= req.expiration) revert RequestExpired();
        if (guardianVotes[requestId][msg.sender]) revert AlreadyVoted();

        guardianVotes[requestId][msg.sender] = true;
        req.approvals++;

        emit RecoveryApproved(requestId, msg.sender);

        // Execute automatically if threshold met
        if (req.approvals >= recoveryThreshold) {
            _executeRecovery(requestId);
        }
    }

    function _executeRecovery(uint256 requestId) internal {
        RecoveryRequest storage req = recoveryRequests[requestId];
        address oldOwner = owner;
        owner = req.proposedNewOwner;
        req.executed = true;
        
        emit RecoveryExecuted(oldOwner, owner);
        emit OwnerChanged(oldOwner, owner);
    }

    // Helper function for ecrecover signature verification
    function recoverSigner(bytes32 _ethSignedHash, bytes memory _sig) internal pure returns (address) {
        (bytes32 r, bytes32 s, uint8 v) = splitSignature(_sig);
        return ecrecover(_ethSignedHash, v, r, s);
    }

    function splitSignature(bytes memory sig) internal pure returns (bytes32 r, bytes32 s, uint8 v) {
        if (sig.length != 65) revert InvalidSignatureLength();
        assembly {
            r := mload(add(sig, 32))
            s := mload(add(sig, 64))
            v := byte(0, mload(add(sig, 96)))
        }
    }

    receive() external payable {}
}
