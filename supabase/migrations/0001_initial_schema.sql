-- Cambridge YLE Classroom Web App — Production Supabase PostgreSQL Schema + Complete RLS
-- Mirrors the 12-table Single Source of Truth ERD (TC1–TC4)

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  role text not null check (role in ('teacher', 'ta')),
  full_name text not null,
  settings jsonb not null default '{
    "quickTags": [
      "Phát âm tốt",
      "Tích cực giơ tay",
      "Cần ôn từ vựng Unit này",
      "Viết cẩn thận",
      "Nghe rất tập trung",
      "Tự tin giao tiếp",
      "Hoàn thành tốt bài về nhà",
      "Cần tập trung hơn"
    ],
    "bankBin": "970436",
    "bankName": "Vietcombank",
    "accountNo": "1029384756",
    "accountName": "NGUYEN THI LAN",
    "defaultBillingMode": "monthly",
    "defaultPackSize": 8
  }'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references public.profiles(id),
  name text not null,
  slug text unique not null,
  yle_level text not null check (yle_level in ('starters', 'movers', 'flyers')),
  billing_mode text not null default 'monthly' check (billing_mode in ('monthly', 'session_pack')),
  pack_size int not null default 8,
  fee_per_session int not null default 150000,
  schedule_text text not null,
  planned_units int not null default 15,
  completed_units int not null default 0,
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references public.classes(id) on delete set null,
  full_name text not null,
  english_name text not null,
  grade int not null default 3 check (grade between 1 and 6),
  yle_level text not null check (yle_level in ('starters', 'movers', 'flyers')),
  avatar_id text not null default 'fox',
  pin_hash text not null,
  parent_token text unique not null,
  parent_name text not null,
  parent_phone text not null,
  personality_note text not null default '',
  total_stars int not null default 0,
  makeup_credits int not null default 0,
  pack_remaining int not null default 8,
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.yle_units (
  id uuid primary key default gen_random_uuid(),
  yle_level text not null check (yle_level in ('starters', 'movers', 'flyers')),
  unit_number int not null,
  title text not null,
  topic text not null,
  grammar_focus text not null,
  objectives text not null default '',
  created_at timestamptz not null default now(),
  unique (yle_level, unit_number)
);

create table if not exists public.vocab_items (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.yle_units(id) on delete cascade,
  word text not null,
  ipa text not null,
  meaning_vi text not null,
  example_sentence text not null,
  illustration_key text not null default 'star',
  audio_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  unit_id uuid references public.yle_units(id) on delete set null,
  session_date date not null,
  session_type text not null default 'regular' check (session_type in ('regular', 'makeup', 'holiday')),
  homework_assigned boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (class_id, session_date, session_type)
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status text not null default 'present' check (status in ('present', 'excused', 'unexcused', 'makeup', 'paused')),
  quick_tags text[] not null default '{}',
  custom_note text not null default '',
  session_stars int not null default 0,
  updated_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create table if not exists public.tuition_invoices (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  billing_period text not null,
  billing_mode text not null check (billing_mode in ('monthly', 'session_pack')),
  billable_sessions int not null default 0,
  excused_sessions int not null default 0,
  fee_per_session int not null default 150000,
  base_amount int not null default 0,
  adjustment_amount int not null default 0,
  adjustment_reason text not null default '',
  final_amount int not null default 0,
  status text not null default 'draft' check (status in ('draft', 'sent', 'pending_verify', 'paid')),
  due_date date not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (student_id, billing_period)
);

create table if not exists public.practice_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  unit_id uuid not null references public.yle_units(id) on delete cascade,
  game_type text not null check (game_type in ('flashcard', 'listen_tap', 'word_builder', 'read_match')),
  score_percent int not null check (score_percent between 0 and 100),
  missed_words text[] not null default '{}',
  stars_earned int not null default 0,
  completed_at timestamptz not null default now()
);

