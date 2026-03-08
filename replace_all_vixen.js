const fs = require('fs');

const files = [
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/hooks/use-vixen-data.ts',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/vixen-query-provider.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/device-showreel.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/parallax-bento-showcase.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/login/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/register/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/verify-email/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/HomePageClient.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/layout.tsx',
];

const replacements = [
  // Hook/component names (code identifiers)
  [/useVixenData/g, 'useFeteData'],
  [/VixenQueryProvider/g, 'FeteQueryProvider'],
  [/vixenKeys/g, 'feteKeys'],
  [/vixenData/g, 'feteData'],
  // Import paths
  [/from\s+["']@\/hooks\/use-vixen-data["']/g, 'from "@/hooks/use-fete-data"'],
  [/from\s+["']@\/components\/vixen-query-provider["']/g, 'from "@/components/fete-query-provider"'],
  // Type names
  [/VixenGuest/g, 'FeteGuest'],
  [/VixenTable/g, 'FeteTable'],
  [/VixenEvent/g, 'FeteEvent'],
  [/VixenData/g, 'FeteData'],
  // Display strings
  [/VixenOS/g, 'FeteOS'],
  [/Vixen OS/g, 'Fete OS'],
  // Supabase channel names in code
  [/`vixen-guests-/g, '`fete-guests-'],
  [/`vixen-tables-/g, '`fete-tables-'],
  [/\["vixenData"/g, '["feteData"'],
  // jsdoc/comments
  [/useVixenData\s*—/g, 'useFeteData —'],
  [/VixenOS dashboard/g, 'FeteOS dashboard'],
];

for (const filePath of files) {
  if (!fs.existsSync(filePath)) {
    console.log('SKIP (not found):', filePath);
    continue;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = 0;
  for (const [pattern, replacement] of replacements) {
    const before = content;
    content = content.replace(pattern, replacement);
    if (content !== before) changed++;
  }
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`DONE (${changed} replacements):`, filePath.split('/').pop());
}

console.log('\nAll done.');
