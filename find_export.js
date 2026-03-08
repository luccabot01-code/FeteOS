const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');
const idx = lines.findIndex(l => l.includes('handleExportGuests'));
console.log('First occurrence at line:', idx + 1);
lines.slice(Math.max(0, idx - 2), idx + 80).forEach((l, i) => {
  console.log(idx - 2 + i + 1, l);
});
