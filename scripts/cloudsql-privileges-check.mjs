import { Pool } from "pg";

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT ?? 5432),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  connectionTimeoutMillis: 10_000,
});

try {
  const schema = await pool.query(
    "select schema_name, schema_owner from information_schema.schemata where schema_name = 'public'",
  );
  const owners = await pool.query(
    "select tablename, tableowner from pg_tables where schemaname = 'public' and tablename in ('jobs', 'users', 'bookmarks') order by tablename",
  );
  const privileges = await pool.query(
    "select has_schema_privilege(current_user, 'public', 'CREATE') as can_create_public, has_table_privilege(current_user, 'jobs', 'REFERENCES') as can_reference_jobs, has_table_privilege(current_user, 'users', 'REFERENCES') as can_reference_users",
  );
  console.log(
    JSON.stringify(
      {
        currentUser: process.env.PGUSER,
        schema: schema.rows,
        owners: owners.rows,
        privileges: privileges.rows[0],
      },
      null,
      2,
    ),
  );
} finally {
  await pool.end();
}
