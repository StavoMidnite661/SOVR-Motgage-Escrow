const hre = require("hardhat");

async function main() {
  console.log("---------------------------------------------------");
  console.log("   DEPLOYING SOVEREIGN REDEMPTION BRIDGE   ");
  console.log("---------------------------------------------------");

  // CONFIGURATION
  // Replace with your actual token address on the target network
  // Using the deployed SOVRCreditBridgePOS (ACHCR) address
  const TOKEN_ADDRESS = process.env.TOKEN_ADDRESS || "0x11c67ea01dcd2251d4347e11e32b38cbaa477f00"; 

  if (TOKEN_ADDRESS === "0xYourTokenAddressHere") {
      console.warn("⚠️  WARNING: TOKEN_ADDRESS is not set. Please set it in the script or .env.");
      console.warn("   Using a dummy address for dry-run purposes only.");
  }

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const RedemptionBridge = await hre.ethers.getContractFactory("RedemptionBridge");
  const bridge = await RedemptionBridge.deploy(TOKEN_ADDRESS);

  await bridge.waitForDeployment();

  const address = await bridge.getAddress();
  console.log("---------------------------------------------------");
  console.log("✅  RedemptionBridge Deployed!");
  console.log(`   Address: ${address}`);
  console.log("---------------------------------------------------");
  console.log("NEXT STEPS:");
  console.log("1. Update scripts/redemption_oracle.js with this address.");
  console.log("2. Run the oracle: node scripts/redemption_oracle.js");
  console.log("---------------------------------------------------");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
