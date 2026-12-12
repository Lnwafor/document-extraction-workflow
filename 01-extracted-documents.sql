create table if not exists extracted_documents (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  file_name text,
  document_type text,
  document_number text,
  document_date date,
  due_date date,
  supplier_name text,
  supplier_vat_id text,
  customer_name text,
  currency text,
  net_total numeric(12,2),
  vat_rate numeric(5,2),
  vat_amount numeric(12,2),
  gross_total numeric(12,2),
  line_items jsonb,
  status text not null,
  issues jsonb not null default '[]'
);

alter table extracted_documents enable row level security;

create policy "Public can read demo results"
  on extracted_documents for select
  to anon
  using (true);

grant select on table public.extracted_documents to anon;
grant all on table public.extracted_documents to service_role;
grant usage, select on sequence public.extracted_documents_id_seq to service_role;
