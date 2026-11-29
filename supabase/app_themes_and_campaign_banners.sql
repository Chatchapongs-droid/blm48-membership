-- ธีมแอป + ป้าย Campaign ที่แอดมินตั้งเองได้ (หน้า admin_app_themes) — 2026-11-29
-- app_themes: ธีมของแอปตามช่วงวัน (preset = ใช้หน้าตาสำเร็จรูปในโค้ด, null = ตั้งค่าเองจาก config)
-- campaign_banner_settings: แบบป้าย Champ/Birthday Campaign ต่อเดือน (template สำเร็จรูป หรือ 'custom' ตาม config)
-- ตารางปิด RLS ไม่มี policy -> อ่าน/เขียนผ่าน RPC เท่านั้น

create table if not exists public.app_themes (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{1,29}$'),
  name text not null,
  start_date date not null,
  end_date date not null,
  priority int not null default 0,
  enabled boolean not null default true,
  preset text check (preset in ('sustainable', 'magichour', 'christmas')),
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text,
  check (end_date >= start_date)
);
alter table public.app_themes enable row level security;

create table if not exists public.campaign_banner_settings (
  year_month text primary key check (year_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  template text not null check (template in ('magichour', 'sakura', 'ocean', 'xmastree', 'custom')),
  gen_overrides jsonb not null default '{}'::jsonb,
  card_collection_id text,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.campaign_banner_settings enable row level security;

revoke all on public.app_themes, public.campaign_banner_settings from anon, authenticated;
grant all on public.app_themes, public.campaign_banner_settings to service_role;

-- ข้อมูลเดิมที่เคยฝังในโค้ด (festivals.js / campaign.js)
insert into public.app_themes (id, name, start_date, end_date, priority, preset) values
  ('sustainable', 'BLM48 10th Single Sustainable', '2026-10-20', '2026-10-31', 0, 'sustainable'),
  ('magichour', 'Magic Hour', '2026-11-01', '2099-12-31', 0, 'magichour'),
  ('christmas', 'Christmas', '2026-12-01', '2026-12-31', 10, 'christmas')
on conflict (id) do nothing;

insert into public.campaign_banner_settings (year_month, template, gen_overrides, card_collection_id) values
  ('2026-10', 'sakura', '{"5":"ocean"}', null),
  ('2026-11', 'magichour', '{}', null),
  ('2026-12', 'xmastree', '{}', 'gacha_261116_e0262')
on conflict (year_month) do nothing;

-- ---------- อ่าน (ทุกคน) ----------
-- ส่งเฉพาะธีมที่ยังไม่จบ (รวมที่ปิดไว้ เพื่อให้แอดมินกดดูตัวอย่างได้ — ฝั่งแอปข้ามธีมที่ enabled = false เอง)
create or replace function public.get_app_themes()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'name', name, 'start', start_date, 'end', end_date, 'priority', priority,
    'enabled', enabled, 'preset', preset, 'config', config) order by priority desc, start_date desc), '[]'::jsonb)
  from public.app_themes
  where end_date >= current_date - 2;
$$;

create or replace function public.get_campaign_banner_settings()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(year_month, jsonb_build_object(
    'template', template, 'genOverrides', gen_overrides,
    'cardCollection', card_collection_id, 'config', config)), '{}'::jsonb)
  from public.campaign_banner_settings;
$$;

-- ---------- แอดมิน ----------
create or replace function public.admin_list_app_themes(p_admin_username text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status', 'error', 'message', 'ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  return jsonb_build_object('status', 'success',
    'themes', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'start', start_date, 'end', end_date, 'priority', priority,
        'enabled', enabled, 'preset', preset, 'config', config, 'updatedAt', updated_at, 'updatedBy', updated_by)
        order by start_date desc), '[]'::jsonb) from public.app_themes),
    'banners', (select coalesce(jsonb_agg(jsonb_build_object(
        'yearMonth', year_month, 'template', template, 'genOverrides', gen_overrides,
        'cardCollection', card_collection_id, 'config', config, 'updatedAt', updated_at, 'updatedBy', updated_by)
        order by year_month desc), '[]'::jsonb) from public.campaign_banner_settings));
end;
$$;

-- ลิงก์รูปใน config ต้องเป็น https:// (กันใส่ javascript: / http ลงไปใน CSS)
create or replace function public.app_theme_config_urls_ok(p_config jsonb)
returns boolean language sql immutable set search_path = public as $$
  select not exists (
    select 1 from jsonb_each_text(coalesce(p_config, '{}'::jsonb)) e
    where e.key ilike '%image%' and coalesce(e.value, '') <> ''
      and (e.value !~* '^https://' or e.value ~ '[\s"''()\\<>]')
  );
$$;

