-- Fix Supabase Security Advisor "Function Search Path Mutable" warnings.
-- Trigger functions should not depend on the caller's search_path.

alter function preserve_updated_at()
  set search_path = public;

alter function enforce_revision_no()
  set search_path = public;
