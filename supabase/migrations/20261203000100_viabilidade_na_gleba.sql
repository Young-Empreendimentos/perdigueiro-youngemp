-- Viabilidade na gleba (pedido de Eduardo em 03/12/2026): estudos de viabilidade financeira feitos dentro do
-- Perdigueiro, para decidir se a Young fecha ou não uma área. Várias viabilidades por gleba, cada uma com nome, e no
-- máximo uma marcada como principal. Cada viabilidade pode ter pesquisas de mercado vinculadas.
--
-- O cálculo é o do sistema de Viabilidade de empreendimentos (o motor é copiado de lá) e as premissas ficam no MESMO
-- formato de lá (tipo Premissas, igual a viabilidade.versao.premissas), para uma viabilidade daqui poder ser importada
-- lá depois. Aqui não há versão fechada nem controle previsto × realizado.
--
-- Os critérios de investimento e a taxa de desconto NÃO são gravados aqui: o Perdigueiro lê viabilidade.criterio e
-- viabilidade.parametros, que continuam sendo alterados só no sistema de Viabilidade. Esta migração não toca no
-- schema viabilidade.
--
-- Acesso: membro ativo do Perdigueiro (public.perdigueiro_esta_autorizado()) lê, cadastra, altera e exclui, pelo app
-- do Perdigueiro no navegador (authenticated). Nada para `anon`. RLS ligado na mesma migração.
-- Carga: duas tabelas pequenas (dezenas de linhas), sem job, sem cron, sem sync.
-- Só cria objetos novos; não altera tabela, policy nem GRANT existente.
--
-- Ensaiada no banco em 03/12/2026 dentro de uma transação desfeita ao final (18 casos: membro, logado que não é
-- membro e anônimo; principal única; datas; vínculo; labels), sem gravar nada. Aplicada em 07/12/2026, com o OK de Eduardo
-- (registrada no banco como 20261207164229_viabilidade_na_gleba) e conferida depois: RLS, políticas, concessões, labels
-- e leitura como membro, como logado que não é membro e como anônimo.

-- ── Viabilidade ──────────────────────────────────────────────────────────────────────────────────────────

create table perdigueiro.viabilidade (
  id uuid primary key default gen_random_uuid(),
  gleba_id uuid not null references perdigueiro.glebas (id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 120),
  principal boolean not null default false,
  premissas jsonb not null check (jsonb_typeof(premissas) = 'object'),
  checklist jsonb not null default '{}'::jsonb check (jsonb_typeof(checklist) = 'object'),
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid() references auth.users (id),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid() references auth.users (id)
);
comment on table perdigueiro.viabilidade is 'Perdigueiro · um estudo de viabilidade financeira de uma gleba (tela Viabilidades): as premissas de produto, preço, obra, terrenista e cenários de venda, de onde saem margem, exposição, payback, VPL e TIR. Várias por gleba; no máximo uma é a principal. Membros do Perdigueiro gravam e leem. Os critérios de investimento e a taxa de desconto não ficam aqui: são lidos de viabilidade.criterio e viabilidade.parametros.';
comment on column perdigueiro.viabilidade.id is 'Identificador da viabilidade.';
comment on column perdigueiro.viabilidade.gleba_id is 'Gleba (perdigueiro.glebas) a que a viabilidade pertence. Apagar a gleba apaga as viabilidades dela.';
comment on column perdigueiro.viabilidade.nome is 'Nome que distingue esta viabilidade das outras da mesma gleba (por exemplo, "Loteamento aberto, permuta de 30%"). De 1 a 120 caracteres.';
comment on column perdigueiro.viabilidade.principal is 'Verdadeiro na viabilidade principal da gleba, a que aparece no detalhe da gleba. No máximo uma por gleba (índice único); marcar uma desmarca a anterior (gatilho viabilidade_uma_principal).';
comment on column perdigueiro.viabilidade.premissas is 'Premissas do cálculo, no formato do tipo Premissas do motor de viabilidade (src/painel-proprietario/motor/tipos.ts, copiado do sistema de Viabilidade de empreendimentos): o mesmo formato de viabilidade.versao.premissas. Percentuais como fração (0,25 = 25%), meses como AAAA-MM, valores em reais de hoje.';
comment on column perdigueiro.viabilidade.checklist is 'Respostas às perguntas de sim ou não dos critérios de investimento (viabilidade.criterio do tipo checklist): chave = id do critério, valor = true (sim) ou false (não). Sem a chave = não respondido. Mesmo formato de viabilidade.versao.checklist.';
comment on column perdigueiro.viabilidade.criado_em is 'Data e hora em que a viabilidade foi criada. Preenchida pelo banco.';
comment on column perdigueiro.viabilidade.criado_por is 'Usuário (auth.users) que criou a viabilidade. Preenchido pelo banco.';
comment on column perdigueiro.viabilidade.atualizado_em is 'Data e hora da última alteração de nome, premissas ou respostas. Preenchida pelo banco. Marcar ou desmarcar como principal não conta.';
comment on column perdigueiro.viabilidade.atualizado_por is 'Usuário (auth.users) que fez a última alteração de nome, premissas ou respostas. Preenchido pelo banco.';

