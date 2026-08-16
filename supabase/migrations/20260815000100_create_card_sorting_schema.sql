-- Shared persistence and participant API for Card Sorting Master.
-- IDs remain text so the stable IDs from the browser demo can be preserved.

create table public.experiments (
  id text primary key,
  name text not null check (length(btrim(name)) > 0),
  description text,
  participant_instructions text,
  exercise_type text not null check (exercise_type in ('container', 'free_canvas')),
  canvas_config jsonb,
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint experiments_canvas_config_shape check (
    (exercise_type = 'container' and canvas_config is null)
    or
    (
      exercise_type = 'free_canvas'
      and jsonb_typeof(canvas_config) = 'object'
      and (
        (
          canvas_config ->> 'subtype' = 'axis_map'
          and length(btrim(coalesce(canvas_config ->> 'x_min_label', ''))) > 0
          and length(btrim(coalesce(canvas_config ->> 'x_max_label', ''))) > 0
          and length(btrim(coalesce(canvas_config ->> 'y_min_label', ''))) > 0
          and length(btrim(coalesce(canvas_config ->> 'y_max_label', ''))) > 0
        )
        or
        (
          canvas_config ->> 'subtype' = 'affinity_map'
          and canvas_config ->> 'orientation' in ('vertical', 'horizontal')
          and (
            canvas_config -> 'section_labels' is null
            or (
              jsonb_typeof(canvas_config -> 'section_labels') = 'array'
              and jsonb_array_length(canvas_config -> 'section_labels') = 3
              and not jsonb_path_exists(
                canvas_config -> 'section_labels',
                '$[*] ? (@.type() != "string")'
              )
            )
          )
        )
      )
    )
  )
);

