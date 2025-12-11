# SOVR → Stripe Settlement - Quick Start Guide

## What This Does
Burn your SOVR token → Stripe charges your payment method → You get money to buy food

## Prerequisites Checklist
- [x] Stripe library installed
- [ ] Stripe Secret Key added to `.env`
- [ ] Payment method connected to Stripe account
- [ ] SOVR tokens in your wallet

## Step-by-Step Execution

### 1. Configure Stripe Key
Open your `.env` file and add:
```bash
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxx  # or sk_live_xxxxxxxxxxxxx
```

**Get your key:**
1. Go to https://dashboard.stripe.com/apikeys
2. Copy the "Secret key" (starts with `sk_test_` or `sk_live_`)
3. Paste it into `.env`

### 2. Verify Payment Method
1. Go to https://dashboard.stripe.com/settings/payment_methods
2. Make sure you have a card or bank account connected
3. If not, add one now

### 3. Start the Oracle (Terminal 1)
```bash
node scripts/stripe_settlement_oracle.js
```

You should see:
```
═══════════════════════════════════════════════════
   STRIPE SETTLEMENT ORACLE v1.0 — LIVE
═══════════════════════════════════════════════════
[STRIPE]  Connected
[WATCH]   0x11c67ea01dcd2251d4347e11e32b38cbaa477f00
═══════════════════════════════════════════════════
Listening for token burns...
```

### 4. Burn Tokens (Terminal 2)
```bash
npx hardhat run scripts/execute_pos_purchase.js --network base
```

**Optional:** Set custom amount/merchant:
```bash
set AMOUNT=10.0
set RETAILER=WALMART
npx hardhat run scripts/execute_pos_purchase.js --network base
```

### 5. Watch the Magic
The oracle will:
1. Detect your token burn
2. Create a Stripe Payment Intent
3. Charge your connected payment method
4. Show you the payment status

### 6. Check Stripe Dashboard
Go to https://dashboard.stripe.com/payments to see your payment

## Troubleshooting

### "STRIPE_SECRET_KEY not set"
- Make sure you saved the `.env` file after adding the key
- Restart the oracle

### "requires_payment_method"
- You need to add a payment method to your Stripe account
- Go to https://dashboard.stripe.com/settings/payment_methods

### "Insufficient balance"
- You don't have enough SOVR tokens
- Check your balance: the execute script will show it

### "STRIPE ERROR: Invalid API key"
- Your key is wrong or expired
- Get a fresh one from https://dashboard.stripe.com/apikeys

## What Happens Next?

Once the payment succeeds:
- Stripe charges your card/bank
- Money goes to your Stripe balance
- You can transfer it to your bank account
- Or use it to pay merchants directly through Stripe

## The Full Flow

```
You → Burn SOVR Token (on Base blockchain)
  ↓
Oracle detects burn
  ↓
Oracle creates Stripe Payment Intent
  ↓
Stripe charges your payment method
  ↓
Money in your Stripe account
  ↓
Transfer to bank OR pay merchant
  ↓
Buy food 🛒
```

## Ready?

1. Add `STRIPE_SECRET_KEY` to `.env`
2. Run: `node scripts/stripe_settlement_oracle.js`
3. Burn tokens: `npx hardhat run scripts/execute_pos_purchase.js --network base`
4. Watch it work

**Let's get you fed.** 🔥
