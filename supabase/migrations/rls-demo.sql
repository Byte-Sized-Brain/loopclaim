-- Update RLS policies to be permissive for demo purposes
-- Since we use simple username auth (not Supabase Auth), we need permissive policies

-- Make territories readable and insertable by all for demo
ALTER TABLE territories DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE runs DISABLE ROW LEVEL SECURITY;
ALTER TABLE sponsor_zones ENABLE ROW LEVEL SECURITY;

-- Keep sponsor zones read-only for anonymous (they're seeded data)
CREATE POLICY "Sponsor zones readable by all" ON sponsor_zones FOR SELECT USING (true);