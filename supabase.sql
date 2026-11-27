-- Im Supabase Dashboard unter SQL Editor ausführen.
-- Für eine bereits bestehende Installation siehe Migrationshinweis in README.md.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  school text not null check (school in ('Emil-Possehl-Schule', 'Friedrich-List-Schule')),
  course text not null,
  result text not null check (result in (
    'Ausbildungsplatz erhalten',
    'Praktikumsplatz erhalten',
    'Ausbildungs- und Praktikumsplatz erhalten',
    'Gespräche oder Bewerbung laufen',
    'Noch kein konkretes Ergebnis'
  )),
  rating integer not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  constraint feedback_course_school_check check (
    (school = 'Emil-Possehl-Schule' and course in (
      'Berufliches Gymnasium',
      'Staatlich geprüfte bautechnische Assistentinnen/Assistenten (BFS III)',
      'Staatlich geprüfte elektrotechnische Assistentinnen/Assistenten (BFS III)',
      'Berufsoberschule',
      'Fachoberschule',
      'AV-Bereich'
    ))
    or
    (school = 'Friedrich-List-Schule' and course in (
      'Berufliches Gymnasium',
      'Kaufmännische Assistenten (BFS III)',
      'Berufsfachschule Wirtschaft (BFS I)',
      'AV-Bereich'
    ))
  )
);

alter table public.feedback enable row level security;

drop policy if exists "allow anonymous feedback insert" on public.feedback;
create policy "allow anonymous feedback insert"
on public.feedback for insert to anon
with check (true);

-- Diese Funktion gibt nur aggregierte Werte aus, keine Einzelantworten.
-- Ergebnis-Dimensionen: Ergebnisart und Bewertung 1 bis 5.
create or replace function public.get_feedback_summary()
returns table (
  dimension text,
  label text,
  response_count bigint
)
language sql
security definer
set search_path = public
as $$
  select 'result'::text, f.result, count(*)::bigint
  from public.feedback f
  group by f.result
  union all
  select 'rating'::text, f.rating::text, count(*)::bigint
  from public.feedback f
  group by f.rating
  union all
  select 'course'::text,
    (case when f.school = 'Emil-Possehl-Schule' then 'EPS' else 'FLS' end) || ' · ' || f.course,
    count(*)::bigint
  from public.feedback f
  group by f.school, f.course
  order by 1, 2;
$$;

revoke all on function public.get_feedback_summary() from public;
grant execute on function public.get_feedback_summary() to anon, authenticated;
grant insert on public.feedback to anon;