create index viabilidade_por_gleba on perdigueiro.viabilidade (gleba_id);
-- No máximo uma principal por gleba: garantia do banco, valha o que valer a tela.
create unique index viabilidade_uma_principal_por_gleba on perdigueiro.viabilidade (gleba_id) where principal;

-- Quem criou e quem alterou são preenchidos pelo banco (o app não escolhe). A data de alteração só muda quando mudam
-- nome, premissas ou respostas: trocar a principal não "altera" as outras viabilidades da gleba.
create or replace function perdigueiro.viabilidade_marca_alteracao() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  if tg_op = 'INSERT' then
    if current_user in ('authenticated', 'anon') then
      new.criado_em := now();
      new.criado_por := auth.uid();
    end if;
    new.atualizado_em := new.criado_em;
    new.atualizado_por := new.criado_por;
    return new;
  end if;
  if current_user in ('authenticated', 'anon') then
    new.criado_em := old.criado_em;
    new.criado_por := old.criado_por;
    new.gleba_id := old.gleba_id;  -- viabilidade não muda de gleba
  end if;
  if new.nome is distinct from old.nome or new.premissas is distinct from old.premissas or new.checklist is distinct from old.checklist then
    new.atualizado_em := now();
    new.atualizado_por := auth.uid();
  else
    new.atualizado_em := old.atualizado_em;
    new.atualizado_por := old.atualizado_por;
  end if;
  return new;
end $fn$;
create trigger viabilidade_marca_alteracao before insert or update on perdigueiro.viabilidade
  for each row execute function perdigueiro.viabilidade_marca_alteracao();

-- Marcar uma viabilidade como principal desmarca, na mesma operação, a que era a principal da gleba.
-- Roda com a permissão de quem grava (sem security definer): a RLS vale também para a linha desmarcada.
create or replace function perdigueiro.viabilidade_uma_principal() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  update perdigueiro.viabilidade set principal = false
  where gleba_id = new.gleba_id and principal and id <> new.id;
  return new;
end $fn$;
create trigger viabilidade_uma_principal_ao_criar before insert on perdigueiro.viabilidade
  for each row when (new.principal) execute function perdigueiro.viabilidade_uma_principal();
create trigger viabilidade_uma_principal_ao_marcar before update of principal on perdigueiro.viabilidade
  for each row when (new.principal and not old.principal) execute function perdigueiro.viabilidade_uma_principal();

