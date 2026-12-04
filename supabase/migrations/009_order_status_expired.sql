-- 009: adds the 'expired' order status, used by the unpaid-order cleanup in 010.
-- This is its own file on purpose: Postgres cannot use a new enum value in the same transaction that adds it.
-- Safe to re-run.
alter type public.order_status add value if not exists 'expired';
