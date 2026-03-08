const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');
lines.forEach((l, i) => {
  if ((l.includes(' X,') || l.includes(' X\n') || l.includes('{X,') || l.includes('{X}')) && i < 100) {
    console.log(i+1, l);
  }
});
