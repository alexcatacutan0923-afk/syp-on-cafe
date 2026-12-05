-- BUILD 38: public customer delivery-pin submissions
-- Customers may submit an exact GPS pin without requiring name, mobile, or address.
-- Public access is limited to this single RPC; raw table access remains closed.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.delivery_pin_rate_limits (
  ip_hash text not null,
  created_at timestamptz not null default now()
);
revoke all on private.delivery_pin_rate_limits from public, anon, authenticated;

create or replace function public.submit_customer_delivery_pin(
  p_latitude double precision,
  p_longitude double precision,
  p_customer_name text default null,
  p_customer_mobile text default null,
  p_address_text text default null
)
returns table(id uuid, token text, customer_name text, customer_mobile text, address_text text, latitude double precision, longitude double precision, created_at timestamptz)
language plpgsql
security definer
set search_path = public, private, pg_temp
as $function$
declare
  v_ip text;
  v_hash text;
  v_id uuid;
  v_name text;
begin
  if p_latitude is null or p_longitude is null
     or p_latitude < -90 or p_latitude > 90
     or p_longitude < -180 or p_longitude > 180 then
    raise exception 'Please select your exact pin location on the map';
  end if;
  if length(trim(coalesce(p_customer_name, ''))) > 120
     or length(trim(coalesce(p_customer_mobile, ''))) > 30
     or length(trim(coalesce(p_address_text, ''))) > 500 then
    raise exception 'Some details are too long. Please shorten them and try again.';
  end if;

  v_ip := coalesce(nullif(split_part(current_setting('request.headers', true)::json->>'x-forwarded-for', ',', 1), ''), 'unknown');
  v_hash := md5(v_ip || current_date::text || 'syp-delivery-pin');
  delete from private.delivery_pin_rate_limits as r where r.created_at < now() - interval '2 days';
  if (select count(*) from private.delivery_pin_rate_limits as r where r.ip_hash = v_hash and r.created_at > now() - interval '1 hour') >= 8 then
    raise exception 'Too many submissions. Please try again later.';
  end if;
  insert into private.delivery_pin_rate_limits(ip_hash) values (v_hash);

  v_name := coalesce(nullif(left(trim(coalesce(p_customer_name, '')), 120), ''), 'Customer');
  insert into public.delivery_pin_links(customer_name, phone, customer_mobile, address_text, latitude, longitude, status, updated_at)
  values (
    v_name,
    coalesce(nullif(left(trim(coalesce(p_customer_mobile, '')), 30), ''), ''),
    nullif(left(trim(coalesce(p_customer_mobile, '')), 30), ''),
    nullif(left(trim(coalesce(p_address_text, '')), 500), ''),
    p_latitude, p_longitude, 'pin_saved', now()
  )
  returning delivery_pin_links.id into v_id;

  return query
    select d.id, d.token, d.customer_name, d.customer_mobile, d.address_text, d.latitude, d.longitude, d.created_at
    from public.delivery_pin_links as d where d.id = v_id;
end;
$function$;

revoke all on function public.submit_customer_delivery_pin(double precision,double precision,text,text,text) from public;
grant execute on function public.submit_customer_delivery_pin(double precision,double precision,text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';
