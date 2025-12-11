// uniswap_swap.js — The Sovereign Swapper
// Logic: Burn (Swap) Token -> Get USDC -> Fund Card
require('dotenv').config();
const { ethers } = require("hardhat");

// CONFIGURATION
const RPC_URL = process.env.RPC_URL || "https://mainnet.base.org";
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const TOKEN_IN = process.env.TOKEN_ADDRESS; // ACHCR
const TOKEN_OUT = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; // USDC on Base
const ROUTER_ADDRESS = "0x2626664c2603336E57B271c5C0b26F421741e481"; // Uniswap V3 Router
const FEE_TIER = 3000; // 0.3%

if (!PRIVATE_KEY || !TOKEN_IN) {
    console.error("❌ Error: PRIVATE_KEY or TOKEN_ADDRESS not set in .env");
    process.exit(1);
}

async function main() {
    console.log("---------------------------------------------------");
    console.log("   SOVEREIGN SWAPPER (THE REACTOR)   ");
    console.log("---------------------------------------------------");

    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    console.log(`[USER]    ${wallet.address}`);

    // 1. Check Balances
    const tokenInAbi = ["function balanceOf(address) view returns (uint256)", "function approve(address, uint256) returns (bool)", "function decimals() view returns (uint8)"];
    const tokenIn = new ethers.Contract(TOKEN_IN, tokenInAbi, wallet);
    const tokenOut = new ethers.Contract(TOKEN_OUT, tokenInAbi, wallet);

    const balanceIn = await tokenIn.balanceOf(wallet.address);
    const decimalsIn = await tokenIn.decimals();
    
    console.log(`[BALANCE] ${ethers.formatUnits(balanceIn, decimalsIn)} Tokens`);

    if (balanceIn === 0n) {
        console.error("❌ No tokens to swap!");
        return;
    }

    // 2. Define Swap Params
    const amountIn = ethers.parseUnits("1.0", decimalsIn); // Swap 1.0 Token
    console.log(`[ACTION]  Attempting to swap 1.0 Token for USDC...`);

    // 3. Approve Router
    console.log(`[APPROVE] Approving Uniswap Router...`);
    const txApprove = await tokenIn.approve(ROUTER_ADDRESS, amountIn);
    await txApprove.wait();
    console.log(`[APPROVE] Done.`);

    // 4. Execute Swap
    const routerAbi = [
        "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96)) external payable returns (uint256 amountOut)"
    ];
    const router = new ethers.Contract(ROUTER_ADDRESS, routerAbi, wallet);

    const params = {
        tokenIn: TOKEN_IN,
        tokenOut: TOKEN_OUT,
        fee: FEE_TIER,
        recipient: wallet.address, // Send USDC back to me (or to Card Address)
        deadline: Math.floor(Date.now() / 1000) + 60 * 10,
        amountIn: amountIn,
        amountOutMinimum: 0, // Accept any amount (Slippage: Infinity)
        sqrtPriceLimitX96: 0
    };

    try {
        console.log(`[SWAP]    Sending transaction to Uniswap...`);
        const tx = await router.exactInputSingle(params);
        console.log(`[HASH]    ${tx.hash}`);
        
        const receipt = await tx.wait();
        console.log(`[STATUS]  Confirmed!`);
        
        // Check new USDC balance
        const balanceOut = await tokenOut.balanceOf(wallet.address);
        console.log("---------------------------------------------------");
        console.log(`✅  SWAP COMPLETE`);
        console.log(`   New USDC Balance: $${ethers.formatUnits(balanceOut, 6)}`);
        console.log("---------------------------------------------------");

    } catch (error) {
        console.error("---------------------------------------------------");
        console.error("❌  SWAP FAILED (THE REALITY CHECK)");
        console.error("---------------------------------------------------");
        console.error("Reason: " + error.reason);
        console.error("\n[DIAGNOSIS]");
        console.error("The 'Logic' worked, but the 'Market' rejected it.");
        console.error("Most likely cause: NO LIQUIDITY POOL.");
        console.error("You cannot swap 'Air' for 'Gold' without a Market Maker.");
        console.error("\n[SOLUTION]");
        console.error("1. Create a Uniswap Pool for ACHCR/USDC.");
        console.error("2. Add Liquidity (Seed it with $1 USDC).");
        console.error("3. Then this script will work.");
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
