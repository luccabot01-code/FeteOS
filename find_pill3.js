var s=require('fs').readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx','utf8');  
var i=s.indexOf('const infants');  
console.log(i, s.slice(Math.max(0,i-600),i+200));  
