// process_past_redemption.js — Replay a past transaction to trigger Circle Pay
require('dotenv').config();
const { ethers } = require("ethers");
const fetch = require('node-fetch');

// CONFIGURATION
const RPC_URL = process.env.RPC_URL || "https://mainnet.base.org";
const BRIDGE_ADDRESS = process.env.BRIDGE_ADDRESS || "0x4899F30Ee6ad38325D1E9568356Cd698c4A9E20f";
const CIRCLE_BEARER = process.env.CIRCLE_BEARER;
const CIRCLE_CARD_ID = process.env.CIRCLE_CARD_ID;

// The Transaction Hash you want to replay
const TX_HASH = "0xae3d9aa1b819cc415a586a6cc3fe27b1100c43fcc4d1ad0ae4478264220d94b3";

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

async function main() {
    console.log("---------------------------------------------------");
    console.log("   SOVEREIGN REPLAY TOOL v1.0   ");
    console.log("   Processing TX: " + TX_HASH);
    console.log("---------------------------------------------------");

    const receipt = await provider.getTransactionReceipt(TX_HASH);
    if (!receipt) {
        console.error("❌ Transaction not found!");
        return;
    }

    // Parse logs
    for (const log of receipt.logs) {
        try {
            const parsedLog = bridge.interface.parseLog(log);
            if (parsedLog && parsedLog.name === "SovereignPayment") {
                const { merchant, amountUSD, orderId, payer, timestamp } = parsedLog.args;
                
                console.log(`✅ FOUND EVENT: SovereignPayment`);
                console.log(`   Merchant: ${merchant}`);
                console.log(`   Amount:   $${(Number(amountUSD)/100).toFixed(2)}`);
                console.log(`   Order ID: ${orderId}`);
                
                await triggerCirclePayment(merchant, amountUSD, orderId);
                return;
            }
        } catch (e) {
            // Ignore logs that don't match our event
        }
    }
    console.error("❌ No SovereignPayment event found in this transaction.");
}

async function triggerCirclePayment(merchant, amountUSD, orderId) {
    const amountDollars = (Number(amountUSD) / 100).toFixed(2);
    
    console.log(`\n[CIRCLE] Replaying Payment to API...`);

    const paymentBody = {
        idempotencyKey: orderId + "-REPLAY", // Unique key for replay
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
        description: `SOVR Replay: ${merchant} - ${orderId}`,
        destination: {
            type: "wire", 
            beneficiary: {
                name: "Instacart Holdings",
                address1: "50 Beale St",
                city: "San Francisco",
                country: "US",
                line1: "50 Beale St",
                postalCode: "94105",
                district: "CA"
            },
            accountNumber: "1234567890", 
            routingNumber: "021000021"   
        }
    };

    console.log("⚠️  SIMULATION MODE (Uncomment fetch to go live)");
    console.log("   Payload prepared for Circle API:");
    console.log(JSON.stringify(paymentBody, null, 2));
    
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
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
