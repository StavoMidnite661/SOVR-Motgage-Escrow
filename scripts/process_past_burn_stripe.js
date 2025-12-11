// process_past_burn_stripe.js - Process a specific transaction through Stripe
require('dotenv').config();
const { ethers } = require("ethers");
const Stripe = require('stripe');

const RPC_URL = process.env.RPC_URL || "https://mainnet.base.org";
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const TX_HASH = "0x69acdc48ad245e89089eaa13f029bcd17659fc4ab02d0ffdccb7dce8d08f2fc8";

if (!STRIPE_SECRET_KEY) {
    console.error("❌ STRIPE_SECRET_KEY not set");
    process.exit(1);
}

const stripe = new Stripe(STRIPE_SECRET_KEY);
const provider = new ethers.JsonRpcProvider(RPC_URL);

const BRIDGE_ABI = [
    "event SovereignPayment(string indexed merchant, uint256 amountUSD, string orderId, address payer, uint256 timestamp)"
];

const bridgeAddress = "0x4899F30Ee6ad38325D1E9568356Cd698c4A9E20f";
const bridge = new ethers.Contract(bridgeAddress, BRIDGE_ABI, provider);

async function main() {
    console.log("Processing past transaction:", TX_HASH);
    
    const receipt = await provider.getTransactionReceipt(TX_HASH);
    if (!receipt) {
        console.error("❌ Transaction not found");
        return;
    }
    
    for (const log of receipt.logs) {
        try {
            const parsed = bridge.interface.parseLog(log);
            if (parsed && parsed.name === "SovereignPayment") {
                const { merchant, amountUSD, orderId, payer } = parsed.args;
                const usdAmount = Number(amountUSD) / 100;
                const cents = Number(amountUSD);
                
                console.log(`\n✅ Found burn: $${usdAmount.toFixed(2)} for ${merchant}`);
                console.log(`Creating Stripe Payment Intent...`);
                
                const paymentIntent = await stripe.paymentIntents.create({
                    amount: cents,
                    currency: 'usd',
                    description: `SOVR Purchase: ${merchant}`,
                    metadata: {
                        sovr_tx: TX_HASH,
                        sovr_user: payer,
                        retailer: merchant,
                        order_id: orderId
                    }
                });
                
                console.log(`\n🎉 Payment Intent Created!`);
                console.log(`ID: ${paymentIntent.id}`);
                console.log(`Status: ${paymentIntent.status}`);
                console.log(`\nNext: Visit Stripe dashboard to complete payment`);
                console.log(`https://dashboard.stripe.com/payments/${paymentIntent.id}`);
                
                return;
            }
        } catch (e) {
            // Skip non-matching logs
        }
    }
    
    console.log("❌ No SovereignPayment event found in this transaction");
}

main().catch(console.error);
