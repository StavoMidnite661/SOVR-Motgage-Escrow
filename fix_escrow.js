const fs = require('fs');
const path = "d:\\SOVR_Development_Holdings_LLC\\The Soverign Stack\\SOVR Mortgage Escrow\\Escrow_Index.html";

try {
    let content = fs.readFileSync(path, 'utf8');
    
    // Look for the broken HTML string
    // < p > No pending tenders</p >
    // We use a regex to be flexible with whitespace
    const regex = /< p > No pending tenders<\/p >/;
    
    if (regex.test(content)) {
        console.log("Found broken HTML string!");
        const newContent = content.replace(regex, '<p>No pending tenders</p>');
        // Also check for the surrounding single quotes and broken div
        // The original was:
        // ` : '<div ...
        // < p > ...
        // </div > ';
        
        // We want to replace the whole block to be sure
        // Target:
        // ' : '<div class="text-center py-12 text-gray-500"><i class="fas fa-inbox text-4xl mb-4"></i>
        // < p > No pending tenders</p >
        //             </div > ';
        
        // We will use a larger regex
        const blockRegex = /` : '<div[\s\S]*?<\/div > ';/;
        
        const blockMatch = content.match(blockRegex);
        if (blockMatch) {
             console.log("Found full broken block!");
             const replacement = "` : `<div class=\"text-center py-12 text-gray-500\"><i class=\"fas fa-inbox text-4xl mb-4\"></i>\n" +
                                 "                        <p>No pending tenders</p>\n" +
                                 "                    </div>`;";
             const fixed = content.replace(blockRegex, replacement);
             fs.writeFileSync(path, fixed, 'utf8');
             console.log("File patched successfully");
        } else {
             console.log("Found broken tag but not full block. Patching tag only.");
             const fixed = content.replace(regex, '<p>No pending tenders</p>');
             // Also fix </div >
             const fixed2 = fixed.replace(/<\/div >/g, '</div>');
             fs.writeFileSync(path, fixed2, 'utf8');
             console.log("File patched (tags only)");
        }
        
    } else {
        console.log("Broken HTML string not found");
        // Check if it's already fixed
        if (content.includes('<p>No pending tenders</p>')) {
            console.log("It seems to be already fixed?");
        }
    }
} catch (e) {
    console.error(e);
}
