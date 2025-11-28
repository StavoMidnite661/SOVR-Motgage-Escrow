import os

path = r"d:\SOVR_Development_Holdings_LLC\The Soverign Stack\SOVR Mortgage Escrow\Escrow_Index.html"

with open(path, 'rb') as f:
    content = f.read().decode('utf-8')

# Target: View Details followed by contracts.length
# We use a regex to be safe about whitespace/newlines
import re

pattern_str = r'(View Details)\s+(contracts\.length;)'
pattern = re.compile(pattern_str)

match = pattern.search(content)

if match:
    print(f"Found match at index {match.start()}")
    
    replacement = """View Details
                                </button>
                            </div>
                        </div>
                        `).join('')}
                    </div>
                    ` : `<div class="text-center py-12 text-gray-500"><i class="fas fa-inbox text-4xl mb-4"></i>
                        <p>No pending tenders</p>
                    </div>`;
    }

    function updateDashboardStats() {
        // Update active contracts count
        document.querySelector('[onclick="navigateTo(\\'contracts\\')"] .text-2xl').textContent =
            contracts.length;"""
            
    # We need to replace the whole match
    # The match includes "View Details" and "contracts.length;"
    # Our replacement includes them too (at start and end)
    # Wait, my replacement above ends with contracts.length;
    
    # Let's adjust replacement to match the groups
    
    fixed_content = content[:match.start()] + replacement + content[match.end():]
    
    with open(path, 'wb') as f:
        f.write(fixed_content.encode('utf-8'))
    print("File patched successfully")

else:
    print("Pattern not found")
    # Debug: print context around "View Details"
    idx = content.find("View Details")
    if idx != -1:
        print("Context around 'View Details':")
        print(repr(content[idx:idx+100]))
