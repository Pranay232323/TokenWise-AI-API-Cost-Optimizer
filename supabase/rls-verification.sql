-- Manual SQL / RLS Verification Procedure for TokenWise
-- Run inside Supabase SQL Editor (or psql) after applying 202612160001_initial_schema.sql.
-- Wrap in BEGIN ... ROLLBACK so test rows are never left behind.

begin;

-- 1. Verify RLS is enabled on all 3 user-owned tables
select relname, relrowsecurity
from pg_class
where relname in ('workspaces', 'workspace_workloads', 'shared_reports');
-- Expected: relrowsecurity = true for all three rows.

-- 2. Simulate two distinct authenticated users via JWT claims
-- Replace UUIDs with two existing test user IDs from auth.users in your project.
-- Example verification flow:
--   set local role authenticated;
--   set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';
--   insert into public.workspaces (user_id, name, catalog_version, last_verified_date)
--     values ('00000000-0000-0000-0000-000000000001', 'User A Workspace', '2026-12-14.2', '2026-12-14');
--
-- 3. Switch to User B and verify isolation:
--   set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}';
--   select * from public.workspaces; -- Expected: 0 rows (cannot view User A's workspace)
--   update public.workspaces set name = 'Hijacked' where name = 'User A Workspace'; -- Expected: 0 rows affected
--   delete from public.workspaces where name = 'User A Workspace'; -- Expected: 0 rows affected
--
-- 4. Attempt inserting a workload under User A's workspace while signed in as User B:
--   Expected: RLS policy violation error.
--
-- 5. Verify anonymous direct table reads are blocked:
--   set local role anon;
--   select * from public.workspaces;      -- Expected: 0 rows / permission denied
--   select * from public.shared_reports;  -- Expected: 0 rows / permission denied
--
-- 6. Verify public RPC returns ONLY non-sensitive fields for valid non-revoked/non-expired hashes:
--   select * from public.get_shared_report_by_hash('<64-char-sha256-hex-hash>');

rollback;
