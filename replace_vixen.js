const fs = require('fs');
const p = 'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx';
let c = fs.readFileSync(p, 'utf8');
// Replace local variable name vixenData -> feteData
c = c.replace(/vixenData/g, 'feteData');
// Replace VixenOS in email subject
c = c.replace(/VixenOS/g, 'FeteOS');
fs.writeFileSync(p, c, 'utf8');
const rem = (c.match(/[Vv]ixen/g) || []).length;
console.log('Remaining:', rem);
