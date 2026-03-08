const fs = require('fs');
const c = fs.readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx', 'utf8');
const lines = c.split('\n');

// Find TabGuests
lines.forEach((l, i) => {
  if (l.includes('TabGuests') || l.includes('GuestParty') || l.includes('displayedParties') || l.includes('handleDeleteConfirm') || l.includes('handleRsvpToggle')) {
    console.log(i+1, l);
  }
});
