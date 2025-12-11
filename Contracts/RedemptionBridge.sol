// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title RedemptionBridge
 * @notice A sovereign bridge to convert on-chain value into off-chain settlement requests.
 * @dev Burns tokens to prove "extinguishment of obligation" and signals an Oracle to fulfill the request.
 */
contract RedemptionBridge is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Strings for uint256;

    // --- State Variables ---
    IERC20 public immutable token;
    uint256 public requestCount;

    // --- Events ---
    event RedemptionRequested(
        bytes32 indexed requestId,
        address indexed user,
        string provider,
        uint256 amount,
        uint256 timestamp
    );

    event RedemptionFulfilled(
        bytes32 indexed requestId,
        string fulfillmentData,
        uint256 timestamp
    );

    event SovereignPayment(
        string indexed merchant,
        uint256 amountUSD,      // in cents
        string orderId,
        address payer,
        uint256 timestamp
    );

    // --- Structs ---
    struct RedemptionRequest {
        address user;
        string provider; // e.g., "INSTACART", "WALMART"
        uint256 amount;
        bool fulfilled;
        uint256 timestamp;
    }

    mapping(bytes32 => RedemptionRequest) public requests;

    constructor(address _token) Ownable(msg.sender) {
        require(_token != address(0), "Invalid token address");
        token = IERC20(_token);
    }

    /**
     * @notice Request a real-world redemption by burning tokens.
     * @param provider The target service (e.g., "INSTACART", "WALMART").
     * @param amount The amount of tokens to burn (1:1 with fiat cents or unit).
     */
    function redeem(string calldata provider, uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(bytes(provider).length > 0, "Provider must be specified");

        // Transfer tokens from user to this contract
        token.safeTransferFrom(msg.sender, address(this), amount);

        // Burn the tokens (Assuming the token has a burn function, or we just lock them)
        // If the token doesn't have a public burn, we send to 0xdead
        // Try to call burn, if fails, send to dead address
        try IERC20(address(token)).transfer(address(0x000000000000000000000000000000000000dEaD), amount) {
            // Burn successful (via transfer to dead)
        } catch {
            // Fallback if transfer fails (shouldn't happen with standard ERC20)
            revert("Burn failed");
        }

        requestCount++;
        bytes32 requestId = keccak256(abi.encodePacked(block.timestamp, msg.sender, requestCount, provider, amount));

        requests[requestId] = RedemptionRequest({
            user: msg.sender,
            provider: provider,
            amount: amount,
            fulfilled: false,
            timestamp: block.timestamp
        });

        emit RedemptionRequested(requestId, msg.sender, provider, amount, block.timestamp);
        
        // Emit the SovereignPayment event for the Circle Bot
        // Assuming amount is 18 decimals, we convert to cents (USD) for the event if needed
        // But for simplicity, we pass the raw amount or a converted one.
        // The plan said "amountUSD // in cents".
        // If 1 Token = $1.00 (18 decimals), then 1e18 = 100 cents.
        // So amount / 1e16 = cents.
        uint256 amountCents = amount / 1e16; 
        string memory orderId = string(abi.encodePacked("SOVR-", Strings.toString(block.timestamp), "-", Strings.toString(requestCount)));
        
        emit SovereignPayment(provider, amountCents, orderId, msg.sender, block.timestamp);
    }

    /**
     * @notice Mark a request as fulfilled (Oracle only).
     * @param requestId The ID of the request.
     * @param fulfillmentData Proof of fulfillment (e.g., Gift Card Code, Transaction Ref).
     */
    function fulfillRequest(bytes32 requestId, string calldata fulfillmentData) external onlyOwner {
        RedemptionRequest storage req = requests[requestId];
        require(req.user != address(0), "Request does not exist");
        require(!req.fulfilled, "Already fulfilled");

        req.fulfilled = true;
        emit RedemptionFulfilled(requestId, fulfillmentData, block.timestamp);
    }

    /**
     * @notice Recover tokens sent by mistake (excluding the bridge token if needed, though here we burn immediately).
     */
    function recoverToken(address _token, uint256 _amount) external onlyOwner {
        IERC20(_token).safeTransfer(owner(), _amount);
    }
}
