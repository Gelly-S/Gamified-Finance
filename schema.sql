-- Tables
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  coins int default 0,
  created_at timestamp with time zone default now()
);

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  target int not null,
  saved int not null default 0,
  emoji text not null default '🎯',
  created_at timestamp with time zone default now()
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  goal_id uuid references goals(id) on delete cascade not null,
  amount int not null,
  at timestamp with time zone default now()
);

-- RLS
alter table profiles enable row level security;
alter table goals enable row level security;
alter table transactions enable row level security;

create policy "profiles are viewable by owner"
  on profiles for select using (auth.uid() = id);
create policy "profiles insert only self"
  on profiles for insert with check (auth.uid() = id);
create policy "profiles update only self"
  on profiles for update using (auth.uid() = id);

create policy "goals by owner"
  on goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "transactions by owner"
  on transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Trigger to auto-provision profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name) values (new.id, split_part(new.email,'@',1));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function: add saving and grant coins (5% capped 50), reward on goal complete
create or replace function public.add_saving_and_reward(p_goal_id uuid, p_amount int)
returns void
language plpgsql security definer
as $$
declare
  v_user uuid := auth.uid();
  v_goal goals%rowtype;
  v_new_saved int;
  v_reward_coins int;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_goal from goals where id = p_goal_id and user_id = v_user;
  if not found then
    raise exception 'Goal not found';
  end if;

  insert into transactions (user_id, goal_id, amount) values (v_user, p_goal_id, p_amount);
  update goals set saved = saved + p_amount where id = p_goal_id;

  v_reward_coins := LEAST(50, GREATEST(0, (p_amount * 5) / 100));
  update profiles set coins = coins + v_reward_coins where id = v_user;

  select saved into v_new_saved from goals where id = p_goal_id;
  if v_new_saved >= v_goal.target and v_goal.saved < v_goal.target then
    -- goal just completed → bonus 30 coins
    update profiles set coins = coins + 30 where id = v_user;
  end if;
end;
$$;
