const fs = require('fs');

const filesToCheck = [
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/hooks/use-vixen-data.ts',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/hooks/use-fete-data.ts',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/vixen-query-provider.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/fete-query-provider.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/device-showreel.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/components/parallax-bento-showcase.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/login/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/register/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/verify-email/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/HomePageClient.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/page.tsx',
  'C:/Users/MSI/Desktop/WorkSpace/wedding-rsvp/app/dashboard/[slug]/layout.tsx',
];

const pattern = /vixen|VixenOS|Vixen OS|useVixenData|vixenKeys|VixenGuest|VixenTable|VixenEvent|VixenData|VixenQueryProvider/gi;

for (const filePath of filesToCheck) {
  if (!fs.existsSync(filePath)) { console.log('NOT FOUND:', filePath.split('/').pop()); continue; }
  const content = fs.readFileSync(filePath, 'utf8');
  const matches = content.match(pattern);
  if (matches) {
    console.log('\nSTILL HAS VIXEN in', filePath.split('/').pop() + ':');
    const lines = content.split('\n');
    lines.forEach((line, i) => {
      if (pattern.test(line)) console.log('  Line', i+1, ':', line.trim());
      pattern.lastIndex = 0;
    });
  } else {
    console.log('CLEAN:', filePath.split('/').pop());
  }
}