create table public.card_sets (
  id text primary key,
  experiment_id text not null references public.experiments(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  description text,
  "order" integer not null default 0 check ("order" >= 0),
  created_at timestamptz not null default now(),
  unique (id, experiment_id)
);

create table public.cards (
  id text primary key,
  experiment_id text not null references public.experiments(id) on delete cascade,
  set_id text,
  label text not null check (length(btrim(label)) > 0),
  description text,
  metadata jsonb check (metadata is null or jsonb_typeof(metadata) = 'object'),
  "order" integer not null default 0 check ("order" >= 0),
  created_at timestamptz not null default now(),
  unique (id, experiment_id),
  foreign key (set_id, experiment_id)
    references public.card_sets(id, experiment_id) on delete cascade
);

create table public.containers (
  id text primary key,
  experiment_id text not null references public.experiments(id) on delete cascade,
  label text not null check (length(btrim(label)) > 0),
  description text,
  max_cards integer check (max_cards is null or max_cards > 0),
  weight double precision not null default 1 check (
    weight >= 0 and weight < 'Infinity'::double precision
  ),
  "order" integer not null default 0 check ("order" >= 0),
  created_at timestamptz not null default now(),
  unique (id, experiment_id)
);

create table public.sessions (
  id text primary key,
  experiment_id text not null references public.experiments(id) on delete cascade,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint sessions_email_normalized check (
    email = lower(btrim(email))
    and length(email) between 3 and 320
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  constraint sessions_status_timestamps check (
    (status = 'pending' and completed_at is null)
    or (status = 'in_progress' and started_at is not null and completed_at is null)
    or (status = 'completed' and started_at is not null and completed_at is not null)
  ),
  unique (experiment_id, email),
  unique (id, experiment_id)
);

create table public.placements (
  id text primary key,
  session_id text not null references public.sessions(id) on delete cascade,
  card_id text not null references public.cards(id) on delete cascade,
  container_id text references public.containers(id) on delete cascade,
  rank integer check (rank is null or rank >= 0),
  x double precision check (x is null or x between 0 and 1),
  y double precision check (y is null or y between 0 and 1),
  updated_at timestamptz not null default now(),
  constraint placements_coordinate_pair check ((x is null) = (y is null)),
  unique (session_id, card_id)
);

create index card_sets_experiment_order_idx
  on public.card_sets (experiment_id, "order", id);
create index cards_experiment_set_order_idx
  on public.cards (experiment_id, set_id, "order", id);
create index containers_experiment_order_idx
  on public.containers (experiment_id, "order", id);
create index sessions_experiment_created_idx
  on public.sessions (experiment_id, created_at desc);
create index placements_session_idx
  on public.placements (session_id);
create index placements_container_idx
  on public.placements (container_id) where container_id is not null;

create function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger experiments_touch_updated_at
before update on public.experiments
for each row execute function public.touch_updated_at();

create trigger placements_touch_updated_at
before update on public.placements
for each row execute function public.touch_updated_at();

create function public.touch_parent_experiment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_experiment_id text;
begin
  v_experiment_id := case when tg_op = 'DELETE' then old.experiment_id else new.experiment_id end;
  update public.experiments
  set updated_at = now()
  where id = v_experiment_id;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger card_sets_touch_parent_experiment
after insert or update or delete on public.card_sets
for each row execute function public.touch_parent_experiment();

create trigger cards_touch_parent_experiment
after insert or update or delete on public.cards
for each row execute function public.touch_parent_experiment();

create trigger containers_touch_parent_experiment
after insert or update or delete on public.containers
for each row execute function public.touch_parent_experiment();

create function public.validate_placement()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_experiment_id text;
  v_exercise_type text;
  v_card_experiment_id text;
  v_card_set_id text;
  v_container_experiment_id text;
  v_max_cards integer;
  v_used integer;
begin
  select s.experiment_id, e.exercise_type
  into v_experiment_id, v_exercise_type
  from public.sessions as s
  join public.experiments as e on e.id = s.experiment_id
  where s.id = new.session_id;

  if not found then
    raise exception using errcode = '23503', message = 'Session does not exist.';
  end if;

  select c.experiment_id, c.set_id
  into v_card_experiment_id, v_card_set_id
  from public.cards as c
  where c.id = new.card_id;

  if not found or v_card_experiment_id <> v_experiment_id then
    raise exception using errcode = '23514', message = 'Card does not belong to the session experiment.';
  end if;

  if v_exercise_type = 'container' then
    if new.x is not null or new.y is not null then
      raise exception using errcode = '23514', message = 'Container placements cannot include canvas coordinates.';
    end if;

    if (new.container_id is null) <> (new.rank is null) then
      raise exception using errcode = '23514', message = 'Container and rank must both be set or both be null.';
    end if;

    if new.container_id is not null then
      select c.experiment_id, c.max_cards
      into v_container_experiment_id, v_max_cards
      from public.containers as c
      where c.id = new.container_id;

      if not found or v_container_experiment_id <> v_experiment_id then
        raise exception using errcode = '23514', message = 'Container does not belong to the session experiment.';
      end if;

      if v_max_cards is not null then
        select count(*)
        into v_used
        from public.placements as p
        join public.cards as placed_card on placed_card.id = p.card_id
        where p.session_id = new.session_id
          and p.container_id = new.container_id
          and placed_card.set_id is not distinct from v_card_set_id
          and p.card_id <> new.card_id;

        if v_used >= v_max_cards then
          raise exception using errcode = '23514', message = 'Container capacity exceeded for this card set.';
        end if;
      end if;
    end if;
  elsif v_exercise_type = 'free_canvas' then
    if new.container_id is not null or new.rank is not null then
      raise exception using errcode = '23514', message = 'Canvas placements cannot include a container or rank.';
    end if;

    if (new.x is null) <> (new.y is null) then
      raise exception using errcode = '23514', message = 'Canvas coordinates must both be set or both be null.';
    end if;
  end if;

  return new;
end;
$$;

create trigger placements_validate
before insert or update on public.placements
for each row execute function public.validate_placement();

create function public.is_researcher()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'researcher';
$$;

alter table public.experiments enable row level security;
alter table public.card_sets enable row level security;
alter table public.cards enable row level security;
alter table public.containers enable row level security;
alter table public.sessions enable row level security;
alter table public.placements enable row level security;

create policy researcher_all_experiments on public.experiments
  for all to authenticated
  using ((select public.is_researcher()))
  with check ((select public.is_researcher()));
create policy researcher_all_card_sets on public.card_sets
  for all to authenticated
  using ((select public.is_researcher()))
  with check ((select public.is_researcher()));
create policy researcher_all_cards on public.cards
  for all to authenticated
  using ((select public.is_researcher()))
  with check ((select public.is_researcher()));
create policy researcher_all_containers on public.containers
  for all to authenticated
  using ((select public.is_researcher()))
  with check ((select public.is_researcher()));
create policy researcher_all_sessions on public.sessions
  for all to authenticated
  using ((select public.is_researcher()))
  with check ((select public.is_researcher()));
create policy researcher_all_placements on public.placements
  for all to authenticated
  using ((select public.is_researcher()))
  with check ((select public.is_researcher()));

revoke all on table public.experiments from public, anon, authenticated;
revoke all on table public.card_sets from public, anon, authenticated;
revoke all on table public.cards from public, anon, authenticated;
revoke all on table public.containers from public, anon, authenticated;
revoke all on table public.sessions from public, anon, authenticated;
revoke all on table public.placements from public, anon, authenticated;

grant select, insert, update, delete on table public.experiments to authenticated;
grant select, insert, update, delete on table public.card_sets to authenticated;
grant select, insert, update, delete on table public.cards to authenticated;
grant select, insert, update, delete on table public.containers to authenticated;
grant select, insert, update, delete on table public.sessions to authenticated;
grant select, insert, update, delete on table public.placements to authenticated;

revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.touch_parent_experiment() from public, anon, authenticated;
revoke all on function public.validate_placement() from public, anon, authenticated;
revoke all on function public.is_researcher() from public, anon;
grant execute on function public.is_researcher() to authenticated;

create function public.get_participant_experiment(p_experiment_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_experiment public.experiments%rowtype;
begin
  select * into v_experiment
  from public.experiments
  where id = p_experiment_id
    and status in ('open', 'closed');

  if not found then
    raise exception using errcode = 'P0002', message = 'Published experiment not found.';
  end if;

  return jsonb_build_object(
    'experiment', to_jsonb(v_experiment),
    'cardSets', coalesce((
      select jsonb_agg(to_jsonb(cs) order by cs."order", cs.id)
      from public.card_sets as cs
      where cs.experiment_id = p_experiment_id
    ), '[]'::jsonb),
    'cards', coalesce((
      select jsonb_agg(to_jsonb(c) order by c."order", c.id)
      from public.cards as c
      where c.experiment_id = p_experiment_id
    ), '[]'::jsonb),
    'containers', coalesce((
      select jsonb_agg(to_jsonb(c) order by c."order", c.id)
      from public.containers as c
      where c.experiment_id = p_experiment_id
    ), '[]'::jsonb)
  );
end;
$$;

create function public.open_participant_session(
  p_experiment_id text,
  p_email text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_session public.sessions%rowtype;
  v_is_new boolean;
  v_experiment_status text;
begin
  if length(v_email) not between 3 and 320
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception using errcode = '22023', message = 'A valid email address is required.';
  end if;

  select status into v_experiment_status
  from public.experiments
  where id = p_experiment_id and status in ('open', 'closed');

  if not found then
    raise exception using errcode = 'P0002', message = 'Published experiment not found.';
  end if;

  select * into v_session
  from public.sessions
  where experiment_id = p_experiment_id and email = v_email;
  v_is_new := not found;

  if v_experiment_status = 'closed' then
    if v_is_new or v_session.status <> 'completed' then
      raise exception using errcode = '55000', message = 'Experiment is closed.';
    end if;

    return jsonb_build_object(
      'session', to_jsonb(v_session),
      'placements', coalesce((
        select jsonb_agg(to_jsonb(p) order by p.updated_at, p.id)
        from public.placements as p
        where p.session_id = v_session.id
      ), '[]'::jsonb),
      'is_new', false
    );
  end if;

  if v_is_new then
    insert into public.sessions (id, experiment_id, email)
    values (gen_random_uuid()::text, p_experiment_id, v_email)
    on conflict (experiment_id, email) do update
      set email = excluded.email
    returning * into v_session;

  end if;

  return jsonb_build_object(
    'session', to_jsonb(v_session),
    'placements', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.updated_at, p.id)
      from public.placements as p
      where p.session_id = v_session.id
    ), '[]'::jsonb),
    'is_new', v_is_new
  );
end;
$$;

create function public.save_participant_progress(
  p_session_id text,
  p_email text,
  p_placements jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_session public.sessions%rowtype;
  v_item jsonb;
  v_card_id text;
  v_container_id text;
  v_rank integer;
  v_x double precision;
  v_y double precision;
begin
  if jsonb_typeof(p_placements) <> 'array' then
    raise exception using errcode = '22023', message = 'Placements must be a JSON array.';
  end if;

  select s.* into v_session
  from public.sessions as s
  join public.experiments as e on e.id = s.experiment_id
  where s.id = p_session_id
    and s.email = v_email
    and s.status in ('pending', 'in_progress')
    and e.status = 'open'
  for update of s;

  if not found then
    raise exception using errcode = 'P0002', message = 'Editable participant session not found.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_placements) as item(value)
    where jsonb_typeof(item.value) <> 'object'
       or nullif(item.value ->> 'card_id', '') is null
  ) then
    raise exception using errcode = '22023', message = 'Each placement must be an object with a card_id.';
  end if;

  if exists (
    select 1
    from (
      select item.value ->> 'card_id' as card_id, count(*)
      from jsonb_array_elements(p_placements) as item(value)
      group by item.value ->> 'card_id'
      having count(*) > 1
    ) as duplicates
  ) then
    raise exception using errcode = '22023', message = 'A save cannot contain duplicate card IDs.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_placements) as item(value)
    left join public.cards as c on c.id = item.value ->> 'card_id'
    where c.id is null or c.experiment_id <> v_session.experiment_id
  ) then
    raise exception using errcode = '23514', message = 'A card does not belong to the session experiment.';
  end if;

  -- Treat the submitted cards as a patch: remove their previous values first,
  -- then recreate only meaningful placements. This permits atomic moves and
  -- preserves cards from other sets that were not included in this autosave.
  delete from public.placements as p
  where p.session_id = v_session.id
    and p.card_id in (
      select item.value ->> 'card_id'
      from jsonb_array_elements(p_placements) as item(value)
    );

  for v_item in select value from jsonb_array_elements(p_placements)
  loop
    v_card_id := v_item ->> 'card_id';
    v_container_id := nullif(v_item ->> 'container_id', '');

    begin
      v_rank := case when v_item ? 'rank' and v_item -> 'rank' <> 'null'::jsonb
        then (v_item ->> 'rank')::integer else null end;
      v_x := case when v_item ? 'x' and v_item -> 'x' <> 'null'::jsonb
        then (v_item ->> 'x')::double precision else null end;
      v_y := case when v_item ? 'y' and v_item -> 'y' <> 'null'::jsonb
        then (v_item ->> 'y')::double precision else null end;
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception using errcode = '22023', message = 'Placement rank or coordinates are malformed.';
    end;

    -- An all-null position means the card is unplaced; absence is canonical.
    if v_container_id is null and v_rank is null and v_x is null and v_y is null then
      continue;
    end if;

    insert into public.placements (
      id, session_id, card_id, container_id, rank, x, y
    ) values (
      coalesce(nullif(v_item ->> 'id', ''), gen_random_uuid()::text),
      v_session.id,
      v_card_id,
      v_container_id,
      v_rank,
      v_x,
      v_y
    );
  end loop;

  update public.sessions
  set status = 'in_progress',
      started_at = coalesce(started_at, now()),
      completed_at = null
  where id = v_session.id
  returning * into v_session;

  return jsonb_build_object(
    'session', to_jsonb(v_session),
    'placements', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.updated_at, p.id)
      from public.placements as p
      where p.session_id = v_session.id
    ), '[]'::jsonb)
  );
