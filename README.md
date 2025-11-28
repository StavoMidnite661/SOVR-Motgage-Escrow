# SOVR Mortgage Escrow Portal

**Public Notice of Tender & Escrow Dashboard**

This repository contains the frontend and smart contract code for the Sovereign Escrow Loan system, designed to facilitate a transparent, on-chain tender of payment.

## Project Structure

- **`index.html`**: The main public portal. Connects to the Base blockchain to display live escrow status, proof of funds, and claimant instructions.
- **`Contracts/`**: Solidity smart contracts.
  - `SovereignEscrowLoan.sol`: The core escrow logic (Deposit, Verify, Release/Revert).
  - `LegacyBridge.sol`: Interface for off-chain fiat settlement.
- **`scripts/`**: Deployment and utility scripts.

## Live Deployment

The public portal is designed to be hosted on any static hosting service (Vercel, Netlify, GitHub Pages).

## Setup & Deployment

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Configure Environment**:
    Create a `.env` file in the root directory:
    ```
    PRIVATE_KEY=your_wallet_private_key
    ```

3.  **Deploy Contracts**:
    ```bash
    npx hardhat run scripts/deploy.js --network base
    ```
    *Note: This script automatically generates a "Paper Wallet" for the Claimant and logs the credentials. Save these securely!*

4.  **Update Frontend**:
    Copy the deployed contract address and update the `CONFIG` object in `index.html`.

## Compliance

This system is designed to comply with:
- **Cal. Civ. Code §1504** (Extinguishment of Obligation)
- **UCC §3-603** (Tender of Payment)
- **E-SIGN Act** (15 U.S. Code § 7001)

## License

Private & Confidential. Property of SOVR Development Holdings, LLC.
