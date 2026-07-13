import { Pool } from "pg";

const requiredEnv = ["PGHOST", "PGDATABASE", "PGUSER", "PGPASSWORD"];
const missing = requiredEnv.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing required env: ${missing.join(", ")}`);
  process.exit(1);
}

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT ?? 5432),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: process.env.PGSSLMODE === "require" ? { rejectUnauthorized: false } : undefined,
  connectionTimeoutMillis: 10_000,
});

const tables = [
  "activity_kinds",
  "activities",
  "content_categories",
  "contents",
  "job_bookmarks",
  "activity_bookmarks",
  "content_bookmarks",
  "inquiries",
];

try {
  const env = await pool.query(
    "select current_database() as database, current_user as user, (select value from app_environment where key = 'database_environment' limit 1) as database_environment",
  );
  const present = await pool.query(
    "select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1::text[]) order by table_name",
    [tables],
  );
  const legacyBookmarks = await pool.query(
    "select count(*)::int as count from bookmarks where content_type = 'job'",
  );
  const jobBookmarksExists = present.rows.some((row) => row.table_name === "job_bookmarks");
  const jobBookmarks = jobBookmarksExists
    ? await pool.query("select count(*)::int as count from job_bookmarks")
    : { rows: [{ count: null }] };
  const grants = await pool.query(
    "select grantee, table_name, privilege_type from information_schema.role_table_grants where grantee in ('hugmeid_app', 'hugmeid_staging_app') and table_name = any($1::text[]) order by grantee, table_name, privilege_type",
    [tables],
  );

  console.log(
    JSON.stringify(
      {
        env: env.rows[0],
        presentTables: present.rows.map((row) => row.table_name),
        legacyJobBookmarks: legacyBookmarks.rows[0].count,
        jobBookmarks: jobBookmarks.rows[0].count,
        grantCount: grants.rowCount,
      },
      null,
      2,
    ),
  );
} finally {
  await pool.end();
}
