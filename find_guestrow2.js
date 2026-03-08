const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');
for (let i = 1900; i < 1960; i++) console.log(i+1, lines[i]);
