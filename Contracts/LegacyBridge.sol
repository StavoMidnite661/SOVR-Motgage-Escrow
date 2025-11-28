// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title LegacyBridge
 * @dev Bridges ERC-20 tokens to legacy banking systems (ISO 8583 / ACH).
 *      Tokens are locked/burned on-chain and released/settled off-chain via an Oracle.
 */
contract LegacyBridge is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    IERC20 public immutable token;

    enum BridgeStatus { Pending, Completed, Failed }

    struct BridgeRequest {
        address requester;
        uint256 amount;
        string fiatDetails; // Encrypted or structured fiat account details
        uint256 timestamp;
        BridgeStatus status;
    }

    mapping(bytes32 => BridgeRequest) public bridgeRequests;
    
    event BridgeRequested(bytes32 indexed requestId, address indexed requester, uint256 amount, string fiatDetails);
    event BridgeCompleted(bytes32 indexed requestId, address indexed requester, uint256 amount);
    event BridgeFailed(bytes32 indexed requestId, address indexed requester, uint256 amount, string reason);

    constructor(address _token, address _admin) {
        require(_token != address(0), "Invalid token address");
        require(_admin != address(0), "Invalid admin address");
        
        token = IERC20(_token);
        
        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ADMIN_ROLE, _admin);
    }

    /**
     * @notice Initiates a bridge request by transferring tokens to the contract.
     * @param amount The amount of tokens to bridge.
     * @param fiatDetails The destination fiat account details (ISO 8583/ACH).
     */
    function bridgeToLegacy(uint256 amount, string calldata fiatDetails) external whenNotPaused nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        
        // Transfer tokens from user to contract
        // User must have approved this contract to spend tokens
        token.safeTransferFrom(msg.sender, address(this), amount);

        bytes32 requestId = keccak256(abi.encodePacked(msg.sender, amount, fiatDetails, block.timestamp, block.number));
        
        bridgeRequests[requestId] = BridgeRequest({
            requester: msg.sender,
            amount: amount,
            fiatDetails: fiatDetails,
            timestamp: block.timestamp,
            status: BridgeStatus.Pending
        });

        emit BridgeRequested(requestId, msg.sender, amount, fiatDetails);
    }

    /**
     * @notice Completes a bridge request. Called by the Oracle after successful off-chain settlement.
     * @param requestId The ID of the bridge request.
     */
    function completeBridge(bytes32 requestId) external onlyRole(ORACLE_ROLE) nonReentrant {
        BridgeRequest storage request = bridgeRequests[requestId];
        require(request.status == BridgeStatus.Pending, "Request not pending");

        request.status = BridgeStatus.Completed;
        
        // Optionally burn the tokens if the token supports it, or keep them locked.
        // For this implementation, we assume they remain locked in the contract 
        // representing the value moved off-chain.
        // If the token was burnable, we would call IBurnable(address(token)).burn(request.amount);

        emit BridgeCompleted(requestId, request.requester, request.amount);
    }

    /**
     * @notice Fails a bridge request and refunds the user. Called by the Oracle if off-chain settlement fails.
     * @param requestId The ID of the bridge request.
     * @param reason The reason for failure.
     */
    function failBridge(bytes32 requestId, string calldata reason) external onlyRole(ORACLE_ROLE) nonReentrant {
        BridgeRequest storage request = bridgeRequests[requestId];
        require(request.status == BridgeStatus.Pending, "Request not pending");

        request.status = BridgeStatus.Failed;

        // Refund tokens to the user
        token.safeTransfer(request.requester, request.amount);

        emit BridgeFailed(requestId, request.requester, request.amount, reason);
    }

    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }
}
