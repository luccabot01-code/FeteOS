const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');
// find 'type GuestRow' or 'interface GuestRow'
const idx = lines.findIndex(l => l.includes('type GuestRow') || l.includes('interface GuestRow'));
console.log('GuestRow type at line:', idx + 1);
lines.slice(Math.max(0, idx - 1), idx + 30).forEach((l, i) => {
  console.log(idx - 1 + i + 1, l);
});
