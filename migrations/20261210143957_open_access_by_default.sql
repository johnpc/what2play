-- Open access (John, Dec-10): no link key needed. The gate stays as a switch: when a row
-- private.settings('access_key') exists, every function requires it; when it doesn't, any key
-- (including '') is accepted. `npm run set-key` turns the gate on; this migration turns it off.
create or replace function private.check_key(p_key text) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_expected text;
begin
  select value into v_expected from private.settings where name = 'access_key';
  if v_expected is null then return; end if;                 -- open mode
  if p_key is null or p_key <> v_expected then
    raise exception 'bad access key' using errcode = '28000';
  end if;
end $$;

delete from private.settings where name = 'access_key';
