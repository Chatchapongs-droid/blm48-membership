-- 2026-11-29: รูปเมมเบอร์บน Banner Campaign ธันวาคม 2026 (ธีม Christmas Tree)
-- = รูปการ์ด "BLM48 Photocard “Merry Christmas”" ระดับ Normal เท่านั้น (ตามคำขอ)
-- ตาราง items ไม่เปิดให้ anon อ่าน -> RPC อ่านอย่างเดียว คืน { "ชื่อเมมเบอร์ตัวเล็ก": image_url }
-- ชื่อการ์ดรูปแบบ "<Member> - PhotoCard ( Normal )"; การ์ดที่ยังไม่มีรูปจะไม่ถูกส่งกลับ (client ใช้รูปโปรไฟล์แทน)
create or replace function public.get_campaign_card_photos(p_collection_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(lower(trim(split_part(i.name, ' - ', 1))), i.image_url), '{}'::jsonb)
  from items i
  where i.collection_id = p_collection_id
    and i.name ilike '% - PhotoCard ( Normal )'
    and coalesce(i.image_url, '') <> '';
$$;

revoke all on function public.get_campaign_card_photos(text) from public;
grant execute on function public.get_campaign_card_photos(text) to anon, authenticated;