end;
$$;

create function public.restart_participant_session(
  p_session_id text,
  p_email text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_session public.sessions%rowtype;
begin
  select s.* into v_session
  from public.sessions as s
  join public.experiments as e on e.id = s.experiment_id
  where s.id = p_session_id
    and s.email = v_email
    and e.status = 'open'
  for update of s;

  if not found then
    raise exception using errcode = 'P0002', message = 'Restartable participant session not found.';
  end if;

  delete from public.placements where session_id = v_session.id;

  update public.sessions
  set status = 'in_progress',
      started_at = now(),
      completed_at = null
  where id = v_session.id
  returning * into v_session;

  return jsonb_build_object(
    'session', to_jsonb(v_session),
    'placements', '[]'::jsonb
  );
end;
$$;

create function public.complete_participant_session(
  p_session_id text,
  p_email text,
  p_placements jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  v_session public.sessions%rowtype;
  v_card_count integer;
  v_placement_count integer;
begin
  perform public.save_participant_progress(p_session_id, v_email, p_placements);

  select s.* into v_session
  from public.sessions as s
  where s.id = p_session_id and s.email = v_email
  for update;

  select count(*) into v_card_count
  from public.cards as c
  where c.experiment_id = v_session.experiment_id;

  select count(*) into v_placement_count
  from public.placements as p
  join public.cards as c on c.id = p.card_id
  where p.session_id = v_session.id
    and c.experiment_id = v_session.experiment_id
    and (
      (p.container_id is not null and p.rank is not null)
      or (p.x is not null and p.y is not null)
    );

  if v_card_count = 0 or v_placement_count <> v_card_count then
    raise exception using errcode = '23514', message = 'Every card must be placed before completing the session.';
  end if;

  update public.sessions
  set status = 'completed', completed_at = now()
  where id = v_session.id
  returning * into v_session;

  return jsonb_build_object(
    'session', to_jsonb(v_session),
    'placements', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.updated_at, p.id)
      from public.placements as p
      where p.session_id = v_session.id
    ), '[]'::jsonb)
  );
