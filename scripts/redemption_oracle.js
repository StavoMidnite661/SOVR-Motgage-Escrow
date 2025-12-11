const ethers = require('ethers');
const fs = require('fs');
const path = require('path');

// --- CONFIGURATION ---
const CONFIG = {
    // Base Mainnet RPC
    RPC_URL: process.env.RPC_URL || "https://mainnet.base.org", 
    // SOVRCreditBridgePOS Address from Image
    CONTRACT_ADDRESS: "0x11c67ea01dcd2251d4347e11e32b38cbaa477f00", 
    POLL_INTERVAL: 5000
};

// --- ABI (Matching CreditProcessorContract.sol / SOVRCreditBridgePOS) ---
const CONTRACT_ABI = [
    "event POSPurchase(address indexed user, uint256 amount, string retailerId, bytes32 transactionReference)",
    "function initiatePOSPurchase(uint256 amount, string memory retailerId) public"
];

async function main() {
    console.log("---------------------------------------------------");
    console.log("   SOVEREIGN REDEMPTION ORACLE v1.1   ");
    console.log("   Target: SOVRCreditBridgePOS");
    console.log("   Address: " + CONFIG.CONTRACT_ADDRESS);
    console.log("---------------------------------------------------");

    const provider = new ethers.JsonRpcProvider(CONFIG.RPC_URL);
    
    try {
        const net = await provider.getNetwork();
        console.log(`[STATUS] Connected to network: ${net.name} (${net.chainId})`);
    } catch (e) {
        console.error("[ERROR] Could not connect to RPC. Check your internet.");
        return;
    }

    const contract = new ethers.Contract(CONFIG.CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    console.log(`[INFO] Listening for 'POSPurchase' events...`);

    // --- EVENT LISTENER ---
    contract.on("POSPurchase", (user, amount, retailerId, txRef, event) => {
        const date = new Date().toLocaleString();
        // Assuming 18 decimals for ACHCR/SOVRCR1
        const amountFmt = ethers.formatUnits(amount, 18); 

        console.log("\n===================================================");
        console.log("🚨  PURCHASE SIGNAL DETECTED  🚨");
        console.log("===================================================");
        console.log(`TIME:      ${date}`);
        console.log(`USER:      ${user}`);
        console.log(`RETAILER:  ${retailerId}`);
        console.log(`AMOUNT:    ${amountFmt}`);
        console.log(`REF:       ${txRef}`);
        console.log("---------------------------------------------------");
        
        generateSettlementTicket(txRef, user, retailerId, amountFmt);
    });

    // Keep process alive
    process.stdin.resume();
}

function generateSettlementTicket(id, user, provider, amount) {
    const ticket = `
    [SOVEREIGN SETTLEMENT TICKET]
    -----------------------------
    AUTHORIZED SPEND: ${provider}
    AMOUNT:           ${amount}
    
    AUTHORITY:        SOVR Credit Bridge (POS)
    USER:             ${user}
    
    This ticket confirms that tokens were burned on-chain 
    to authorize this off-chain transaction.
    
    SETTLEMENT METHOD: TRUST DEBIT / COINBASE CARD
    -----------------------------
    REF: ${id}
    `;
    
    console.log(ticket);
    
    const filename = `ticket_${id.toString().slice(0, 10)}.txt`;
    fs.writeFileSync(filename, ticket);
    console.log(`[INFO] Ticket saved to ${filename}`);
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
