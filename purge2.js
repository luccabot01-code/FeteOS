const fs = require('fs')
const path = require('path')
const base = 'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp'
;['done','echo'].forEach(d => {
  const full = path.join(base, d)
  try {
    fs.rmSync(full, { recursive: true, force: true })
    console.log('deleted: ' + d)
  } catch(e) {
    console.log('err: ' + e.message)
  }
})
// remove purge.js itself
fs.unlinkSync(path.join(base, 'purge.js'))
console.log('cleanup complete')
