// instacart_direct_pay.js — 100% ON-CHAIN TO REAL CARD PAYMENT
require('dotenv').config();
const { ethers } = require("ethers");
const fetch = require('node-fetch');

// CONFIGURATION
const RPC_URL = process.env.RPC_URL || "https://mainnet.base.org";
const BRIDGE_ADDRESS = process.env.BRIDGE_ADDRESS || "0x4899F30Ee6ad38325D1E9568356Cd698c4A9E20f"; 
const CIRCLE_BEARER = process.env.CIRCLE_BEARER;
const CIRCLE_CARD_ID = process.env.CIRCLE_CARD_ID; // The Source Card ID in Circle

if (!BRIDGE_ADDRESS) {
    console.error("❌ Error: BRIDGE_ADDRESS not set in .env");
    process.exit(1);
}
if (!CIRCLE_BEARER) {
    console.error("❌ Error: CIRCLE_BEARER not set in .env");
    process.exit(1);
}

const provider = new ethers.JsonRpcProvider(RPC_URL);

// ABI for the SovereignPayment event
const BRIDGE_ABI = [
  "event SovereignPayment(string indexed merchant, uint256 amountUSD, string orderId, address payer, uint256 timestamp)"
];

const bridge = new ethers.Contract(BRIDGE_ADDRESS, BRIDGE_ABI, provider);

console.log("---------------------------------------------------");
console.log("   SOVEREIGN CIRCLE PAY BOT v1.0   ");
console.log("   Target: " + BRIDGE_ADDRESS);
console.log("   Listening for 'SovereignPayment' events...");
console.log("---------------------------------------------------");

bridge.on("SovereignPayment", async (merchant, amountUSD, orderId, payer, ts, event) => {
  // Filter for supported merchants if needed
  if (!merchant.toUpperCase().includes("INSTACART") && !merchant.toUpperCase().includes("WALMART")) {
      console.log(`[SKIP] Merchant ${merchant} not in auto-pay list.`);
      return;
  }

  // amountUSD is in cents (uint256)
  const amountCents = amountUSD.toString();
  const amountDollars = (Number(amountUSD) / 100).toFixed(2);

  console.log("\n===================================================");
  console.log(`🚀 SOVEREIGN BURN DETECTED`);
  console.log(`   Merchant: ${merchant}`);
  console.log(`   Amount:   $${amountDollars}`);
  console.log(`   Order ID: ${orderId}`);
  console.log(`   Payer:    ${payer}`);
  console.log("===================================================");

  try {
      console.log(`[CIRCLE] Initiating Payment via API...`);
      
      // CALL CIRCLE TO PAY MERCHANT DIRECTLY VIA CARD-ON-FILE
      // Note: In a real scenario, 'destination' would be the merchant's specific details.
      // For this demo/template, we use a generic ACH destination or Card destination.
      // You must update the 'destination' object with the real merchant details or use a Circle Transfer to a known wallet.
      // Here we simulate a card payment or transfer.
      
      const paymentBody = {
        idempotencyKey: orderId, // Use Order ID as idempotency key
        metadata: {
            email: "sovr.empire@sovr.credit",
            sessionId: orderId,
            ipAddress: "127.0.0.1"
        },
        amount: {
            amount: amountDollars,
            currency: "USD"
        },
        source: {
            id: CIRCLE_CARD_ID,
            type: "card"
        },
        description: `SOVR Payment: ${merchant} - ${orderId}`,
        // DESTINATION: Update this with the specific merchant's bank details if paying via ACH/Wire
        // Or if paying to a blockchain address, use type: "blockchain"
        // For this demo, we'll assume we are funding a "Spending Wallet" or similar.
        // We will log the payload for verification.
        destination: {
            type: "wire", // Example: Wire to Merchant
            beneficiary: {
                name: "Instacart Holdings",
                address1: "50 Beale St",
                city: "San Francisco",
                country: "US",
                line1: "50 Beale St",
                postalCode: "94105",
                district: "CA"
            },
            accountNumber: "1234567890", // PLACEHOLDER
            routingNumber: "021000021"   // PLACEHOLDER
        }
      };

      // UNCOMMENT TO ENABLE REAL PAYMENT
      /*
      const response = await fetch("https://api.circle.com/v1/payments", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${CIRCLE_BEARER}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(paymentBody)
      });

      const result = await response.json();
      if (result.error) {
          throw new Error(JSON.stringify(result.error));
      }
      console.log("✅ CIRCLE PAYMENT SUCCESS:", result.data.id);
      */
     
      console.log("⚠️  SIMULATION MODE (Uncomment fetch to go live)");
      console.log("   Payload prepared for Circle API:");
      console.log(JSON.stringify(paymentBody, null, 2));

  } catch (error) {
      console.error("❌ PAYMENT FAILED:", error.message);
  }
});

// Keep process alive
process.stdin.resume();
