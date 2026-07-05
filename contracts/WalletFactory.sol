// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./NexusSmartAccount.sol";

/**
 * @title WalletFactory
 * @dev Factory contract deploying ERC-4337 NexusSmartAccount wallets deterministically using CREATE2.
 */
contract WalletFactory {
    address public immutable entryPoint;
    
    event WalletCreated(address indexed walletAddress, address indexed owner, uint256 salt);

    constructor(address _entryPoint) {
        entryPoint = _entryPoint;
    }

    /**
     * @dev Deploy smart account with CREATE2.
     */
    function createAccount(address owner, uint256 salt) external returns (address walletAddress) {
        walletAddress = getAddress(owner, salt);
        uint256 codeSize = walletAddress.code.length;
        
        if (codeSize > 0) {
            return walletAddress; // Already deployed
        }

        // Deploy using CREATE2 assembly
        bytes memory bytecode = abi.encodePacked(
            type(NexusSmartAccount).creationCode, 
            abi.encode(entryPoint, owner)
        );

        assembly {
            walletAddress := create2(0, add(bytecode, 0x20), mload(bytecode), salt)
            if iszero(extcodesize(walletAddress)) {
                revert(0, 0)
            }
        }

        emit WalletCreated(walletAddress, owner, salt);
        return walletAddress;
    }

    /**
     * @dev Predict deterministic address of a wallet deployment offline.
     */
    function getAddress(address owner, uint256 salt) public view returns (address) {
        bytes32 hash = keccak256(
            abi.encodePacked(
                bytes1(0xff),
                address(this),
                salt,
                keccak256(
                    abi.encodePacked(
                        type(NexusSmartAccount).creationCode,
                        abi.encode(entryPoint, owner)
                    )
                )
            )
        );
        return address(uint160(uint256(hash)));
    }

    /**
     * @dev Check if a smart account is already deployed.
     */
    function isDeployed(address owner, uint256 salt) external view returns (bool) {
        address walletAddress = getAddress(owner, salt);
        return walletAddress.code.length > 0;
    }
}
