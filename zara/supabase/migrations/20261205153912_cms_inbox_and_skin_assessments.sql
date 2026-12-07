create table if not exists public.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  goal text not null default '',
  concerns text not null default '',
  status text not null default 'new' check (status in ('new', 'in_progress', 'replied', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consultation_request_name_len check (char_length(name) between 2 and 80),
  constraint consultation_request_email_len check (char_length(email) between 3 and 254),
  constraint consultation_request_concerns_len check (char_length(concerns) <= 800)
);
create index if not exists consultation_requests_created_idx on public.consultation_requests (created_at desc);
create index if not exists consultation_requests_status_idx on public.consultation_requests (status, created_at desc);

create table if not exists public.consultation_replies (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultation_requests(id) on delete cascade,
  admin_email text not null,
  message text not null,
  delivery_status text not null default 'sent' check (delivery_status in ('sent', 'failed')),
  created_at timestamptz not null default now(),
  constraint consultation_reply_message_len check (char_length(message) between 1 and 12000)
);
create index if not exists consultation_replies_request_idx on public.consultation_replies (consultation_id, created_at asc);

create table if not exists public.skin_assessments (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone_number text not null,
  answers jsonb not null default '{}'::jsonb,
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint skin_assessment_name_len check (char_length(full_name) between 2 and 120),
  constraint skin_assessment_email_len check (char_length(email) between 3 and 254),
  constraint skin_assessment_phone_len check (char_length(phone_number) between 7 and 32),
  constraint skin_assessment_answers_object check (jsonb_typeof(answers) = 'object'),
  constraint skin_assessment_photo_count check (cardinality(photo_paths) <= 3)
);
create index if not exists skin_assessments_created_idx on public.skin_assessments (created_at desc);
create index if not exists skin_assessments_email_idx on public.skin_assessments (lower(email));

alter table public.consultation_requests enable row level security;
alter table public.consultation_replies enable row level security;
alter table public.skin_assessments enable row level security;
revoke all on public.consultation_requests, public.consultation_replies, public.skin_assessments from anon, authenticated;
grant all on public.consultation_requests, public.consultation_replies, public.skin_assessments to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('skin-assessment-photos', 'skin-assessment-photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
