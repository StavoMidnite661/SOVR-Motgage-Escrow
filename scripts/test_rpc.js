const ethers = require('ethers');

async function testConnection() {
    const rpcUrl = "https://mainnet.base.org";
    const contractAddr = "0xb5B2b95ff5B311Fc8708ff3C9F0b369E64186a10";
    
    console.log(`Testing connection to ${rpcUrl}...`);
    
    try {
        const provider = new ethers.JsonRpcProvider(rpcUrl);
        const network = await provider.getNetwork();
        console.log(`Connected to network: ${network.name} (Chain ID: ${network.chainId})`);
        
        console.log(`Checking contract code at ${contractAddr}...`);
        const code = await provider.getCode(contractAddr);
        
        if (code === '0x') {
            console.error("ERROR: No contract code found at this address!");
        } else {
            console.log("SUCCESS: Contract code found.");
            console.log(`Code length: ${code.length} bytes`);
        }
        
    } catch (error) {
        console.error("CONNECTION FAILED:", error.message);
    }
}

testConnection();
