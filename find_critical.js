const fs = require('fs');
const path = require('path');

function walk(dir) {
  let res = [];
  const ls = fs.readdirSync(dir);
  for (const f of ls) {
    const p = path.join(dir, f);
    const s = fs.statSync(p);
    if (s.isDirectory() && f !== 'node_modules' && f !== '.next' && f !== '.git') {
      res = res.concat(walk(p));
    } else if (f.endsWith('.tsx') || f.endsWith('.ts')) {
      res.push(p);
    }
  }
  return res;
}

const files = walk('C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp');
for (const f of files) {
  const c = fs.readFileSync(f, 'utf8');
  if (c.includes('Critical') || c.includes('Action Item') || c.includes('Meal Selection') || c.includes('Hotel Block') || c.includes('Shuttle')) {
    console.log(f);
  }
}
