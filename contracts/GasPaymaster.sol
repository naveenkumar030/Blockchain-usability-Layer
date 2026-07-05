// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title GasPaymaster
 * @dev ERC-4337 Gas Sponsor Paymaster contract.
 */
interface IPaymaster {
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

    function validatePaymasterUserOp(
        UserOperation calldata userOp,
        bytes32 userOpHash,
        uint256 maxCost
    ) external returns (bytes memory context, uint256 validationData);

    function postOp(
        uint8 mode,
        bytes calldata context,
        uint256 actualGasCost
    ) external;
}

contract GasPaymaster is IPaymaster {
    address public immutable entryPoint;
    address public owner;
    
    // Balance deposited by dApps to sponsor their users
    mapping(address => uint256) public sponsorBalances;
    // Map of whitelisted dApp sender addresses authorized for gasless operations
    mapping(address => bool) public isWhitelistedSender;

    event GasSponsored(address indexed sender, uint256 actualGasCost, address indexed sponsor);
    event DepositAdded(address indexed sponsor, uint256 amount);
    event WithdrawExecuted(address indexed sponsor, uint256 amount);
    event SenderWhitelistUpdated(address indexed sender, bool status);

    modifier onlyOwner() {
        require(msg.sender == owner, "GasPaymaster: only owner can execute");
        _;
    }

    constructor(address _entryPoint, address _owner) {
        require(_entryPoint != address(0), "Invalid EntryPoint");
        require(_owner != address(0), "Invalid owner");
        entryPoint = _entryPoint;
        owner = _owner;
    }

    /**
     * @dev Add ETH deposit for a specific dApp sponsor.
     */
    function depositForSponsor(address sponsor) external payable {
        sponsorBalances[sponsor] += msg.value;
        emit DepositAdded(sponsor, msg.value);
    }

    /**
     * @dev Withdraw unspent ETH deposit for sponsor.
     */
    function withdrawSponsorDeposit(uint256 amount) external {
        require(sponsorBalances[msg.sender] >= amount, "Insufficient deposit balance");
        sponsorBalances[msg.sender] -= amount;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal refund transfer failed");
        emit WithdrawExecuted(msg.sender, amount);
    }

    /**
     * @dev Update whitelisted wallets or senders.
     */
    function setSenderWhitelist(address sender, bool status) external onlyOwner {
        isWhitelistedSender[sender] = status;
        emit SenderWhitelistUpdated(sender, status);
    }

    /**
     * @dev ERC-4337 check to validate if this paymaster will pay for the operation.
     */
    function validatePaymasterUserOp(
        UserOperation calldata userOp,
        bytes32 /* userOpHash */,
        uint256 maxCost
    ) external override returns (bytes memory context, uint256 validationData) {
        require(msg.sender == entryPoint, "GasPaymaster: call must come from EntryPoint");
        
        address sender = userOp.sender;
        // Verify sender is whitelisted or sponsor balance covers max gas costs
        require(isWhitelistedSender[sender] || sponsorBalances[owner] >= maxCost, "GasPaymaster: transaction execution rejected");
        
        // Deduct max cost tentatively from sponsor balance
        if (sponsorBalances[owner] >= maxCost) {
            sponsorBalances[owner] -= maxCost;
        }

        // Return context containing sender and max cost to settle in postOp
        return (abi.encode(sender, maxCost), 0);
    }

    /**
     * @dev ERC-4337 hook called after the user operation executes to refund unused gas.
     */
    function postOp(
        uint8 mode,
        bytes calldata context,
        uint256 actualGasCost
    ) external override {
        require(msg.sender == entryPoint, "GasPaymaster: call must come from EntryPoint");
        
        // Mode 0: successful execution. Mode 1: execution reverted, but still charge gas.
        (address sender, uint256 maxCost) = abi.decode(context, (address, uint256));
        
        // Refund excess gas back to the sponsor balance
        uint256 unusedGasRefund = maxCost - actualGasCost;
        if (unusedGasRefund > 0) {
            sponsorBalances[owner] += unusedGasRefund;
        }

        emit GasSponsored(sender, actualGasCost, owner);
    }

    receive() external payable {
        sponsorBalances[owner] += msg.value;
        emit DepositAdded(owner, msg.value);
    }
}
