-- 2026-11-29 Collection Book: FanMeet sets + set-collecting rewards (migration collection_book_fanmeet_rewards)
-- 1) Every published Theater/FanMeet event that has item rewards becomes its own set (key 'theater_<id>'):
--    zone rewards (Official Souvenir) + after-show souvenirs + 1 Ticket Stub slot + Lucky Draw prize (SSR, last).
--    Shown from the moment the first sales round opens. Events without item rewards (only ticket stubs) are skipped.
-- 2) "Complete" = every regular slot. SSR / Lucky Draw slots are a bonus and are not required (all sets).
--    Each set reports required / ownedRequired / ssrTotal / ssrOwned.
-- 3) collection_set_rewards: admin sets rewards per set at milestones (% of required slots).
--    Fans claim in collection_set.html via claim_collection_set_reward. Rewards are Tokens only
--    (rewards = [{kind:'token', amount}]), logged in wallet_logs as 'Collection Reward'.

create table if not exists public.collection_set_rewards (
  id bigserial primary key,
  set_key text not null,
  milestone_pct int not null check (milestone_pct between 1 and 100),
  rewards jsonb not null default '[]'::jsonb,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (set_key, milestone_pct)
);
create table if not exists public.collection_set_reward_claims (
  reward_id bigint not null references public.collection_set_rewards(id) on delete cascade,
  wallet_code text not null,
  granted jsonb not null default '[]'::jsonb,
  claimed_at timestamptz not null default now(),
  primary key (reward_id, wallet_code)
);
alter table public.collection_set_rewards enable row level security;
alter table public.collection_set_reward_claims enable row level security;
grant all on public.collection_set_rewards, public.collection_set_reward_claims to service_role;
grant select on public.collection_set_rewards to anon, authenticated;
grant usage, select on sequence public.collection_set_rewards_id_seq to service_role;
drop policy if exists collection_set_rewards_read on public.collection_set_rewards;
create policy collection_set_rewards_read on public.collection_set_rewards for select using (true);

