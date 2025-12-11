// create_stripe_payment.js - Manually create payment for your burn
require('dotenv').config();
const Stripe = require('stripe');

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

if (!STRIPE_SECRET_KEY) {
    console.error("❌ STRIPE_SECRET_KEY not set");
    process.exit(1);
}

const stripe = new Stripe(STRIPE_SECRET_KEY);

async function main() {
    console.log("Creating Stripe Payment Intent for your burn...\n");
    
    // From the transaction inspection:
    // Amount: 100 cents = $1.00
    // Merchant: INSTACART
    // Order ID: SOVR-1764629411-2
    
    const paymentIntent = await stripe.paymentIntents.create({
        amount: 100, // $1.00 in cents
        currency: 'usd',
        description: 'SOVR Purchase: INSTACART',
        metadata: {
            sovr_tx: '0x69acdc48ad245e89089eaa13f029bcd17659fc4ab02d0ffdccb7dce8d08f2fc8',
            sovr_user: '0x4108B8F3BE54d5B6Ed2bdd048D2a96AB6A84ECdc',
            retailer: 'INSTACART',
            order_id: 'SOVR-1764629411-2'
        },
        // Uncomment these if you have a saved payment method:
        // payment_method: 'pm_xxxxx',
        // confirm: true
    });
    
    console.log("✅ Payment Intent Created!");
    console.log(`\nID: ${paymentIntent.id}`);
    console.log(`Amount: $${(paymentIntent.amount / 100).toFixed(2)}`);
    console.log(`Status: ${paymentIntent.status}`);
    console.log(`\nClient Secret: ${paymentIntent.client_secret}`);
    console.log(`\n📋 Next Steps:`);
    
    if (paymentIntent.status === 'requires_payment_method') {
        console.log(`\n1. Visit your Stripe dashboard:`);
        console.log(`   https://dashboard.stripe.com/test/payments/${paymentIntent.id}`);
        console.log(`\n2. Or complete payment programmatically by adding a payment method`);
        console.log(`\n3. Or use the client secret in a frontend to collect payment`);
    } else if (paymentIntent.status === 'succeeded') {
        console.log(`\n🎉 Payment already succeeded!`);
    }
}

main().catch(console.error);
