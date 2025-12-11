// list_payment_methods.js - See your saved payment methods
require('dotenv').config();
const Stripe = require('stripe');

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

if (!STRIPE_SECRET_KEY) {
    console.error("❌ STRIPE_SECRET_KEY not set");
    process.exit(1);
}

const stripe = new Stripe(STRIPE_SECRET_KEY);

async function main() {
    console.log("Fetching your saved payment methods...\n");
    
    try {
        // List all payment methods
        const paymentMethods = await stripe.paymentMethods.list({
            limit: 10,
        });
        
        if (paymentMethods.data.length === 0) {
            console.log("❌ No saved payment methods found.");
            console.log("\nYou need to add a payment method first:");
            console.log("1. Go to https://dashboard.stripe.com/settings/payment_methods");
            console.log("2. Add a card or bank account");
            console.log("3. Run this script again");
            return;
        }
        
        console.log(`✅ Found ${paymentMethods.data.length} payment method(s):\n`);
        
        paymentMethods.data.forEach((pm, index) => {
            console.log(`[${index + 1}] ID: ${pm.id}`);
            console.log(`    Type: ${pm.type}`);
            if (pm.card) {
                console.log(`    Card: **** **** **** ${pm.card.last4}`);
                console.log(`    Brand: ${pm.card.brand}`);
                console.log(`    Expires: ${pm.card.exp_month}/${pm.card.exp_year}`);
            }
            if (pm.us_bank_account) {
                console.log(`    Bank: ${pm.us_bank_account.bank_name}`);
                console.log(`    Account: ****${pm.us_bank_account.last4}`);
            }
            console.log();
        });
        
        console.log("📋 To use one of these for auto-payment:");
        console.log("   Copy the ID and add to your .env:");
        console.log("   STRIPE_PAYMENT_METHOD_ID=pm_xxxxx");
        
    } catch (error) {
        console.error("❌ Error:", error.message);
    }
}

main();
