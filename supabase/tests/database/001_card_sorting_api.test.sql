begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(27);

select extensions.has_table('public', 'experiments', 'experiments table exists');
select extensions.has_table('public', 'card_sets', 'card_sets table exists');
select extensions.has_table('public', 'cards', 'cards table exists');
select extensions.has_table('public', 'containers', 'containers table exists');
select extensions.has_table('public', 'sessions', 'sessions table exists');
select extensions.has_table('public', 'placements', 'placements table exists');

select extensions.is(
  (select count(*) from public.experiments),
  2::bigint,
  'both demo experiments are seeded'
);
select extensions.is(
  (select count(*) from public.sessions),
  18::bigint,
  'all demo sessions are seeded'
);
select extensions.is(
  (select count(*) from public.placements),
  272::bigint,
  'all completed demo placements are seeded'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.experiments', 'select'),
  'anon cannot read experiment tables directly'
);
select extensions.ok(
  not has_table_privilege('anon', 'public.sessions', 'select'),
  'anon cannot read session tables directly'
);
select extensions.ok(
  has_function_privilege('anon', 'public.get_participant_experiment(text)', 'execute'),
  'anon can execute the participant experiment RPC'
);
select extensions.ok(
  not has_function_privilege('anon', 'public.is_researcher()', 'execute'),
  'anon cannot execute the researcher helper'
);

select extensions.is(
  jsonb_array_length(public.get_participant_experiment('seed-exp-001') -> 'cards'),
  12,
  'participant experiment RPC returns only that experiment cards'
);

select extensions.is(
  public.open_participant_session('seed-exp-001', 'SQL-Test@Example.com') ->> 'is_new',
  'true',
  'first participant open reports a new session'
);
select extensions.is(
  public.open_participant_session('seed-exp-001', 'sql-test@example.com') ->> 'is_new',
  'false',
  'case-insensitive participant reopen resumes the session'
);
select extensions.is(
  public.open_participant_session('seed-exp-001', 'sql-test@example.com') -> 'session' ->> 'email',
  'sql-test@example.com',
  'participant email is normalized'
);

select public.open_participant_session('seed-exp-001', 'sql-test@example.com')
       -> 'session' ->> 'id' as participant_session_id
\gset

select extensions.is(
  public.save_participant_progress(
    :'participant_session_id',
    'SQL-Test@example.com',
    '[{"card_id":"seed-card-a1","container_id":"seed-con-1","rank":0,"x":null,"y":null}]'::jsonb
  ) -> 'session' ->> 'status',
  'in_progress',
  'saving progress starts a pending session'
);
select extensions.is(
  jsonb_array_length(
    public.save_participant_progress(:'participant_session_id', 'sql-test@example.com', '[]'::jsonb)
      -> 'placements'
  ),
  1,
  'empty progress patch preserves normalized saved placements'
);

select extensions.throws_ok(
  format(
    'select public.save_participant_progress(%L, %L, %L::jsonb)',
    :'participant_session_id',
    'sql-test@example.com',
    '[{"card_id":"seed-card-a2","container_id":"seed-con-1","rank":0},{"card_id":"seed-card-a3","container_id":"seed-con-1","rank":1},{"card_id":"seed-card-a4","container_id":"seed-con-1","rank":2}]'
  ),
  '23514',
  'Container capacity exceeded for this card set.',
  'participant save rejects an over-capacity container'
);

select extensions.throws_ok(
  format(
    'select public.complete_participant_session(%L, %L, %L::jsonb)',
    :'participant_session_id',
    'sql-test@example.com',
    '[]'
  ),
  '23514',
  'Every card must be placed before completing the session.',
  'participant cannot complete with missing cards'
);

select extensions.is(
  jsonb_array_length(
    public.restart_participant_session(:'participant_session_id', 'sql-test@example.com')
      -> 'placements'
  ),
  0,
  'restart clears every placement'
);

select set_config(
  'request.jwt.claims',
  '{"app_metadata":{"role":"researcher"},"role":"authenticated"}',
  true
);
set local role authenticated;
select extensions.is(
  (select count(*) from public.experiments),
  2::bigint,
  'researcher app metadata grants table access through RLS'
);
select extensions.is(
  public.reset_experiment_responses('seed-exp-002'),
  11::bigint,
  'researcher can atomically clear all experiment responses'
);
reset role;

select set_config(
  'request.jwt.claims',
  '{"app_metadata":{},"role":"authenticated"}',
  true
);
set local role authenticated;
select extensions.is(
  (select count(*) from public.experiments),
  0::bigint,
  'ordinary authenticated users cannot read researcher tables'
);
reset role;

update public.experiments set status = 'closed' where id = 'seed-exp-001';
select extensions.is(
  public.get_participant_experiment('seed-exp-001') -> 'experiment' ->> 'status',
  'closed',
  'closed experiment metadata remains available for the closed-study screen'
);
select extensions.throws_ok(
  $$select public.open_participant_session('seed-exp-001', 'new-after-close@example.com')$$,
  '55000',
  'Experiment is closed.',
  'closed experiments reject new participant sessions'
);

select extensions.finish();
rollback;
