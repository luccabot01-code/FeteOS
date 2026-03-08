const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');
lines.forEach((l, i) => {
  if (l.includes('GuestParty') || l.includes('GuestRow') || (l.includes('label') && i > 1290 && i < 1330)) {
    console.log((i+1), l);
  }
});
