const fs = require("fs")
const files = ["verify.js","seating_audit.js"]
files.forEach(f => { try { fs.rmSync("C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/"+f); console.log("removed",f) } catch(e) { console.log("skip",f) } })
