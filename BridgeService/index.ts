import { ethers } from 'ethers';
import * as dotenv from 'dotenv';

dotenv.config();

// Configuration
const RPC_URL = process.env.RPC_URL || 'http://127.0.0.1:8545';
const BRIDGE_ADDRESS = process.env.BRIDGE_ADDRESS;
const PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY;

if (!BRIDGE_ADDRESS || !PRIVATE_KEY) {
    console.error("Missing BRIDGE_ADDRESS or ORACLE_PRIVATE_KEY in .env");
    process.exit(1);
}

// ABI for LegacyBridge (Events and Functions we need)
const BRIDGE_ABI = [
    "event BridgeRequested(bytes32 indexed requestId, address indexed requester, uint256 amount, string fiatDetails)",
    "function completeBridge(bytes32 requestId) external",
    "function failBridge(bytes32 requestId, string reason) external"
];

async function main() {
    console.log("Starting SOVR Legacy Bridge Oracle...");
    
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    const bridgeContract = new ethers.Contract(BRIDGE_ADDRESS, BRIDGE_ABI, wallet);

    console.log(`Connected to network: ${RPC_URL}`);
    console.log(`Watching Bridge Contract: ${BRIDGE_ADDRESS}`);
    console.log(`Oracle Address: ${wallet.address}`);

    // Listen for BridgeRequested events
    bridgeContract.on("BridgeRequested", async (requestId, requester, amount, fiatDetails, event) => {
        console.log(`\n[NEW REQUEST] ID: ${requestId}`);
        console.log(`  Requester: ${requester}`);
        console.log(`  Amount: ${ethers.formatUnits(amount, 18)} Tokens`); // Assuming 18 decimals
        console.log(`  Fiat Details: ${fiatDetails}`);

        try {
            // 1. Validate Request (Anti-Money Laundering / KYC checks would go here)
            console.log("  Validating request...");
            
            // 2. Process Off-Chain (Mocking ISO 8583 / ACH)
            console.log("  Initiating ISO 8583 / ACH transfer...");
            await processLegacyPayment(fiatDetails, amount);
            console.log("  Legacy payment successful.");

            // 3. Finalize on Chain
            console.log("  Finalizing on-chain...");
            const tx = await bridgeContract.completeBridge(requestId);
            console.log(`  Tx Sent: ${tx.hash}`);
            await tx.wait();
            console.log("  Bridge Completed On-Chain ✅");

        } catch (error: any) {
            console.error(`  ❌ Error processing bridge: ${error.message}`);
            try {
                const tx = await bridgeContract.failBridge(requestId, "Legacy Payment Failed");
                await tx.wait();
                console.log("  Bridge Failed On-Chain (Refunded) ↩️");
            } catch (failError) {
                console.error("  CRITICAL: Failed to report failure on-chain", failError);
            }
        }
    });
}

// Mock function to simulate banking delay and success
async function processLegacyPayment(details: string, amount: bigint): Promise<void> {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            // Simulate 90% success rate
            if (Math.random() > 0.1) {
                resolve();
            } else {
                reject(new Error("Bank API Timeout"));
            }
        }, 5000); // 5 second delay
    });
}

main().catch((error) => {
    console.error("Fatal Error:", error);
    process.exit(1);
});