create or replace function public.admin_save_app_theme(p_admin_username text, p_theme jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id text := lower(trim(coalesce(p_theme->>'id', '')));
  v_name text := trim(coalesce(p_theme->>'name', ''));
  v_start date;
  v_end date;
  v_preset text := nullif(trim(coalesce(p_theme->>'preset', '')), '');
  v_config jsonb := coalesce(p_theme->'config', '{}'::jsonb);
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status', 'error', 'message', 'ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  if v_id !~ '^[a-z][a-z0-9-]{1,29}$' then
    return jsonb_build_object('status', 'error', 'message', 'รหัสธีมใช้ได้แค่ a-z 0-9 และ - (2-30 ตัว ขึ้นต้นด้วยตัวอักษร)');
  end if;
  if v_name = '' then
    return jsonb_build_object('status', 'error', 'message', 'กรุณาใส่ชื่อธีม');
  end if;
  begin
    v_start := (p_theme->>'start')::date;
    v_end := (p_theme->>'end')::date;
  exception when others then
    return jsonb_build_object('status', 'error', 'message', 'วันที่ไม่ถูกต้อง');
  end;
  if v_start is null or v_end is null or v_end < v_start then
    return jsonb_build_object('status', 'error', 'message', 'วันจบต้องไม่ก่อนวันเริ่ม');
  end if;
  if v_preset is not null and v_preset not in ('sustainable', 'magichour', 'christmas') then
    return jsonb_build_object('status', 'error', 'message', 'แบบสำเร็จรูปไม่ถูกต้อง');
  end if;
  if jsonb_typeof(v_config) <> 'object' or not public.app_theme_config_urls_ok(v_config) then
    return jsonb_build_object('status', 'error', 'message', 'ลิงก์รูปต้องขึ้นต้นด้วย https://');
  end if;
  if p_theme->>'isNew' = 'true' and exists (select 1 from public.app_themes where id = v_id) then
    return jsonb_build_object('status', 'error', 'message', 'มีรหัสธีมนี้แล้ว');
  end if;

  insert into public.app_themes (id, name, start_date, end_date, priority, enabled, preset, config, updated_at, updated_by)
  values (v_id, v_name, v_start, v_end, coalesce((p_theme->>'priority')::int, 0),
          coalesce((p_theme->>'enabled')::boolean, true), v_preset, v_config, now(), p_admin_username)
  on conflict (id) do update set
    name = excluded.name, start_date = excluded.start_date, end_date = excluded.end_date,
    priority = excluded.priority, enabled = excluded.enabled, preset = excluded.preset,
    config = excluded.config, updated_at = now(), updated_by = excluded.updated_by;
  return jsonb_build_object('status', 'success', 'id', v_id);
end;
$$;

create or replace function public.admin_delete_app_theme(p_admin_username text, p_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status', 'error', 'message', 'ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  delete from public.app_themes where id = p_id;
  if not found then
    return jsonb_build_object('status', 'error', 'message', 'ไม่พบธีมนี้');
  end if;
  return jsonb_build_object('status', 'success');
end;
$$;

create or replace function public.admin_save_campaign_banner(p_admin_username text, p_banner jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_ym text := trim(coalesce(p_banner->>'yearMonth', ''));
  v_template text := trim(coalesce(p_banner->>'template', ''));
  v_over jsonb := coalesce(p_banner->'genOverrides', '{}'::jsonb);
  v_config jsonb := coalesce(p_banner->'config', '{}'::jsonb);
  v_card text := nullif(trim(coalesce(p_banner->>'cardCollection', '')), '');
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status', 'error', 'message', 'ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  if v_ym !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    return jsonb_build_object('status', 'error', 'message', 'เดือนไม่ถูกต้อง');
  end if;
  if v_template not in ('magichour', 'sakura', 'ocean', 'xmastree', 'custom') then
    return jsonb_build_object('status', 'error', 'message', 'แบบป้ายไม่ถูกต้อง');
  end if;
  if jsonb_typeof(v_over) <> 'object' or exists (
       select 1 from jsonb_each_text(v_over) e
       where e.value not in ('magichour', 'sakura', 'ocean', 'xmastree', 'custom')) then
    return jsonb_build_object('status', 'error', 'message', 'แบบป้ายของรุ่นไม่ถูกต้อง');
  end if;
  if jsonb_typeof(v_config) <> 'object' or not public.app_theme_config_urls_ok(v_config) then
    return jsonb_build_object('status', 'error', 'message', 'ลิงก์รูปต้องขึ้นต้นด้วย https://');
  end if;
  if p_banner->>'isNew' = 'true' and exists (select 1 from public.campaign_banner_settings where year_month = v_ym) then
    return jsonb_build_object('status', 'error', 'message', 'เดือนนี้ตั้งป้ายไว้แล้ว');
  end if;

  insert into public.campaign_banner_settings (year_month, template, gen_overrides, card_collection_id, config, updated_at, updated_by)
  values (v_ym, v_template, v_over, v_card, v_config, now(), p_admin_username)
  on conflict (year_month) do update set
    template = excluded.template, gen_overrides = excluded.gen_overrides,
    card_collection_id = excluded.card_collection_id, config = excluded.config,
    updated_at = now(), updated_by = excluded.updated_by;
  return jsonb_build_object('status', 'success', 'yearMonth', v_ym);
end;
$$;

create or replace function public.admin_delete_campaign_banner(p_admin_username text, p_year_month text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin_or_ceo(p_admin_username) then
    return jsonb_build_object('status', 'error', 'message', 'ไม่มีสิทธิ์ทำรายการนี้');
  end if;
  delete from public.campaign_banner_settings where year_month = p_year_month;
  if not found then
    return jsonb_build_object('status', 'error', 'message', 'ไม่พบป้ายของเดือนนี้');
  end if;
  return jsonb_build_object('status', 'success');
end;
$$;

revoke all on function public.get_app_themes(), public.get_campaign_banner_settings(),
  public.admin_list_app_themes(text), public.app_theme_config_urls_ok(jsonb),
  public.admin_save_app_theme(text, jsonb), public.admin_delete_app_theme(text, text),
  public.admin_save_campaign_banner(text, jsonb), public.admin_delete_campaign_banner(text, text) from public;
grant execute on function public.get_app_themes(), public.get_campaign_banner_settings(),
  public.admin_list_app_themes(text), public.app_theme_config_urls_ok(jsonb),
  public.admin_save_app_theme(text, jsonb), public.admin_delete_app_theme(text, text),
  public.admin_save_campaign_banner(text, jsonb), public.admin_delete_campaign_banner(text, text)
  to anon, authenticated, service_role;