create table if not exists public.mock_exam_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  yle_level text not null check (yle_level in ('starters', 'movers', 'flyers')),
  exam_title text not null,
  exam_date date not null,
  listening_score int not null default 0,
  rw_score int not null default 0,
  listening_shields int not null check (listening_shields between 1 and 5),
  rw_shields int not null check (rw_shields between 1 and 5),
  speaking_shields int not null check (speaking_shields between 1 and 5),
  teacher_summary text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.speaking_submissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  unit_id uuid not null references public.yle_units(id) on delete cascade,
  prompt_text text not null,
  audio_data_url text,
  duration_seconds int not null default 0,
  teacher_stars int,
  teacher_feedback text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.parent_views (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  viewed_at timestamptz not null default now()
);

-- Secondary performance indexes
create index if not exists idx_pg_students_class on public.students(class_id, status);
create index if not exists idx_pg_sessions_date on public.sessions(session_date, class_id);
create index if not exists idx_pg_attendance_student on public.attendance_records(student_id);
create index if not exists idx_pg_tuition_student on public.tuition_invoices(student_id, billing_period);
create index if not exists idx_pg_practice_student on public.practice_logs(student_id, completed_at);
create index if not exists idx_pg_exams_student on public.mock_exam_results(student_id, exam_date);
create index if not exists idx_pg_parent_views on public.parent_views(student_id, viewed_at);

-- ================= COMPLETE ROW LEVEL SECURITY (ALL 12 TABLES) =================
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.tuition_invoices enable row level security;
alter table public.yle_units enable row level security;
alter table public.vocab_items enable row level security;
alter table public.practice_logs enable row level security;
alter table public.mock_exam_results enable row level security;
alter table public.speaking_submissions enable row level security;
alter table public.parent_views enable row level security;

create or replace function public.current_staff_role()
returns text language sql stable security definer
set search_path = public, pg_temp as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles: users read own profile; teacher manages staff profiles
create policy "profiles_self_read" on public.profiles
  for select using (id = auth.uid() or public.current_staff_role() = 'teacher');
create policy "profiles_teacher_write" on public.profiles
  for all using (public.current_staff_role() = 'teacher');

-- Teacher-ONLY tables (TA strictly denied at DB layer)
create policy "tuition_teacher_only" on public.tuition_invoices
  for all using (public.current_staff_role() = 'teacher');
create policy "parent_views_teacher_only" on public.parent_views
  for all using (public.current_staff_role() = 'teacher');

-- Classes & Students: Teacher full access; TA read-only
create policy "classes_staff_read" on public.classes
  for select using (public.current_staff_role() in ('teacher', 'ta'));
create policy "classes_teacher_write" on public.classes
  for all using (public.current_staff_role() = 'teacher');

create policy "students_staff_read" on public.students
  for select using (public.current_staff_role() in ('teacher', 'ta'));
create policy "students_teacher_write" on public.students
  for all using (public.current_staff_role() = 'teacher');

-- Classroom operations: Teacher & TA can read/write sessions, attendance, exams, speaking
create policy "sessions_staff_all" on public.sessions
  for all using (public.current_staff_role() in ('teacher', 'ta'));
create policy "attendance_staff_all" on public.attendance_records
  for all using (public.current_staff_role() in ('teacher', 'ta'));
create policy "exams_staff_all" on public.mock_exam_results
  for all using (public.current_staff_role() in ('teacher', 'ta'));
create policy "speaking_staff_all" on public.speaking_submissions
  for all using (public.current_staff_role() in ('teacher', 'ta'));

-- Curriculum & Practice Logs: Teacher writes, TA reads
create policy "units_staff_read" on public.yle_units
  for select using (public.current_staff_role() in ('teacher', 'ta'));
create policy "units_teacher_write" on public.yle_units
  for all using (public.current_staff_role() = 'teacher');

create policy "vocab_staff_read" on public.vocab_items
  for select using (public.current_staff_role() in ('teacher', 'ta'));
create policy "vocab_teacher_write" on public.vocab_items
  for all using (public.current_staff_role() = 'teacher');

create policy "practice_staff_read" on public.practice_logs
  for select using (public.current_staff_role() in ('teacher', 'ta'));
create policy "practice_teacher_write" on public.practice_logs
  for all using (public.current_staff_role() = 'teacher');
