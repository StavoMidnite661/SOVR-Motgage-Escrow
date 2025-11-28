// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

/**
 * @title SovereignEscrowLoan
 * @dev Escrow contract for Tender of Payment.
 *      Holds funds (ERC20) for a specific Claimant (Planet Home Lending).
 *      Releases funds upon cryptographic proof of standing (m-of-n verifiers).
 *      Reverts funds to Grantor if deadline passes without proof.
 */
contract SovereignEscrowLoan is Ownable, EIP712 {
    using SafeERC20 for IERC20;

    // --- State Variables ---

    IERC20 public immutable token;
    address public immutable claimant;      // Planet Home Lending designated address
    address public immutable grantorEstate; // Gustavo Orona Maldonado Estate
    
    uint256 public totalDeposited;          // Amount in USD Cents (e.g. 100 = $1.00)
    uint256 public proveBy;                 // Timestamp deadline
    bytes32 public escrowId;                // Unique Case/Escrow ID

    // Status: 0=Funding, 1=Active, 2=StandingVerified, 3=Released, 4=Reverted
    enum Status { Funding, Active, StandingVerified, Released, Reverted }
    Status public status;

    // Verifier Configuration
    mapping(address => bool) public isVerifier;
    uint256 public requiredVerifications; // "m"
    uint256 public verifierCount;         // "n"

    // EIP-712 TypeHash
    bytes32 private constant STANDING_PROOF_TYPEHASH = 
        keccak256("StandingProof(bytes32 noteHash,bytes32 assignmentHash,bytes32 authorityHash)");

    // Events
    event Deposited(address indexed from, uint256 amount);
    event StandingVerified(address indexed verifier);
    event EscrowReleased(address indexed to, uint256 amount);
    event EscrowReverted(address indexed to, uint256 amount);
    event VerifierAdded(address indexed verifier);

    // --- Bridge / Settlement Configuration ---
    
    address public bridge;                  // LegacyBridge contract address
    string public claimantFiatDetails;      // Encrypted ISO20022/ACH details for Planet Home Lending
    string public grantorFiatDetails;       // Encrypted ISO20022/ACH details for GM Family Trust (Valley Strong FCU)

    // --- Events ---
    event BridgeSettlementTriggered(uint256 amount, string fiatDetails);

    // --- Modifiers ---

    modifier onlyState(Status _status) {
        require(status == _status, "Invalid state");
        _;
    }

    constructor(
        address _token,
        address _claimant,
        address _grantorEstate,
        uint256 _proveBy,
        bytes32 _escrowId,
        uint256 _requiredVerifications,
        address _bridge,
        string memory _claimantFiatDetails,
        string memory _grantorFiatDetails
    ) EIP712("SovereignEscrowLoan", "1.0") Ownable(msg.sender) {
        require(_token != address(0), "Invalid token");
        require(_claimant != address(0), "Invalid claimant");
        
        token = IERC20(_token);
        claimant = _claimant;
        grantorEstate = _grantorEstate;
        proveBy = _proveBy;
        escrowId = _escrowId;
        requiredVerifications = _requiredVerifications;
        
        // Optional Bridge Setup
        bridge = _bridge;
        claimantFiatDetails = _claimantFiatDetails;
        grantorFiatDetails = _grantorFiatDetails;
        
        status = Status.Funding;
    }

    // --- Funding ---

    /**
     * @notice Deposits funds into the escrow.
     * @param amount Amount in USD Cents (e.g. 100 = $1.00)
     */
    function deposit(uint256 amount) external onlyState(Status.Funding) {
        token.safeTransferFrom(msg.sender, address(this), amount);
        totalDeposited += amount;
        emit Deposited(msg.sender, amount);
    }

    function activate() external onlyOwner onlyState(Status.Funding) {
        require(totalDeposited > 0, "No funds deposited");
        status = Status.Active;
    }

    // --- Verification Logic ---

    function addVerifier(address _verifier) external onlyOwner {
        require(!isVerifier[_verifier], "Already verifier");
        isVerifier[_verifier] = true;
        verifierCount++;
        emit VerifierAdded(_verifier);
    }

    /**
     * @notice Submit signatures from verifiers to prove standing.
     * @param noteHash Hash of the wet-ink note
     * @param assignmentHash Hash of the chain of assignments
     * @param authorityHash Hash of the servicing authority
     * @param signatures Array of signatures from registered verifiers
     */
    function submitStandingProof(
        bytes32 noteHash,
        bytes32 assignmentHash,
        bytes32 authorityHash,
        bytes[] calldata signatures
    ) external onlyState(Status.Active) {
        require(block.timestamp <= proveBy, "Deadline passed");
        require(signatures.length >= requiredVerifications, "Insufficient signatures");

        bytes32 structHash = keccak256(abi.encode(
            STANDING_PROOF_TYPEHASH,
            noteHash,
            assignmentHash,
            authorityHash
        ));
        bytes32 digest = _hashTypedDataV4(structHash);

        address[] memory seen = new address[](signatures.length);
        
        for (uint i = 0; i < signatures.length; i++) {
            address signer = ECDSA.recover(digest, signatures[i]);
            require(isVerifier[signer], "Invalid verifier");
            
            // Check duplicates
            for (uint j = 0; j < i; j++) {
                require(seen[j] != signer, "Duplicate signature");
            }
            seen[i] = signer;
            emit StandingVerified(signer);
        }

        status = Status.StandingVerified;
    }

    // --- Settlement ---

    /**
     * @notice Releases funds. If a Bridge is configured, triggers ACH/ISO20022 settlement.
     *         Otherwise, transfers tokens to the claimant's wallet.
     */
    function releaseToClaimant() external onlyState(Status.StandingVerified) {
        status = Status.Released;

        if (bridge != address(0) && bytes(claimantFiatDetails).length > 0) {
            // --- Bridge Mode: Settlement to Fiat ---
            // Approve bridge to spend tokens
            token.forceApprove(bridge, totalDeposited);
            
            // Call bridge (Interface definition assumed)
            // ILegacyBridge(bridge).bridgeToLegacy(totalDeposited, claimantFiatDetails);
            // Using low-level call to avoid circular dependency or missing interface file in this snippet
            (bool success, ) = bridge.call(abi.encodeWithSignature("bridgeToLegacy(uint256,string)", totalDeposited, claimantFiatDetails));
            require(success, "Bridge call failed");
            
            emit BridgeSettlementTriggered(totalDeposited, claimantFiatDetails);
        } else {
            // --- Direct Mode: Transfer Tokens ---
            token.safeTransfer(claimant, totalDeposited);
            emit EscrowReleased(claimant, totalDeposited);
        }
    }

    function updateClaimantFiatDetails(string calldata _details) external {
        require(msg.sender == claimant, "Only claimant");
        claimantFiatDetails = _details;
    }

    function updateGrantorFiatDetails(string calldata _details) external onlyOwner {
        grantorFiatDetails = _details;
    }

    function revertToGrantor() external {
        require(block.timestamp > proveBy, "Deadline not passed");
        require(status == Status.Active || status == Status.Funding, "Cannot revert");
        
        status = Status.Reverted;

        if (bridge != address(0) && bytes(grantorFiatDetails).length > 0) {
            // --- Bridge Mode: Revert to Grantor's Bank (Valley Strong FCU) ---
            token.forceApprove(bridge, totalDeposited);
            
            (bool success, ) = bridge.call(abi.encodeWithSignature("bridgeToLegacy(uint256,string)", totalDeposited, grantorFiatDetails));
            require(success, "Bridge revert failed");
            
            emit BridgeSettlementTriggered(totalDeposited, grantorFiatDetails);
        } else {
            // --- Direct Mode: Revert to Wallet ---
            token.safeTransfer(grantorEstate, totalDeposited);
            emit EscrowReverted(grantorEstate, totalDeposited);
        }
    }

    // --- Views ---
    
    function getDetails() external view returns (
        address _token,
        uint256 _amount,
        uint256 _deadline,
        Status _status,
        bytes32 _id,
        bool _hasBridge
    ) {
        return (address(token), totalDeposited, proveBy, status, escrowId, bridge != address(0));
    }
}
