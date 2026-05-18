import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://acvivlyryszbymvcclwh.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjdml2bHlyeXN6YnltdmNjbHdoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4NTkxMjIsImV4cCI6MjA5MjQzNTEyMn0.0beJ7GsFSwBiJgNAA48RNN9Ex9fF8WxOgYOsRapvR8M';

export const supabase = createClient(supabaseUrl, supabaseKey);