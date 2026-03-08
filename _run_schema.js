const { Client } = require('pg');

const sql = `
CREATE TABLE IF NOT EXISTS organizers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name    TEXT NOT NULL,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    subscription_plan TEXT NOT NULL DEFAULT 'free' CHECK (subscription_plan IN ('free', 'starter', 'pro', 'enterprise')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizer_id    UUID NOT NULL REFERENCES organizers(id) ON DELETE CASCADE,
    title           TEXT NOT NULL,
    event_date      DATE,
    venue           TEXT,
    description     TEXT,
    max_guests      INTEGER,
    status          TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'completed', 'cancelled')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_organizer_id ON events(organizer_id);

CREATE TABLE IF NOT EXISTS rsvps (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    guest_name      TEXT NOT NULL,
    guest_email     TEXT,
    guest_phone     TEXT,
    status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined', 'maybe')),
    plus_one        BOOLEAN NOT NULL DEFAULT FALSE,
    dietary_notes   TEXT,
    message         TEXT,
    responded_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rsvps_event_id ON rsvps(event_id);

CREATE TABLE IF NOT EXISTS seating_tables (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    table_name      TEXT NOT NULL,
    capacity        INTEGER NOT NULL DEFAULT 8,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seating_tables_event_id ON seating_tables(event_id);

CREATE TABLE IF NOT EXISTS seating_assignments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seating_table_id UUID NOT NULL REFERENCES seating_tables(id) ON DELETE CASCADE,
    rsvp_id         UUID NOT NULL REFERENCES rsvps(id) ON DELETE CASCADE,
    seat_number     INTEGER,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(rsvp_id)
);

CREATE TABLE IF NOT EXISTS budget_expenses (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    category        TEXT NOT NULL,
    description     TEXT NOT NULL,
    estimated_cost  NUMERIC(12, 2) NOT NULL DEFAULT 0,
    actual_cost     NUMERIC(12, 2),
    paid            BOOLEAN NOT NULL DEFAULT FALSE,
    vendor_name     TEXT,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_budget_expenses_event_id ON budget_expenses(event_id);

CREATE TABLE IF NOT EXISTS checklist_tasks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    title           TEXT NOT NULL,
    description     TEXT,
    due_date        DATE,
    completed       BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at    TIMESTAMPTZ,
    priority        TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    category        TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_checklist_tasks_event_id ON checklist_tasks(event_id);
`;

async function run() {
  const client = new Client({
    connectionString: 'postgresql://postgres:Mihail.1997.@db.wktvdbyadsrxwgumaley.supabase.co:5432/postgres',
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });

  try {
    console.log('Connecting to database...');
    await client.connect();
    console.log('Connected. Executing schema...');
    await client.query(sql);
    console.log('Schema executed successfully.');

    // Verify
    const result = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN ('organizers','events','rsvps','seating_tables','seating_assignments','budget_expenses','checklist_tasks')
      ORDER BY table_name;
    `);
    console.log('Tables created:');
    result.rows.forEach(r => console.log(' -', r.table_name));
  } catch (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
