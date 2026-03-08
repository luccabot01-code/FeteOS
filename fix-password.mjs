import https from 'https';

const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1sa3Z4dGhubGp4bGJqanVic2FtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2Nzk2OTQ0NSwiZXhwIjoyMDgzNTQ1NDQ1fQ.kOVRaeYyOsaH9965biLEGqpZJWyYCsryfGUa2fTC0_w';
const USER_ID = '893450c2-90df-4c90-9f62-56b8fe311f15';
const NEW_PASSWORD = 'Mihail.1997';

const data = JSON.stringify({ password: NEW_PASSWORD });

const options = {
  hostname: 'mlkvxthnljxlbjjubsam.supabase.co',
  port: 443,
  path: `/auth/v1/admin/users/${USER_ID}`,
  method: 'PUT',
  headers: {
    'apikey': SERVICE_ROLE_KEY,
    'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};

const req = https.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response:', body);
  });
});

req.on('error', (e) => console.error('Error:', e));
req.write(data);
req.end();