CREATE OR REPLACE FUNCTION public.get_collection_album(p_username text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with wc as (select public.wallet_code_of(p_username) as code),
  owned as (
    select v.collection_id, v.item_name, count(*) as qty, min(v.created_at) as first_at
    from public.inventory v, wc
    where v.wallet_code = wc.code
    group by 1, 2
  ),
  cards as (
    select
      public.reward_collection_name(i.collection_id, i.name) as set_name,
      c.collection_id, c.category, c.group_name, c.cover_image, c.back_image, c.status, c.sale_start_at,
      i.id, i.name, i.image_url, i.tag,
      (coalesce(i.tag, '') ilike 'ssr' or i.collection_id = 'SSR_card') as is_ssr,
      coalesce(o.qty, 0) as qty,
      o.first_at,
      (select ba.image_url from public.inventory_back_art ba
        where ba.collection_id = i.collection_id and ba.item_name = i.name) as back_img
    from public.items i
    join public.collections c on c.collection_id = i.collection_id
    left join owned o on o.collection_id = i.collection_id and o.item_name = i.name
    where coalesce(c.draw_mode, 'normal') <> 'lucky'
      and c.category not in ('BLM48 Cafe', 'BLM48 Photobook')
      and (c.sale_start_at is null or c.sale_start_at <= now())
      and (not coalesce(c.is_preorder, false) or c.preorder_shipped_at is not null)
      and (coalesce(c.status, '') ilike any (array['open', 'active', 'sold out'])
           or c.open_notified_at is not null
           or exists (select 1 from public.inventory sv where sv.collection_id = c.collection_id))
  ),
  numbered as (
    select *,
      row_number() over (partition by set_name
        order by is_ssr, (coalesce(tag, '') = 'afterparty'), id) as no
    from cards
    where set_name is not null
  ),
  gsets as (
    select
      min(collection_id) filter (where collection_id <> 'SSR_card') as set_key,
      set_name,
      min(category) filter (where collection_id <> 'SSR_card') as category,
      case when bool_or(group_name = 'Both') then 'Both' when bool_or(group_name = 'NPT48') then 'NPT48' else 'BLM48' end as grp,
      coalesce(
        (select pp.cover_image from public.preorder_products pp
          where pp.category = set_name and coalesce(pp.cover_image, '') <> ''
          order by pp.cost_tokens desc limit 1),
        max(cover_image),
        (array_agg(image_url order by no) filter (where not is_ssr))[1]) as cover,
      max(back_image) as back_image,
      max(sale_start_at) as released_at,
      bool_or(coalesce(status, '') ilike 'open') as is_open,
      count(*) as total,
      count(*) filter (where qty > 0) as owned_count,
      count(*) filter (where not is_ssr) as required,
      count(*) filter (where not is_ssr and qty > 0) as owned_required,
      jsonb_agg(jsonb_build_object(
        'no', no,
        'name', case when qty > 0 then name end,
        'owned', qty > 0,
        'qty', qty,
        'img', image_url,
        'ssr', case when qty > 0 then is_ssr end,
        'backImg', case when qty > 0 then back_img end,
        'collectionId', collection_id
      ) order by no) as cards,
      null::bigint as event_id
    from numbered
    group by set_name
  ),
  -- FanMeet / Theater events: published, sales already opened
  tev as (
    select e.* from public.theater_events e
    where e.status = 'published'
      and exists (select 1 from public.theater_rounds r where r.event_id = e.id and r.open_at <= now())
  ),
  traw as (
    select e.id as eid, 1 as src, (z.sort_order * 1000 + r.ord)::int as ord, r.v
      from tev e join public.theater_zones z on z.event_id = e.id
      cross join lateral jsonb_array_elements(case when jsonb_typeof(z.rewards) = 'array' then z.rewards else '[]'::jsonb end) with ordinality r(v, ord)
    union all
    select e.id, 2, s.ord::int, s.v
      from tev e cross join lateral jsonb_array_elements(case when jsonb_typeof(e.souvenirs) = 'array' then e.souvenirs else '[]'::jsonb end) with ordinality s(v, ord)
    union all
    select e.id, 4, l.ord::int, l.v
      from tev e cross join lateral jsonb_array_elements(case when jsonb_typeof(e.lucky_prize) = 'array' then e.lucky_prize else '[]'::jsonb end) with ordinality l(v, ord)
  ),
  tslots as (
    select distinct on (eid, label) eid, src, ord, label, img, cid, src = 4 as is_ssr
    from (
      select eid, src, ord, trim(v->>'label') as label, v->>'imageUrl' as img,
             coalesce(nullif(v->>'collectionId', ''), 'theater_' || eid) as cid
      from traw where v->>'kind' = 'item'
    ) t
    where coalesce(label, '') <> ''
    order by eid, label, src, ord
  ),
  tall as (
    select s.eid, s.src, s.ord, s.label as name, s.img, s.cid as collection_id, s.is_ssr,
           coalesce(o.qty, 0) as qty, o.first_at,
           (select ba.image_url from public.inventory_back_art ba
             where ba.collection_id = s.cid and ba.item_name = s.label) as back_img
    from tslots s
    left join owned o on o.collection_id = s.cid and o.item_name = s.label
    union all
    -- one Ticket Stub slot per event (each stub is per seat, any of them counts)
    select e.id, 3, 0, 'Ticket Stub',
           case when ts.qty > 0 then ts.img else e.cover_url end,
           'theater_' || e.id, false, ts.qty, ts.first_at, e.ticket_back_url
    from tev e
    cross join lateral (
      select count(*) as qty, min(v.created_at) as first_at, (array_agg(v.image_url order by v.created_at))[1] as img
      from public.inventory v, wc
      where v.wallet_code = wc.code and v.collection_id = 'theater_' || e.id and v.item_type = 'Ticket Stub'
    ) ts
    where exists (select 1 from tslots s where s.eid = e.id)
  ),
  tnum as (
    select *, row_number() over (partition by eid order by is_ssr, src, ord) as no from tall
  ),
  tsets as (
    select
      'theater_' || e.id as set_key,
      e.title as set_name,
      'FanMeet' as category,
      case when coalesce(array_length(e.member_ids, 1), 0) > 0
                and not exists (select 1 from unnest(e.member_ids) m(mid)
                                left join public.members mm on mm.member_id = m.mid
                                where coalesce(mm.group_name, 'BLM48') <> 'NPT48')
           then 'NPT48' else 'BLM48' end as grp,
      coalesce(e.cover_url, (array_agg(t.img order by t.no) filter (where not t.is_ssr))[1]) as cover,
      e.ticket_back_url as back_image,
      (e.event_date::timestamp at time zone 'Asia/Bangkok') as released_at,
      false as is_open,
      count(*) as total,
      count(*) filter (where t.qty > 0) as owned_count,
      count(*) filter (where not t.is_ssr) as required,
      count(*) filter (where not t.is_ssr and t.qty > 0) as owned_required,
      jsonb_agg(jsonb_build_object(
        'no', t.no,
        'name', case when t.qty > 0 then t.name end,
        'owned', t.qty > 0,
        'qty', t.qty,
        'img', t.img,
        'ssr', case when t.qty > 0 then t.is_ssr end,
        'backImg', case when t.qty > 0 then t.back_img end,
        'collectionId', t.collection_id
      ) order by t.no) as cards,
      e.id as event_id
    from tnum t join tev e on e.id = t.eid
    group by e.id, e.title, e.member_ids, e.cover_url, e.ticket_back_url, e.event_date
  ),
  allsets as (
    select * from gsets union all select * from tsets
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'key', a.set_key,
    'name', a.set_name,
    'category', a.category,
    'group', a.grp,
    'cover', a.cover,
    'backImage', a.back_image,
    'isOpen', a.is_open,
    'eventId', a.event_id,
    'total', a.total,
    'owned', a.owned_count,
    'required', a.required,
    'ownedRequired', a.owned_required,
    'ssrTotal', a.total - a.required,
    'ssrOwned', a.owned_count - a.owned_required,
    'rewards', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'pct', r.milestone_pct,
        'need', greatest(1, ceil(r.milestone_pct * a.required / 100.0))::int,
        'rewards', r.rewards,
        'claimed', cl.reward_id is not null,
        'claimable', cl.reward_id is null and a.required > 0
                     and a.owned_required >= greatest(1, ceil(r.milestone_pct * a.required / 100.0))
      ) order by r.milestone_pct)
      from public.collection_set_rewards r
      left join public.collection_set_reward_claims cl
        on cl.reward_id = r.id and cl.wallet_code = (select code from wc)
      where r.set_key = a.set_key
    ), '[]'::jsonb),
    'cards', a.cards
  ) order by a.is_open desc, a.released_at desc nulls last, a.set_name), '[]'::jsonb)
  from allsets a;
