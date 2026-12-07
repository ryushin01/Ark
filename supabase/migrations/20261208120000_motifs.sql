-- 원형 비교의 모티프. 모티프마다 한 줄이며, 전통별 이야기(entries)와 닮은 점·다른 점은 JSON 배열입니다.
-- 전통(그리스·북유럽·한국 무속·메소포타미아·인도)의 목록은 코드에 고정되어 있고, entries의 tradition 값으로 가리킵니다.
create table public.motifs (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text not null,
  archetype text not null,
  common jsonb not null default '[]'::jsonb check (jsonb_typeof(common) = 'array'),
  differences jsonb not null default '[]'::jsonb check (jsonb_typeof(differences) = 'array'),
  entries jsonb not null default '[]'::jsonb check (jsonb_typeof(entries) = 'array'),
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.motifs enable row level security;
create policy "누구나 모티프를 읽음" on public.motifs for select to anon, authenticated using (true);
