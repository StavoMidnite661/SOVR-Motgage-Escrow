// sovereign_vault_bot.js — THE FINAL PIECE
// Burn Token → USDC to Card → Swipe → Buy Food
require('dotenv').config();
const { ethers } = require("ethers");

// CONFIGURATION
const RPC_URL = process.env.RPC_URL || "https://mainnet.base.org";
const VAULT_PRIVATE_KEY = process.env.VAULT_PRIVATE_KEY; // Wallet holding USDC reserves
const CARD_ADDRESS = process.env.CARD_ADDRESS || "0x6E0Ea58833142d5aA8f856FeAb6f05BFe406d7d5";
const ACH_PROCESSOR = "0x11c67ea01dcd2251d4347e11e32b38cbaa477f00"; // Your deployed ACHProcessor
const USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; // USDC on Base

if (!VAULT_PRIVATE_KEY) {
    console.error("❌ Error: VAULT_PRIVATE_KEY not set in .env");
    console.error("   This is the wallet that holds your USDC reserves.");
    process.exit(1);
}

const provider = new ethers.JsonRpcProvider(RPC_URL);
const vaultWallet = new ethers.Wallet(VAULT_PRIVATE_KEY, provider);

// ABIs
const ACH_ABI = [
    "event POSPurchase(address indexed user, uint256 amount, string retailerId, bytes32 transactionReference)"
];

const USDC_ABI = [
    "function transfer(address to, uint256 amount) returns (bool)",
    "function balanceOf(address) view returns (uint256)"
];

const achProcessor = new ethers.Contract(ACH_PROCESSOR, ACH_ABI, provider);
const usdc = new ethers.Contract(USDC_ADDRESS, USDC_ABI, vaultWallet);

console.log("═══════════════════════════════════════════════════");
console.log("   SOVEREIGN VAULT BOT v1.0 — LIVE");
console.log("═══════════════════════════════════════════════════");
console.log(`[VAULT]   ${vaultWallet.address}`);
console.log(`[CARD]    ${CARD_ADDRESS}`);
console.log(`[WATCH]   ${ACH_PROCESSOR}`);
console.log("═══════════════════════════════════════════════════");
console.log("Listening for token burns...\n");

// Check vault balance
usdc.balanceOf(vaultWallet.address).then(balance => {
    console.log(`[RESERVES] $${ethers.formatUnits(balance, 6)} USDC\n`);
    if (balance === 0n) {
        console.warn("⚠️  WARNING: Vault has no USDC. Settlement will fail.");
        console.warn("   Send USDC to: " + vaultWallet.address + "\n");
    }
});

// Listen for burns
achProcessor.on("POSPurchase", async (user, amount, retailerId, txRef, event) => {
    console.log("\n🔥 ═══════════════════════════════════════════════");
    console.log("   TOKEN BURN DETECTED");
    console.log("═══════════════════════════════════════════════════");
    console.log(`[USER]     ${user}`);
    console.log(`[AMOUNT]   ${ethers.formatUnits(amount, 18)} Tokens`);
    console.log(`[MERCHANT] ${retailerId}`);
    console.log(`[TX]       ${event.log.transactionHash}`);
    
    // Convert token amount to USDC (assuming 1:1 peg)
    // Token has 18 decimals, USDC has 6 decimals
    const usdcAmount = amount / 10n**12n; // Convert 18 decimals to 6 decimals
    const usdcFormatted = ethers.formatUnits(usdcAmount, 6);
    
    console.log(`\n[SETTLEMENT] Sending $${usdcFormatted} USDC to card...`);
    
    try {
        // Check vault balance
        const vaultBalance = await usdc.balanceOf(vaultWallet.address);
        if (vaultBalance < usdcAmount) {
            console.error("❌ INSUFFICIENT RESERVES");
            console.error(`   Need: $${usdcFormatted}`);
            console.error(`   Have: $${ethers.formatUnits(vaultBalance, 6)}`);
            return;
        }
        
        // Send USDC to card
        const tx = await usdc.transfer(CARD_ADDRESS, usdcAmount);
        console.log(`[TX HASH]  ${tx.hash}`);
        console.log(`[STATUS]   Waiting for confirmation...`);
        
        await tx.wait();
        
        console.log("═══════════════════════════════════════════════════");
        console.log("✅  SETTLEMENT COMPLETE");
        console.log("═══════════════════════════════════════════════════");
        console.log(`💳  $${usdcFormatted} USDC → Coinbase Card`);
        console.log(`🛒  You can now swipe at ${retailerId}`);
        console.log("═══════════════════════════════════════════════════\n");
        
    } catch (error) {
        console.error("═══════════════════════════════════════════════════");
        console.error("❌  SETTLEMENT FAILED");
        console.error("═══════════════════════════════════════════════════");
        console.error(error.message);
        console.error("═══════════════════════════════════════════════════\n");
    }
});

// Keep alive
process.stdin.resume();

console.log("Bot is running. Press Ctrl+C to stop.\n");
