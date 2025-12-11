// test_stripe.js - Verify Stripe key works
require('dotenv').config();
const Stripe = require('stripe');

console.log("Testing Stripe configuration...\n");

const key = process.env.STRIPE_SECRET_KEY;

if (!key) {
    console.error("❌ STRIPE_SECRET_KEY not found in .env");
    console.error("\nMake sure your .env file has:");
    console.error("STRIPE_SECRET_KEY=sk_test_xxxxx");
    console.error("\n(or sk_live_xxxxx for live mode)");
    process.exit(1);
}

console.log("✅ Key found in .env");
console.log(`   Type: ${key.startsWith('sk_live_') ? 'LIVE' : 'TEST'}`);
console.log(`   Length: ${key.length} characters`);

try {
    const stripe = new Stripe(key);
    console.log("\n✅ Stripe initialized successfully");
    console.log("\nTesting API connection...");
    
    stripe.balance.retrieve().then(balance => {
        console.log("✅ Connected to Stripe!");
        console.log(`   Available: $${(balance.available[0]?.amount || 0) / 100}`);
        console.log(`   Pending: $${(balance.pending[0]?.amount || 0) / 100}`);
        console.log("\n🎉 Stripe is ready to use!");
    }).catch(err => {
        console.error("❌ API Error:", err.message);
    });
    
} catch (error) {
    console.error("❌ Failed to initialize Stripe:", error.message);
}
