create table if not exists public.nascimentos_tartarugas (
  id bigint generated always as identity primary key,
  especie text not null,
  base_tamar text not null,
  quantidade_filhotes integer not null check (quantidade_filhotes > 0),
  ninhos_monitorados integer not null default 1 check (ninhos_monitorados > 0),
  data_nascimento date not null default current_date,
  observacoes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_nascimentos_tartarugas_data
  on public.nascimentos_tartarugas (data_nascimento desc, id desc);

alter table public.nascimentos_tartarugas enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.nascimentos_tartarugas to anon, authenticated;

drop policy if exists "Permitir leitura publica de nascimentos" on public.nascimentos_tartarugas;
create policy "Permitir leitura publica de nascimentos"
  on public.nascimentos_tartarugas
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Permitir cadastro publico de nascimentos" on public.nascimentos_tartarugas;
create policy "Permitir cadastro publico de nascimentos"
  on public.nascimentos_tartarugas
  for insert
  to anon, authenticated
  with check (quantidade_filhotes > 0 and ninhos_monitorados > 0);

insert into public.nascimentos_tartarugas (
  especie,
  base_tamar,
  quantidade_filhotes,
  ninhos_monitorados,
  data_nascimento,
  observacoes
)
select
  dados.especie,
  dados.base_tamar,
  dados.quantidade_filhotes,
  dados.ninhos_monitorados,
  dados.data_nascimento,
  dados.observacoes
from (
  values
    (
      'Tartaruga-cabeçuda (Caretta caretta)',
      'Praia do Forte (BA)',
      124,
      2,
      date '2026-12-10',
      'Soltura realizada ao entardecer com acompanhamento da equipe técnica.'
    ),
    (
      'Tartaruga-oliva (Lepidochelys olivacea)',
      'Pirambu (SE)',
      96,
      1,
      date '2026-12-12',
      'Ninho protegido em área de desova monitorada.'
    ),
    (
      'Tartaruga-verde (Chelonia mydas)',
      'Fernando de Noronha (PE)',
      112,
      2,
      date '2026-12-14',
      'Alta taxa de eclosão registrada na Praia do Leão.'
    )
) as dados(especie, base_tamar, quantidade_filhotes, ninhos_monitorados, data_nascimento, observacoes)
where not exists (select 1 from public.nascimentos_tartarugas);
