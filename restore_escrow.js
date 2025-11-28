const fs = require('fs');
const path = "d:\\SOVR_Development_Holdings_LLC\\The Soverign Stack\\SOVR Mortgage Escrow\\Escrow_Index.html";

try {
    const content = fs.readFileSync(path, 'utf8');

    // Find the anchors
    // Anchor 1: end of openConsoleFor (which is currently truncated)
    // We look for the line before the cut
    const anchor1 = "addConsoleMessage(`Contract selected: ${ shortAddress } `, 'info');";
    // Note: The file view showed a space after shortAddress. I'll try to match it exactly or use a substring.
    
    // Let's use a more robust search.
    const idx1 = content.indexOf("addConsoleMessage(`Contract selected: ${ shortAddress }");
    
    // Anchor 2: constructor() {
    const idx2 = content.indexOf("constructor() {", idx1);

    if (idx1 !== -1 && idx2 !== -1) {
        console.log("Found anchors at", idx1, idx2);
        
        // Find the end of the line for anchor1
        const lineEnd1 = content.indexOf('\n', idx1);
        
        const part1 = content.substring(0, lineEnd1 + 1); // Include newline
        const part2 = content.substring(idx2);
        
        const missingBlock = `    }

    // ============ ADD REGISTER BUTTON TO CONTRACTS PAGE ============
    const contractsSection = document.getElementById('contracts');
    const contractsHeader = contractsSection.querySelector('.mb-6');
    contractsHeader.innerHTML = \`
        <div class="flex items-center justify-between">
                        <div>
                            <h1 class="text-2xl font-bold mb-2">My Contracts</h1>
                            <p class="text-gray-400">View and manage all your escrow contracts</p>
                        </div>
                        <button onclick="openRegisterModal()"
                            class="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold transition-all flex items-center gap-2">
                            <i class="fas fa-plus"></i>
                            Register Contract
                        </button>
                    </div>
            \`;

    // ============ TRANSACTIONS UI ============
    function updateTransactionsUI() {
        const tbody = document.querySelector('#transactions tbody');
        if (!tbody) return;

        tbody.innerHTML = transactions.map(tx => \`
            <tr class="border-b border-gray-800 hover:bg-gray-900/30 cursor-pointer"
                        onclick="viewTransaction('\${tx.hash}')">
                        <td class="py-4 px-4">
                            <div class="mono text-sm text-blue-400">\${tx.hash}</div>
                        </td>
                        <td class="py-4 px-4">
                            <span
                                class="px-2 py-1 \${tx.type === 'Release' ? 'bg-emerald-600/20 text-emerald-400' : 'bg-blue-600/20 text-blue-400'} rounded text-xs">\${tx.type}</span>
                        </td>
                        <td class="py-4 px-4 mono text-sm hidden md:table-cell">\${tx.contract}</td>
                        <td class="py-4 px-4">\${tx.value}</td>
                        <td class="py-4 px-4">
                            <span
                                class="flex items-center gap-2 \${tx.status === 'Confirmed' ? 'text-emerald-400' : 'text-amber-400'}">
                                <i class="fas \${tx.status === 'Confirmed' ? 'fa-check-circle' : 'fa-clock'}"></i>
                                <span class="hidden md:inline">\${tx.status}</span>
                            </span>
                        </td>
                        <td class="py-4 px-4 text-gray-400 hidden md:table-cell">\${tx.time}</td>
                    </tr>
            \`).join('');
    }

    // ============ VOICE INTERFACE ============
    class VoiceManager {
        `;
        
        const newContent = part1 + missingBlock + part2;
        fs.writeFileSync(path, newContent, 'utf8');
        console.log("File restored successfully (Round 2)");
    } else {
        console.log("Anchors not found");
        console.log("idx1:", idx1);
        console.log("idx2:", idx2);
    }
} catch (e) {
    console.error(e);
}
