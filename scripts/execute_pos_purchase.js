const hre = require("hardhat");

async function main() {
  console.log("---------------------------------------------------");
  console.log("   EXECUTING SOVEREIGN POS PURCHASE   ");
  console.log("---------------------------------------------------");

  // CONFIGURATION
  const CONTRACT_ADDRESS = "0x4899F30Ee6ad38325D1E9568356Cd698c4A9E20f"; // New RedemptionBridge
  
  const AMOUNT_Human = process.env.AMOUNT || "1.0"; // Default 1.0 Token
  const RETAILER = process.env.RETAILER || "INSTACART";
  
  const [signer] = await hre.ethers.getSigners();
  console.log(`[USER]    ${signer.address}`);
  console.log(`[TARGET]  ${CONTRACT_ADDRESS}`);
  console.log(`[ACTION]  Redeem: ${AMOUNT_Human} TOKENS @ ${RETAILER}`);

  // ABI for redeem
  const ABI = [
    "function redeem(string calldata provider, uint256 amount) external"
  ];

  const contract = new hre.ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

  // Convert amount to Wei (18 decimals)
  const amountWei = hre.ethers.parseUnits(AMOUNT_Human, 18);

  console.log(`[TX]      Sending transaction...`);
  
  try {
      // Note: The token must be approved first if using transferFrom, 
      // but RedemptionBridge uses safeTransferFrom. 
      // If the user hasn't approved the bridge, this will fail.
      // However, if the user is the owner and the token allows it, or if we assume approval is done.
      // For a smooth UX, we should check allowance and approve if needed.
      // But for now, let's assume the user might need to approve.
      // Actually, let's add approval logic to be safe.
      
      // We need the token address to approve.
      // We can get it from the bridge if we add a view function to the ABI, or just know it.
      // We know it is 0x11c67ea01dcd2251d4347e11e32b38cbaa477f00
      
      const TOKEN_ADDRESS = "0x11c67ea01dcd2251d4347e11e32b38cbaa477f00";
      const TOKEN_ABI = [
          "function approve(address spender, uint256 amount) external returns (bool)",
          "function allowance(address owner, address spender) view returns (uint256)"
      ];
      const token = new hre.ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, signer);
      
      const allowance = await token.allowance(signer.address, CONTRACT_ADDRESS);
      if (allowance < amountWei) {
          console.log(`[APPROVE] Approving Bridge to spend tokens...`);
          const txApprove = await token.approve(CONTRACT_ADDRESS, hre.ethers.MaxUint256);
          await txApprove.wait();
          console.log(`[APPROVE] Done.`);
      }

      const tx = await contract.redeem(RETAILER, amountWei);
      console.log(`[HASH]    ${tx.hash}`);
      console.log(`[STATUS]  Waiting for confirmation...`);
      
      await tx.wait();
      
      console.log("---------------------------------------------------");
      console.log("✅  PURCHASE AUTHORIZED ON-CHAIN");
      console.log("---------------------------------------------------");
      console.log("Check your Circle Bot terminal!");
      
  } catch (error) {
      console.error("❌  TRANSACTION FAILED");
      console.error(error);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
