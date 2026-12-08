-- Poster lines: where the title breaks on a workshop's cards and poster.
-- Run this once in the Supabase SQL editor. Safe to re-run.

alter table public.workshops add column if not exists poster_lines text[];

-- The two past workshops, with the line breaks from the design.
-- Only fills them in when they are still empty, so lines set later in the admin are kept.
update public.workshops
   set poster_lines = array['Build a portfolio', 'that gets you', 'shortlisted.']
 where slug = 'shortlist-ready-portfolio' and (poster_lines is null or cardinality(poster_lines) = 0);

update public.workshops
   set poster_lines = array['Designing product', 'journeys with AI.']
 where slug = 'design-products-with-ai' and (poster_lines is null or cardinality(poster_lines) = 0);

-- Check: both rows should show their lines.
select slug, poster_lines from public.workshops order by date_time desc;
