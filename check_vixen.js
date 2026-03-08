const fs = require('fs');
const p = 'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx';
let c = fs.readFileSync(p, 'utf8');
const matches = c.match(/Vixen|vixen/g) || [];
console.log('Remaining vixen refs:', matches.length);
if (matches.length > 0) {
  // Show context
  const lines = c.split('\n');
  lines.forEach((line, i) => {
    if (/Vixen|vixen/.test(line)) console.log(i+1, line.trim());
  });
}
