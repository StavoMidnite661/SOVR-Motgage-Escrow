const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);

  // Configuration
  const TOKEN_ADDRESS = "0x65e75d0fc656a2e1bef17e9a2a8de58d82390422"; // USDC/SOVR
  const BRIDGE_ADDRESS = "0x5b596d5dc602bf409b4ff8c1195f8c4268760c74"; // LegacyBridge
  
  // Wallets
  const GRANTOR_ADDRESS = "0x4108B8F3BE54d5B6Ed2bdd048D2a96AB6A84ECdc"; // User / GM Family Trust Treasury
  
  // Generate Claimant Wallet (Paper Wallet Strategy)
  const claimantWallet = hre.ethers.Wallet.createRandom();
  const CLAIMANT_ADDRESS = claimantWallet.address;
  console.log("\n!!! GENERATED CLAIMANT WALLET !!!");
  console.log("Address:", CLAIMANT_ADDRESS);
  console.log("Private Key (SAVE THIS FOR NOTICE):", claimantWallet.privateKey);
  console.log("!!! --------------------------- !!!\n");

  // Escrow Parameters
  const PROVE_BY = Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60); // 30 Days from now
  const ESCROW_ID = hre.ethers.id("D-101-CV-2023-01740"); // Case ID Hash
  const REQUIRED_VERIFICATIONS = 1;
  
  const CLAIMANT_FIAT = "ISO20022: Planet Home Lending";
  const GRANTOR_FIAT = "ISO20022: Valley Strong FCU";

  console.log("Deploying SovereignEscrowLoan...");
  console.log("Token:", TOKEN_ADDRESS);
  console.log("Bridge:", BRIDGE_ADDRESS);
  console.log("Claimant:", CLAIMANT_ADDRESS);
  console.log("Grantor:", GRANTOR_ADDRESS);

  const SovereignEscrowLoan = await hre.ethers.getContractFactory("SovereignEscrowLoan");
  const escrow = await SovereignEscrowLoan.deploy(
    TOKEN_ADDRESS,
    CLAIMANT_ADDRESS,
    GRANTOR_ADDRESS,
    PROVE_BY,
    ESCROW_ID,
    REQUIRED_VERIFICATIONS,
    BRIDGE_ADDRESS,
    CLAIMANT_FIAT,
    GRANTOR_FIAT
  );

  await escrow.waitForDeployment();

  const address = await escrow.getAddress();
  console.log("SovereignEscrowLoan deployed to:", address);
  
  // Output for easy copying
  console.log("\nUpdate index.html with:");
  console.log(`address: "${address}"`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
