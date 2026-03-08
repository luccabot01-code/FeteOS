const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');

// Find the DropdownMenu import block
lines.forEach((l, i) => {
  if (l.includes('DropdownMenu') && i < 110) console.log(i+1, l.substring(0, 100));
});
