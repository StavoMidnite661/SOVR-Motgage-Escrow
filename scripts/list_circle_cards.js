// list_circle_cards.js - Helper to find your Card ID
require('dotenv').config();
const fetch = require('node-fetch');

const CIRCLE_BEARER = process.env.CIRCLE_BEARER;

if (!CIRCLE_BEARER) {
    console.error("❌ Error: CIRCLE_BEARER not set in .env");
    console.error("   Please set it first (even if you don't have the Card ID yet).");
    process.exit(1);
}

async function main() {
    console.log("---------------------------------------------------");
    console.log("   FETCHING CIRCLE CARDS...   ");
    console.log("---------------------------------------------------");

    try {
        const response = await fetch("https://api.circle.com/v1/cards", {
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

        const cards = result.data;
        if (!cards || cards.length === 0) {
            console.log("⚠️  No cards found.");
            console.log("   You need to create a card in the Circle Console or via API first.");
            return;
        }

        console.log(`✅ Found ${cards.length} Card(s):\n`);
        
        cards.forEach((card, index) => {
            console.log(`[${index + 1}] ID:     ${card.id}`);
            console.log(`    Last4:  ${card.last4}`);
            console.log(`    Network:${card.network}`);
            console.log(`    Status: ${card.status}`);
            console.log("---------------------------------------------------");
        });

        console.log("\n👉 Copy the 'ID' above and paste it into your .env as CIRCLE_CARD_ID");

    } catch (error) {
        console.error("❌ Network Error:", error.message);
    }
}

main();
