// inspect_transaction.js - See what actually happened
require('dotenv').config();
const { ethers } = require("ethers");

const RPC_URL = process.env.RPC_URL || "https://mainnet.base.org";
const TX_HASH = "0x69acdc48ad245e89089eaa13f029bcd17659fc4ab02d0ffdccb7dce8d08f2fc8";

const provider = new ethers.JsonRpcProvider(RPC_URL);

async function main() {
    console.log("Inspecting transaction:", TX_HASH, "\n");
    
    const receipt = await provider.getTransactionReceipt(TX_HASH);
    if (!receipt) {
        console.error("❌ Transaction not found");
        return;
    }
    
    console.log(`Status: ${receipt.status === 1 ? '✅ Success' : '❌ Failed'}`);
    console.log(`Block: ${receipt.blockNumber}`);
    console.log(`Gas Used: ${receipt.gasUsed.toString()}`);
    console.log(`\nLogs (${receipt.logs.length} total):\n`);
    
    for (let i = 0; i < receipt.logs.length; i++) {
        const log = receipt.logs[i];
        console.log(`Log ${i}:`);
        console.log(`  Contract: ${log.address}`);
        console.log(`  Topics: ${log.topics.length}`);
        log.topics.forEach((topic, idx) => {
            console.log(`    [${idx}] ${topic}`);
        });
        console.log(`  Data: ${log.data.substring(0, 66)}...`);
        console.log();
    }
    
    // Try to decode with known ABIs
    const redemptionABI = [
        "event RedemptionRequested(bytes32 indexed requestId, address indexed user, string provider, uint256 amount, uint256 timestamp)",
        "event SovereignPayment(string indexed merchant, uint256 amountUSD, string orderId, address payer, uint256 timestamp)"
    ];
    
    const iface = new ethers.Interface(redemptionABI);
    
    console.log("Attempting to decode events:\n");
    for (const log of receipt.logs) {
        try {
            const parsed = iface.parseLog(log);
            if (parsed) {
                console.log(`✅ Decoded: ${parsed.name}`);
                console.log(`   Args:`, parsed.args);
                console.log();
            }
        } catch (e) {
            // Not a matching event
        }
    }
}

main().catch(console.error);
