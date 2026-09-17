create extension if not exists vector;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  session_id text,
  name text not null,
  storage_bucket text not null default 'uploadfiles',
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  is_shared boolean not null default false,
  status text not null default 'pending',
  error_message text,
  char_count integer not null default 0,
  chunk_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index documents_owner_idx on public.documents (owner_id);
create index documents_session_idx on public.documents (session_id);
create index documents_shared_idx on public.documents (is_shared);

create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete cascade,
  session_id text,
  is_shared boolean not null default false,
  chunk_index integer not null,
  content text not null,
  token_estimate integer not null default 0,
  embedding vector(3072) not null,
  created_at timestamptz not null default now()
);

create index document_chunks_document_idx on public.document_chunks (document_id);
create index document_chunks_owner_idx on public.document_chunks (owner_id);
create index document_chunks_session_idx on public.document_chunks (session_id);
create index document_chunks_embedding_idx
  on public.document_chunks using hnsw ((embedding::halfvec(3072)) halfvec_cosine_ops);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT SELECT ON public.documents TO anon;
GRANT ALL ON public.documents TO service_role;

GRANT SELECT, DELETE ON public.document_chunks TO authenticated;
GRANT ALL ON public.document_chunks TO service_role;

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;

create policy "Users can view their own documents"
  on public.documents for select
  to authenticated
  using (owner_id = auth.uid() or is_shared = true);

create policy "Anyone can view shared documents"
  on public.documents for select
  to anon
  using (is_shared = true);

create policy "Users can insert their own documents"
  on public.documents for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "Users can update their own documents"
  on public.documents for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "Users can delete their own documents"
  on public.documents for delete
  to authenticated
  using (owner_id = auth.uid());

create policy "Users can view their own chunks"
  on public.document_chunks for select
  to authenticated
  using (owner_id = auth.uid() or is_shared = true);

create policy "Users can delete their own chunks"
  on public.document_chunks for delete
  to authenticated
  using (owner_id = auth.uid());

create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = public;

create trigger update_documents_updated_at
  before update on public.documents
  for each row execute function public.update_updated_at_column();

create or replace function public.match_document_chunks(
  query_embedding vector(3072),
  match_count int default 6,
  filter_owner_id uuid default null,
  filter_session_id text default null,
  include_shared boolean default true,
  filter_document_id uuid default null
)
returns table (
  id uuid,
  document_id uuid,
  document_name text,
  chunk_index integer,
  content text,
  similarity float
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    c.document_id,
    d.name as document_name,
    c.chunk_index,
    c.content,
    1 - (c.embedding::halfvec(3072) <=> query_embedding::halfvec(3072)) as similarity
  from public.document_chunks c
  join public.documents d on d.id = c.document_id
  where (filter_document_id is null or c.document_id = filter_document_id)
    and (
      (filter_owner_id is not null and c.owner_id = filter_owner_id)
      or (filter_session_id is not null and c.session_id = filter_session_id)
      or (include_shared and c.is_shared)
    )
  order by c.embedding::halfvec(3072) <=> query_embedding::halfvec(3072)
  limit match_count;
$$;

create policy "Anonymous visitors can upload to their own folder"
  on storage.objects for insert
  to anon
  with check (bucket_id = 'uploadfiles' and (storage.foldername(name))[1] = 'anon');

create policy "Anonymous visitors can read the anon folder"
  on storage.objects for select
  to anon
  using (bucket_id = 'uploadfiles' and (storage.foldername(name))[1] = 'anon');