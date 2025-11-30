const hre = require("hardhat");

async function main() {
  const CONTRACT_ADDRESS = "0xb5B2b95ff5B311Fc8708ff3C9F0b369E64186a10";
  const SovereignEscrowLoan = await hre.ethers.getContractFactory("SovereignEscrowLoan");
  const contract = SovereignEscrowLoan.attach(CONTRACT_ADDRESS);

  console.log("Connecting to contract at:", CONTRACT_ADDRESS);
  
  try {
    const proveBy = await contract.proveBy();
    console.log("Prove By Timestamp:", proveBy.toString());
    console.log("Date:", new Date(Number(proveBy) * 1000).toLocaleString());
    
    const status = await contract.status();
    console.log("Status:", status.toString());
  } catch (error) {
    console.error("Error fetching data:", error);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
