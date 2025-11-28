// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract ACHProcessor is ERC20, Ownable, Pausable {
    struct ACHTransaction {
        address user;
        uint256 amount;
        string retailerId;
        bool settled;
        uint256 timestamp;
        string micrNumber;
    }

    struct ISO20022Message {
        string messageId;
        string transactionId;
        string sender;
        string receiver;
        uint256 amount;
        string currency;
        string transactionDate;
        string settlementDate;
        string paymentDetails;
    }

    mapping(address => bool) public isUserRegistered;
    mapping(address => string) private userAccountNumbers;
    mapping(address => string) private userRoutingNumbers;
    ACHTransaction[] public pendingAchTransactions;

    event UserRegistered(address indexed user);
    event POSPurchase(address indexed user, uint256 amount, string retailerId, bytes32 transactionReference);
    event ACHSettled(uint256 indexed index, bool success);
    event MICRGenerated(address indexed user, string micrNumber);
    event ISO20022MessageSent(string messageId, string transactionId, string sender, string receiver, uint256 amount, string currency);

    uint256 private constant INITIAL_SUPPLY = 1000000 * (10 ** 18); // 1 million tokens with 18 decimals

    constructor() ERC20("ACH Credit", "ACHCR") Ownable(msg.sender) {
        _mint(msg.sender, INITIAL_SUPPLY);
    }

    function registerUser(string memory accountNumber, string memory routingNumber) public {
        require(!isUserRegistered[msg.sender], "User already registered");
        require(bytes(accountNumber).length > 0, "Account number cannot be empty");
        require(bytes(routingNumber).length > 0, "Routing number cannot be empty");

        isUserRegistered[msg.sender] = true;
        userAccountNumbers[msg.sender] = accountNumber;
        userRoutingNumbers[msg.sender] = routingNumber;
        emit UserRegistered(msg.sender);
    }

    function generateMICRNumber(address user) public returns (string memory) {
        require(isUserRegistered[user], "User not registered");
        string memory micrNumber = string(abi.encodePacked(
            userRoutingNumbers[user],
            userAccountNumbers[user],
            generateCheckNumber()
        ));
        emit MICRGenerated(user, micrNumber);
        return micrNumber;
    }

    function initiatePOSPurchase(uint256 amount, string memory retailerId) public whenNotPaused {
        require(balanceOf(msg.sender) >= amount, "Insufficient balance");
        _burn(msg.sender, amount);
        string memory micrNumber = generateMICRNumber(msg.sender);
        pendingAchTransactions.push(ACHTransaction({
            user: msg.sender,
            amount: amount,
            retailerId: retailerId,
            settled: false,
            timestamp: block.timestamp,
            micrNumber: micrNumber
        }));
        bytes32 transactionReference = keccak256(abi.encodePacked(msg.sender, amount, retailerId, block.timestamp));
        emit POSPurchase(msg.sender, amount, retailerId, transactionReference);
    }

    function settleACH(uint256 index, bool success) public onlyOwner whenNotPaused {
        require(index < pendingAchTransactions.length, "Invalid index");
        pendingAchTransactions[index].settled = success;
        emit ACHSettled(index, success);
    }

    function sendISO20022Message(
        string memory messageId,
        string memory transactionId,
        string memory sender,
        string memory receiver,
        uint256 amount,
        string memory currency,
        string memory transactionDate,
        string memory settlementDate,
        string memory paymentDetails
    ) public {
        ISO20022Message memory message = ISO20022Message({
            messageId: messageId,
            transactionId: transactionId,
            sender: sender,
            receiver: receiver,
            amount: amount,
            currency: currency,
            transactionDate: transactionDate,
            settlementDate: settlementDate,
            paymentDetails: paymentDetails
        });
        // Logic to send the ISO 20022 compliant message
        // This could involve calling an external API or service that handles ISO 20022 messaging
        emit ISO20022MessageSent(messageId, transactionId, sender, receiver, amount, currency);
    }

    function generateCheckNumber() internal view returns (string memory) {
        return string(abi.encodePacked("CHECK", uint256(keccak256(abi.encodePacked(msg.sender, block.timestamp))) % 1000000000));
    }

    function pause() public onlyOwner {
        _pause();
    }

    function unpause() public onlyOwner {
        _unpause();
    }
}
