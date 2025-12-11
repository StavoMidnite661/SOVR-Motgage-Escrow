// stripe_settlement_oracle.js — THE FINAL SOLUTION
// Burn Token → Stripe Payment → Food
require('dotenv').config();
const { ethers } = require("ethers");
const Stripe = require('stripe');

// CONFIGURATION
const RPC_URL = process.env.RPC_URL || "https://mainnet.base.org";
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const ACH_PROCESSOR = "0x11c67ea01dcd2251d4347e11e32b38cbaa477f00";

if (!STRIPE_SECRET_KEY) {
    console.error("❌ Error: STRIPE_SECRET_KEY not set in .env");
    console.error("   Get it from: https://dashboard.stripe.com/apikeys");
    process.exit(1);
}

const stripe = new Stripe(STRIPE_SECRET_KEY);
const provider = new ethers.JsonRpcProvider(RPC_URL);

const ACH_ABI = [
    "event POSPurchase(address indexed user, uint256 amount, string retailerId, bytes32 transactionReference)"
];

const achProcessor = new ethers.Contract(ACH_PROCESSOR, ACH_ABI, provider);

console.log("═══════════════════════════════════════════════════");
console.log("   STRIPE SETTLEMENT ORACLE v1.0 — LIVE");
console.log("═══════════════════════════════════════════════════");
console.log(`[STRIPE]  Connected`);
console.log(`[WATCH]   ${ACH_PROCESSOR}`);
console.log("═══════════════════════════════════════════════════");
console.log("Listening for token burns...\n");

achProcessor.on("POSPurchase", async (user, amount, retailerId, txRef, event) => {
    console.log("\n🔥 ═══════════════════════════════════════════════");
    console.log("   TOKEN BURN DETECTED");
    console.log("═══════════════════════════════════════════════════");
    console.log(`[USER]     ${user}`);
    console.log(`[AMOUNT]   ${ethers.formatUnits(amount, 18)} Tokens`);
    console.log(`[MERCHANT] ${retailerId}`);
    console.log(`[TX]       ${event.log.transactionHash}`);
    
    // Convert to USD cents (Stripe uses cents)
    const usdAmount = Number(ethers.formatUnits(amount, 18));
    const cents = Math.round(usdAmount * 100);
    
    console.log(`\n[STRIPE]   Creating Payment Intent for $${usdAmount.toFixed(2)}...`);
    
    try {
        // Create a Payment Intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: cents,
            currency: 'usd',
            description: `SOVR Purchase: ${retailerId}`,
            metadata: {
                sovr_tx: event.log.transactionHash,
                sovr_user: user,
                retailer: retailerId
            },
            // If you have a saved payment method, add it here:
            // payment_method: 'pm_xxxxx',
            // confirm: true,
            // automatic_payment_methods: {
            //     enabled: true,
            //     allow_redirects: 'never'
            // }
        });
        
        console.log(`[INTENT]   ${paymentIntent.id}`);
        console.log(`[STATUS]   ${paymentIntent.status}`);
        
        if (paymentIntent.status === 'requires_payment_method') {
            console.log("\n⚠️  PAYMENT METHOD REQUIRED");
            console.log("   You need to attach a payment method to this intent.");
            console.log("   Visit: https://dashboard.stripe.com/payments/" + paymentIntent.id);
        } else if (paymentIntent.status === 'succeeded') {
            console.log("═══════════════════════════════════════════════════");
            console.log("✅  PAYMENT SUCCEEDED");
            console.log("═══════════════════════════════════════════════════");
            console.log(`💳  $${usdAmount.toFixed(2)} charged`);
            console.log(`🛒  You can now purchase from ${retailerId}`);
            console.log("═══════════════════════════════════════════════════\n");
        }
        
    } catch (error) {
        console.error("═══════════════════════════════════════════════════");
        console.error("❌  STRIPE ERROR");
        console.error("═══════════════════════════════════════════════════");
        console.error(error.message);
        console.error("═══════════════════════════════════════════════════\n");
    }
});

process.stdin.resume();
console.log("Oracle is running. Press Ctrl+C to stop.\n");
