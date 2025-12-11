// list_payout_recipients.js - Helper to find Payout Destinations
require('dotenv').config();
const fetch = require('node-fetch');

const CIRCLE_BEARER = process.env.CIRCLE_BEARER;

if (!CIRCLE_BEARER) {
    console.error("❌ Error: CIRCLE_BEARER not set in .env");
    process.exit(1);
}

async function main() {
    console.log("---------------------------------------------------");
    console.log("   FETCHING PAYOUT RECIPIENTS...   ");
    console.log("---------------------------------------------------");

    try {
        const response = await fetch("https://api.circle.com/v1/payouts/recipients", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${CIRCLE_BEARER}`,
                "Content-Type": "application/json"
            }
        });

        const result = await response.json();

        if (result.error) {
            console.error("❌ API Error:", JSON.stringify(result.error, null, 2));
            return;
        }

        const recipients = result.data;
        if (!recipients || recipients.length === 0) {
            console.log("⚠️  No recipients found.");
            console.log("   You need to add a 'Payout Recipient' (your card/bank) in the Circle Console.");
            return;
        }

        console.log(`✅ Found ${recipients.length} Recipient(s):\n`);
        
        recipients.forEach((recipient, index) => {
            console.log(`[${index + 1}] ID:          ${recipient.id}`);
            console.log(`    Description: ${recipient.description}`);
            console.log(`    Email:       ${recipient.email}`);
            console.log(`    Status:      ${recipient.status}`);
            console.log("---------------------------------------------------");
        });

        console.log("\n👉 If one of these is your card, copy the 'ID' and use it.");

    } catch (error) {
        console.error("❌ Network Error:", error.message);
    }
}

main();