end;
$$;

create function public.reset_experiment_responses(p_experiment_id text)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_deleted bigint;
begin
  if not (select public.is_researcher()) then
    raise exception using errcode = '42501', message = 'Researcher access is required.';
  end if;

  if not exists (select 1 from public.experiments where id = p_experiment_id) then
    raise exception using errcode = 'P0002', message = 'Experiment not found.';
  end if;

  delete from public.sessions where experiment_id = p_experiment_id;
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.get_participant_experiment(text) from public, anon, authenticated;
revoke all on function public.open_participant_session(text, text) from public, anon, authenticated;
revoke all on function public.save_participant_progress(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.restart_participant_session(text, text) from public, anon, authenticated;
revoke all on function public.complete_participant_session(text, text, jsonb) from public, anon, authenticated;
revoke all on function public.reset_experiment_responses(text) from public, anon, authenticated;

grant execute on function public.get_participant_experiment(text) to anon, authenticated;
grant execute on function public.open_participant_session(text, text) to anon, authenticated;
grant execute on function public.save_participant_progress(text, text, jsonb) to anon, authenticated;
grant execute on function public.restart_participant_session(text, text) to anon, authenticated;
grant execute on function public.complete_participant_session(text, text, jsonb) to anon, authenticated;
grant execute on function public.reset_experiment_responses(text) to authenticated;
