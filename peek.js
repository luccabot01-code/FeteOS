var s=require('fs').readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/guests/add-guest-modal.tsx','utf8');  
var i=s.indexOf('Mutual');  
console.log(JSON.stringify(s.substring(i,i+300)));  