$function$;

grant execute on function public.get_collection_album(text) to anon, authenticated;

-- Fan claims one milestone reward of a set (2026-11-29: Tokens only, migration collection_set_rewards_token_only)
create or replace function public.claim_collection_set_reward(p_username text, p_reward_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v_wc text := public.wallet_code_of(p_username);
  r public.collection_set_rewards;
  v_set jsonb;
  v_ms jsonb;
  v_tokens numeric;
begin
  if v_wc is null then return jsonb_build_object('status','fail','message','ไม่พบบัญชีผู้ใช้ค่ะ'); end if;
  select * into r from public.collection_set_rewards where id = p_reward_id;
  if not found then return jsonb_build_object('status','fail','message','ไม่พบรางวัลนี้ค่ะ'); end if;
  perform 1 from public.users where username = p_username for update;
  if exists (select 1 from public.collection_set_reward_claims where reward_id = r.id and wallet_code = v_wc) then
    return jsonb_build_object('status','fail','message','รับรางวัลนี้ไปแล้วค่ะ');
  end if;

  select s into v_set from jsonb_array_elements(public.get_collection_album(p_username)) s where s->>'key' = r.set_key;
  if v_set is null then return jsonb_build_object('status','fail','message','ไม่พบชุดสะสมนี้ค่ะ'); end if;
  select m into v_ms from jsonb_array_elements(v_set->'rewards') m where (m->>'id')::bigint = r.id;
  if v_ms is null or not coalesce((v_ms->>'claimable')::boolean, false) then
    return jsonb_build_object('status','fail','message',
      format('ต้องสะสมให้ได้ %s ช่องก่อนค่ะ', coalesce(v_ms->>'need', '?')));
  end if;

  -- รางวัลเป็น Token เท่านั้น
  select coalesce(sum((x->>'amount')::numeric), 0) into v_tokens
    from jsonb_array_elements(coalesce(r.rewards, '[]'::jsonb)) x where x->>'kind' = 'token';
  if v_tokens <= 0 then return jsonb_build_object('status','fail','message','รางวัลนี้ยังไม่ได้ตั้งจำนวน Token ค่ะ'); end if;

  insert into public.collection_set_reward_claims (reward_id, wallet_code, granted)
    values (r.id, v_wc, jsonb_build_array(jsonb_build_object('kind','token','amount', v_tokens)));
  update public.users set token = token + v_tokens, updated_at = now() where username = p_username;
  insert into public.wallet_logs (wallet_code, action, target, amount)
    values (v_wc, 'Collection Reward', (v_set->>'name') || ' ' || r.milestone_pct || '%', v_tokens);

  return jsonb_build_object('status','success', 'tokens', v_tokens,
    'wallet', (select jsonb_build_object('token', token, 'cookie', cookie, 'geToken', ge_token) from public.users where username = p_username));
end;
$$;
grant execute on function public.claim_collection_set_reward(text, bigint) to anon, authenticated;

-- Admin: every album set (as a user with nothing) + its milestone rewards and claim counts
create or replace function public.admin_get_collection_set_rewards(p_admin_username text) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status','error','message','ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  return jsonb_build_object('status','success','sets', coalesce((
    select jsonb_agg(jsonb_build_object(
      'key', s->>'key', 'name', s->>'name', 'category', s->>'category', 'group', s->>'group',
      'cover', s->>'cover', 'total', (s->>'total')::int, 'required', (s->>'required')::int,
      'rewards', coalesce((select jsonb_agg(jsonb_build_object(
          'id', r.id, 'pct', r.milestone_pct, 'rewards', r.rewards,
          'claimedCount', (select count(*) from public.collection_set_reward_claims c where c.reward_id = r.id))
          order by r.milestone_pct)
        from public.collection_set_rewards r where r.set_key = s->>'key'), '[]'::jsonb)
    ) order by ord)
    from jsonb_array_elements(public.get_collection_album('')) with ordinality x(s, ord)
  ), '[]'::jsonb));
end;
$$;

-- p_reward = { id?, setKey, pct, tokens }  → stored as rewards [{kind:'token', amount}]
create or replace function public.admin_save_collection_set_reward(p_admin_username text, p_reward jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v_id bigint := nullif(p_reward->>'id','')::bigint;
  v_key text := trim(coalesce(p_reward->>'setKey',''));
  v_pct int := nullif(p_reward->>'pct','')::int;
  v_tokens numeric := nullif(p_reward->>'tokens','')::numeric;
  v_rewards jsonb;
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status','error','message','ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  if v_key = '' then return jsonb_build_object('status','error','message','ไม่พบชุดสะสม'); end if;
  if v_pct is null or v_pct < 1 or v_pct > 100 then
    return jsonb_build_object('status','error','message','เป้าหมายต้องอยู่ระหว่าง 1-100%');
  end if;
  if v_tokens is null or v_tokens <= 0 or v_tokens <> trunc(v_tokens) then
    return jsonb_build_object('status','error','message','กรุณาใส่จำนวน Token เป็นจำนวนเต็มมากกว่า 0');
  end if;
  v_rewards := jsonb_build_array(jsonb_build_object('kind','token','amount', v_tokens));
  if exists (select 1 from public.collection_set_rewards where set_key = v_key and milestone_pct = v_pct
              and id is distinct from v_id) then
    return jsonb_build_object('status','error','message','ชุดนี้มีรางวัลที่ ' || v_pct || '% อยู่แล้ว');
  end if;
  if v_id is null then
    insert into public.collection_set_rewards (set_key, milestone_pct, rewards, created_by)
      values (v_key, v_pct, v_rewards, p_admin_username) returning id into v_id;
  else
    update public.collection_set_rewards set milestone_pct = v_pct, rewards = v_rewards, updated_at = now()
      where id = v_id and set_key = v_key;
    if not found then return jsonb_build_object('status','error','message','ไม่พบรางวัลนี้'); end if;
  end if;
  return jsonb_build_object('status','success','id', v_id);
end;
$$;

create or replace function public.admin_delete_collection_set_reward(p_admin_username text, p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status','error','message','ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  delete from public.collection_set_rewards where id = p_id;
  return jsonb_build_object('status','success');
end;
$$;

grant execute on function public.admin_get_collection_set_rewards(text) to anon, authenticated;
grant execute on function public.admin_save_collection_set_reward(text, jsonb) to anon, authenticated;
grant execute on function public.admin_delete_collection_set_reward(text, bigint) to anon, authenticated;

-- 2026-11-29 (migration collection_set_rewards_auto_setup) new sets get default goals automatically.
-- Default = 25/50/75/100% paying ceil(required x 1/4, 1/2, 3/4, 1) Tokens (same as the 11 sets set up by hand that day).
-- collection_set_reward_auto tracks handled sets, so goals an admin deletes are not re-created.
-- pg_cron 'auto-collection-set-rewards' runs it every 5 minutes; a set is picked up once it shows in the album.
create table if not exists public.collection_set_reward_auto (
  set_key text primary key,
  goals_added int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.collection_set_reward_auto enable row level security;
grant all on public.collection_set_reward_auto to service_role;

insert into public.collection_set_reward_auto (set_key, goals_added)
select set_key, 0 from public.collection_set_rewards group by set_key
on conflict do nothing;

create or replace function public.auto_setup_collection_set_rewards() returns int
language plpgsql security definer set search_path to 'public' as $$
declare
  s jsonb;
  v_key text;
  v_req int;
  v_added int;
  v_total int := 0;
begin
  for s in select x from jsonb_array_elements(public.get_collection_album('')) x loop
    v_key := s->>'key';
    v_req := coalesce((s->>'required')::int, 0);
    continue when v_key is null or v_req <= 0;
    continue when exists (select 1 from public.collection_set_reward_auto a where a.set_key = v_key);
    v_added := 0;
    if not exists (select 1 from public.collection_set_rewards r where r.set_key = v_key) then
      insert into public.collection_set_rewards (set_key, milestone_pct, rewards, created_by)
      select v_key, t.pct, jsonb_build_array(jsonb_build_object('kind','token','amount', ceil(v_req * t.f)::int)), 'auto'
      from (values (25, 0.25), (50, 0.5), (75, 0.75), (100, 1.0)) t(pct, f)
      on conflict (set_key, milestone_pct) do nothing;
      get diagnostics v_added = row_count;
    end if;
    insert into public.collection_set_reward_auto (set_key, goals_added) values (v_key, v_added);
    v_total := v_total + v_added;
  end loop;
  return v_total;
end;
$$;
revoke execute on function public.auto_setup_collection_set_rewards() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'auto-collection-set-rewards';
select cron.schedule('auto-collection-set-rewards', '3-58/5 * * * *', 'select public.auto_setup_collection_set_rewards();');
