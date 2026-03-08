const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');

lines.forEach((l, i) => {
  if (l.includes('event?.') || l.includes('event.name') || l.includes('event_name') || l.includes('.title') || l.includes('event.title')) {
    console.log(i+1, l.trim());
  }
});
