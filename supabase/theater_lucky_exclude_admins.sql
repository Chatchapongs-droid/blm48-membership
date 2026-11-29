-- Theater Lucky Draw: admin accounts 00-480 and 48-480 never win (2026-11-29, migration theater_lucky_exclude_admins)
-- A seat whose holder (friend for gifted seats, else the booker) is one of these accounts is skipped by
-- admin_draw_theater_lucky. admin_get_theater_event returns 'luckyExcludedSeats' so the draw screen
-- leaves those seats out of the animation too.

create or replace function public.theater_lucky_excluded(p_wallet_code text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.user_wallets w
                  where w.wallet_code = p_wallet_code and w.username in ('00-480', '48-480'))
$$;

create or replace function public.theater_lucky_excluded_seats(p_event_id bigint) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(public.theater_seat_label(z.seat_prefix, t.seat_no)), '[]'::jsonb)
    from public.theater_tickets t
    join public.theater_bookings b on b.id = t.booking_id
    join public.theater_zones z on z.id = t.zone_id
   where b.event_id = p_event_id and b.status = 'paid' and t.seat_no is not null
     and public.theater_lucky_excluded(public.theater_lucky_to(t, b.wallet_code))
$$;

do $patch$
declare v_def text; v_new text;
begin
  v_def := pg_get_functiondef('public.admin_draw_theater_lucky(text,bigint)'::regprocedure);
  v_new := replace(v_def,
    $a$where b.event_id = e.id and b.status = 'paid' and t.seat_no is not null
     order by random()$a$,
    $a$where b.event_id = e.id and b.status = 'paid' and t.seat_no is not null
       and not public.theater_lucky_excluded(public.theater_lucky_to(t, b.wallet_code))
     order by random()$a$);
  if v_new = v_def then raise exception 'admin_draw_theater_lucky patch anchor not found'; end if;
  execute v_new;

  v_def := pg_get_functiondef('public.admin_get_theater_event(text,bigint)'::regprocedure);
  v_new := replace(v_def,
    $a$'luckyWinners', public.theater_lucky_winners(e.id),$a$,
    $a$'luckyWinners', public.theater_lucky_winners(e.id), 'luckyExcludedSeats', public.theater_lucky_excluded_seats(e.id),$a$);
  if v_new = v_def then raise exception 'admin_get_theater_event patch anchor not found'; end if;
  execute v_new;
end
$patch$;

revoke all on function public.theater_lucky_excluded(text) from public, anon, authenticated;
revoke all on function public.theater_lucky_excluded_seats(bigint) from public, anon, authenticated;
