import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://wktvdbyadsrxwgumaley.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndrdHZkYnlhZHNyeHdndW1hbGV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEyMzQyMDQsImV4cCI6MjA4NjgxMDIwNH0.uMcaKEjCoun8BWdMOO3LG4wxq0f0tYP9p_VZVpIIg6k'
);

const { data, error } = await supabase.auth.signUp({
  email: 'test_' + Date.now() + '@test.com',
  password: 'Test1234!'
});

console.log('error:', error);
console.log('user:', data?.user?.id);
console.log('session:', !!data?.session);