comment on function perdigueiro.viabilidade_marca_alteracao() is 'Perdigueiro · gatilho de perdigueiro.viabilidade: preenche quem criou e quem alterou, impede a troca de gleba e só muda a data de alteração quando mudam nome, premissas ou respostas.';
comment on function perdigueiro.viabilidade_uma_principal() is 'Perdigueiro · gatilho de perdigueiro.viabilidade: ao marcar uma viabilidade como principal, desmarca a que era a principal da mesma gleba.';

-- ── Vínculo viabilidade × pesquisa de mercado ────────────────────────────────────────────────────────────

create table perdigueiro.viabilidade_pesquisa (
  viabilidade_id uuid not null references perdigueiro.viabilidade (id) on delete cascade,
  pesquisa_id uuid not null references perdigueiro.pesquisas_mercado (id) on delete cascade,
  vinculada_em timestamptz not null default now(),
  vinculada_por uuid default auth.uid() references auth.users (id),
  primary key (viabilidade_id, pesquisa_id)
);
comment on table perdigueiro.viabilidade_pesquisa is 'Perdigueiro · uma pesquisa de mercado vinculada a uma viabilidade: os terrenos dela entram no resumo de preço por m² que serve de referência ao preço de venda da viabilidade. Membros do Perdigueiro vinculam e desvinculam no editor da viabilidade. A pesquisa em si não é copiada nem alterada.';
comment on column perdigueiro.viabilidade_pesquisa.viabilidade_id is 'Viabilidade (perdigueiro.viabilidade). Apagar a viabilidade apaga o vínculo.';
comment on column perdigueiro.viabilidade_pesquisa.pesquisa_id is 'Pesquisa de mercado (perdigueiro.pesquisas_mercado) vinculada. Apagar a pesquisa apaga o vínculo.';
comment on column perdigueiro.viabilidade_pesquisa.vinculada_em is 'Data e hora em que a pesquisa foi vinculada.';
comment on column perdigueiro.viabilidade_pesquisa.vinculada_por is 'Usuário (auth.users) que vinculou a pesquisa.';
create index viabilidade_pesquisa_por_pesquisa on perdigueiro.viabilidade_pesquisa (pesquisa_id);

-- ── Acesso ───────────────────────────────────────────────────────────────────────────────────────────────

alter table perdigueiro.viabilidade enable row level security;
alter table perdigueiro.viabilidade_pesquisa enable row level security;

create policy membros_leem on perdigueiro.viabilidade for select to authenticated using (public.perdigueiro_esta_autorizado());
create policy membros_criam on perdigueiro.viabilidade for insert to authenticated with check (public.perdigueiro_esta_autorizado());
create policy membros_alteram on perdigueiro.viabilidade for update to authenticated using (public.perdigueiro_esta_autorizado()) with check (public.perdigueiro_esta_autorizado());
create policy membros_excluem on perdigueiro.viabilidade for delete to authenticated using (public.perdigueiro_esta_autorizado());

create policy membros_leem on perdigueiro.viabilidade_pesquisa for select to authenticated using (public.perdigueiro_esta_autorizado());
create policy membros_vinculam on perdigueiro.viabilidade_pesquisa for insert to authenticated with check (public.perdigueiro_esta_autorizado());
create policy membros_desvinculam on perdigueiro.viabilidade_pesquisa for delete to authenticated using (public.perdigueiro_esta_autorizado());

-- O schema perdigueiro concede tudo a anon por padrão nas tabelas novas: aqui se tira, e fica só o que o app usa.
revoke all on perdigueiro.viabilidade, perdigueiro.viabilidade_pesquisa from public, anon, authenticated;
grant select, insert, update, delete on perdigueiro.viabilidade to authenticated;
grant select, insert, delete on perdigueiro.viabilidade_pesquisa to authenticated;
grant select, insert, update, delete on perdigueiro.viabilidade, perdigueiro.viabilidade_pesquisa to service_role;
revoke execute on function perdigueiro.viabilidade_marca_alteracao(), perdigueiro.viabilidade_uma_principal() from public, anon, authenticated;
