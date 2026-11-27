-- Catalog facts and one development case definition; no fabricated reviews or
-- published algorithms. Re-running this seed is safe.
insert into public.puzzle_types(slug,name,cubing_puzzle_id) values
('2x2x2','2×2×2','2x2x2'),('3x3x3','3×3×3','3x3x3'),('4x4x4','4×4×4','4x4x4'),
('5x5x5','5×5×5','5x5x5'),('6x6x6','6×6×6','6x6x6'),('7x7x7','7×7×7','7x7x7'),
('clock','Clock','clock'),('megaminx','Megaminx','megaminx'),('pyraminx','Pyraminx','pyraminx'),
('skewb','Skewb','skewb'),('square-1','Square-1','square1') on conflict(slug) do nothing;
insert into public.events(wca_code,name,puzzle_type_id)
select v.code,v.name,p.id from (values
('222','2×2×2 Cube','2x2x2'),('333','3×3×3 Cube','3x3x3'),('444','4×4×4 Cube','4x4x4'),
('555','5×5×5 Cube','5x5x5'),('666','6×6×6 Cube','6x6x6'),('777','7×7×7 Cube','7x7x7'),
('333bf','3×3×3 Blindfolded','3x3x3'),('333fm','3×3×3 Fewest Moves','3x3x3'),('333oh','3×3×3 One-Handed','3x3x3'),
('444bf','4×4×4 Blindfolded','4x4x4'),('555bf','5×5×5 Blindfolded','5x5x5'),('333mbf','3×3×3 Multi-Blind','3x3x3'),
('clock','Clock','clock'),('minx','Megaminx','megaminx'),('pyram','Pyraminx','pyraminx'),('skewb','Skewb','skewb'),('sq1','Square-1','square-1')
) as v(code,name,puzzle) join public.puzzle_types p on p.slug = v.puzzle on conflict(wca_code) do nothing;
insert into public.methods(puzzle_type_id,slug,name) select id,'cfop','CFOP' from public.puzzle_types where slug = '3x3x3' on conflict do nothing;
insert into public.case_sets(method_id,slug,name) select m.id,'pll','Permutation of the Last Layer' from public.methods m join public.puzzle_types p on p.id = m.puzzle_type_id where m.slug = 'cfop' and p.slug = '3x3x3' on conflict do nothing;
insert into public.cases(case_set_id,slug,name,sort_order)
select s.id,lower(n.name),n.name || '-perm',n.ordinality::integer from public.case_sets s
join public.methods m on m.id = s.method_id join public.puzzle_types p on p.id = m.puzzle_type_id
cross join unnest(array['Aa','Ab','E','F','Ga','Gb','Gc','Gd','H','Ja','Jb','Na','Nb','Ra','Rb','T','Ua','Ub','V','Y','Z']) with ordinality as n(name,ordinality)
where s.slug = 'pll' and m.slug = 'cfop' and p.slug = '3x3x3' on conflict do nothing;
insert into public.case_definitions(case_id,version,setup_alg,orientation,validation_spec)
select c.id,1,'F R U'' R'' U R U R2 F'' R U R U'' R''','UF','{"policy":"pll-strict-v1","puzzle":"3x3x3"}'::jsonb
from public.cases c join public.case_sets s on s.id = c.case_set_id join public.methods m on m.id = s.method_id
join public.puzzle_types p on p.id = m.puzzle_type_id
where c.slug = 't' and s.slug = 'pll' and m.slug = 'cfop' and p.slug = '3x3x3' on conflict do nothing;
