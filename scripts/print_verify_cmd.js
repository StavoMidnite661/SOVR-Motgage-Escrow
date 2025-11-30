const hre = require("hardhat");

async function main() {
  const TOKEN_ADDRESS = "0x65e75d0fc656a2e1bef17e9a2a8de58d82390422";
  const BRIDGE_ADDRESS = "0x5b596d5dc602bf409b4ff8c1195f8c4268760c74";
  const GRANTOR_ADDRESS = "0x4108B8F3BE54d5B6Ed2bdd048D2a96AB6A84ECdc";
  const CLAIMANT_ADDRESS = "0xdD0F509a67282515e60Fb0aBBabd85264BA6AFcb";
  const PROVE_BY = 1766959246;
  const ESCROW_ID = hre.ethers.id("D-101-CV-2023-01740");
  const REQUIRED_VERIFICATIONS = 1;
  const CLAIMANT_FIAT = "ISO20022: Planet Home Lending";
  const GRANTOR_FIAT = "ISO20022: Valley Strong FCU";
  const CONTRACT_ADDRESS = "0xb5B2b95ff5B311Fc8708ff3C9F0b369E64186a10";

  console.log(`npx hardhat verify --network base ${CONTRACT_ADDRESS} "${TOKEN_ADDRESS}" "${CLAIMANT_ADDRESS}" "${GRANTOR_ADDRESS}" ${PROVE_BY} "${ESCROW_ID}" ${REQUIRED_VERIFICATIONS} "${BRIDGE_ADDRESS}" "${CLAIMANT_FIAT}" "${GRANTOR_FIAT}"`);
}

main().catch(console.error);
