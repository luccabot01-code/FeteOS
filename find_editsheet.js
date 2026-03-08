
const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');

// Find GuestRow type
const grIdx = lines.findIndex(l => l.includes('type GuestRow'));
console.log('GuestRow at line:', grIdx + 1);
for (let i = grIdx; i < grIdx + 30; i++) console.log(i+1, lines[i]);

console.log('\n---\n');

// Find GuestEditSheet
const esIdx = lines.findIndex(l => l.includes('GuestEditSheet'));
console.log('GuestEditSheet first at line:', esIdx + 1);
for (let i = esIdx; i < esIdx + 5; i++) console.log(i+1, lines[i]);

// Find all GuestEditSheet occurrences
lines.forEach((l, i) => { if (l.includes('function GuestEditSheet') || l.includes('GuestEditSheet')) console.log(i+1, l.substring(0, 100)); });
