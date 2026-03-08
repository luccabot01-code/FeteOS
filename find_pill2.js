var s=require('fs').readFileSync('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx','utf8');  
var i=s.indexOf('0-3');  
console.log(i, s.slice(Math.max(0,i-400),i+600));  
