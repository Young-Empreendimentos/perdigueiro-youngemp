-- Painel do proprietário (pedido de Eduardo em 01/12/2026): os parâmetros que geram a página enviada ao dono da
-- gleba, aberta por link com senha. O painel fica vinculado a uma proposta (perdigueiro.propostas), no máximo um por
-- proposta, e quem cadastra são os membros do Perdigueiro.
--
-- JÁ APLICADA no banco em 01/12/2026 (migração `painel_do_proprietario_no_perdigueiro`). No banco, a mesma migração
-- também apagou o schema propostas_proprietarios, criado mais cedo no mesmo dia e nunca usado; essa linha não está aqui.
--
-- Acesso: membro ativo do Perdigueiro (public.perdigueiro_esta_autorizado()) lê, cadastra, altera e publica.
-- Nada para `anon`. RLS ligado na mesma migração. O proprietário não lê tabela nenhuma: a página dele chama a
-- Edge Function `proposta-abrir`, que usa a service role para chamar perdigueiro.proposta_painel_abrir.
-- A senha é conferida no servidor; 5 senhas erradas seguidas bloqueiam por 15 minutos.

-- ── Cadastro ─────────────────────────────────────────────────────────────────────────────────────────────

create table perdigueiro.proposta_painel (
  proposta_id uuid primary key references perdigueiro.propostas (id) on delete cascade,
  identificador text not null unique,
  dados jsonb not null,
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid() references auth.users (id),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid() references auth.users (id)
);
comment on table perdigueiro.proposta_painel is 'Perdigueiro · painel do proprietário de uma proposta de parceria: os parâmetros (réguas, cenários de venda, deduções, cronograma, pesquisa de mercado) que geram a página enviada ao dono da gleba. No máximo um por proposta. Membros do Perdigueiro gravam e leem, pela tela da proposta. O proprietário nunca lê esta tabela.';
comment on column perdigueiro.proposta_painel.proposta_id is 'Proposta do Perdigueiro (perdigueiro.propostas) a que o painel pertence. Apagar a proposta apaga o painel.';
comment on column perdigueiro.proposta_painel.identificador is 'Identificador que vai no link enviado ao proprietário (não é a senha). Único.';
comment on column perdigueiro.proposta_painel.dados is 'Parâmetros do painel, no formato do tipo Proposta do repositório propostas-proprietarios (src/proposta/tipos.ts): negócio, réguas, cenários, deduções, cronograma, pesquisa de mercado, custo base interno e notas internas. Traz nome do proprietário e contato de quem assina. [PII]';
comment on column perdigueiro.proposta_painel.criado_em is 'Data e hora em que o painel foi criado.';
comment on column perdigueiro.proposta_painel.criado_por is 'Usuário (auth.users) que criou o painel.';
comment on column perdigueiro.proposta_painel.atualizado_em is 'Data e hora da última alteração. Preenchida pelo banco.';
comment on column perdigueiro.proposta_painel.atualizado_por is 'Usuário (auth.users) que fez a última alteração. Preenchido pelo banco.';

create table perdigueiro.proposta_painel_institucional (
  id boolean primary key default true check (id),  -- linha única
  dados jsonb not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid() references auth.users (id)
);
comment on table perdigueiro.proposta_painel_institucional is 'Perdigueiro · conteúdo institucional da seção "Quem somos" da página do proprietário (linha única): texto, indicadores, vendas no lançamento e empreendimentos. Membros do Perdigueiro gravam; entra em cada painel no momento da publicação. Sem linha, vale o padrão do código.';
comment on column perdigueiro.proposta_painel_institucional.id is 'Sempre verdadeiro: garante que a tabela tenha uma linha só.';
comment on column perdigueiro.proposta_painel_institucional.dados is 'Conteúdo institucional, no formato do tipo Institucional do repositório propostas-proprietarios (src/proposta/tipos.ts).';
comment on column perdigueiro.proposta_painel_institucional.atualizado_em is 'Data e hora da última alteração. Preenchida pelo banco.';
comment on column perdigueiro.proposta_painel_institucional.atualizado_por is 'Usuário (auth.users) que fez a última alteração. Preenchido pelo banco.';

create or replace function perdigueiro.proposta_painel_marca_alteracao() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  return new;
end $$;
create trigger proposta_painel_marca_alteracao before update on perdigueiro.proposta_painel
  for each row execute function perdigueiro.proposta_painel_marca_alteracao();
create trigger proposta_painel_institucional_marca_alteracao before update on perdigueiro.proposta_painel_institucional
  for each row execute function perdigueiro.proposta_painel_marca_alteracao();

-- ── Publicação e aberturas ───────────────────────────────────────────────────────────────────────────────

create table perdigueiro.proposta_painel_publicacao (
  identificador text primary key,
  proposta_id uuid not null unique references perdigueiro.proposta_painel (proposta_id) on delete cascade,
  pacote jsonb not null,
  senha_hash text not null,
  validade date,
  publicada_em timestamptz not null default now(),
  publicada_por uuid default auth.uid() references auth.users (id),
  senha_trocada_em timestamptz not null default now(),
  tentativas_erradas integer not null default 0,
  bloqueada_ate timestamptz
);
comment on table perdigueiro.proposta_painel_publicacao is 'Perdigueiro · a versão publicada de um painel do proprietário, que o dono da gleba abre com link e senha (uma linha por painel no ar). Gravada pela função proposta_painel_publicar (membro do Perdigueiro); lida pela função proposta_painel_abrir (Edge Function proposta-abrir, service role). Apagar a linha tira a página do ar.';
comment on column perdigueiro.proposta_painel_publicacao.identificador is 'Identificador que vai no link do proprietário. Igual a proposta_painel.identificador no momento da publicação.';
comment on column perdigueiro.proposta_painel_publicacao.proposta_id is 'Painel (e proposta do Perdigueiro) a que esta publicação pertence.';
comment on column perdigueiro.proposta_painel_publicacao.pacote is 'O que a página do proprietário recebe, no formato do tipo PacoteCliente do repositório propostas-proprietarios (src/proposta/tipos.ts). Não traz dado interno da Young. Traz o nome do proprietário e o contato de quem assina. [PII]';
comment on column perdigueiro.proposta_painel_publicacao.senha_hash is 'Hash bcrypt da senha do link. A senha não é guardada. Os usuários não leem esta coluna (sem GRANT de leitura).';
comment on column perdigueiro.proposta_painel_publicacao.validade is 'Data até a qual o link abre. Depois dela, a função proposta_painel_abrir responde "vencida".';
comment on column perdigueiro.proposta_painel_publicacao.publicada_em is 'Data e hora da última publicação (primeira ou atualização).';
comment on column perdigueiro.proposta_painel_publicacao.publicada_por is 'Usuário (auth.users) que publicou por último.';
comment on column perdigueiro.proposta_painel_publicacao.senha_trocada_em is 'Data e hora em que a senha atual foi definida.';
comment on column perdigueiro.proposta_painel_publicacao.tentativas_erradas is 'Senhas erradas seguidas desde o último acerto ou bloqueio. Com 5, a página fica bloqueada por 15 minutos.';
comment on column perdigueiro.proposta_painel_publicacao.bloqueada_ate is 'Até quando a abertura está bloqueada por excesso de senhas erradas. Vazio = sem bloqueio.';

create table perdigueiro.proposta_painel_abertura (
  id bigint generated always as identity primary key,
  identificador text not null,
  proposta_id uuid references perdigueiro.proposta_painel (proposta_id) on delete cascade,
  quando timestamptz not null default now(),
  resultado text not null check (resultado in ('ok', 'senha_incorreta', 'vencida')),
  aparelho text not null default ''
);
comment on table perdigueiro.proposta_painel_abertura is 'Perdigueiro · registro de cada tentativa de abrir a página do proprietário: é por aqui que a Young sabe quando o dono da gleba abriu a proposta. Gravada só pela função proposta_painel_abrir. Tentativas durante o bloqueio e em link inexistente não são registradas; "vencida" entra no máximo uma vez por hora por painel.';
comment on column perdigueiro.proposta_painel_abertura.id is 'Identificador do registro.';
comment on column perdigueiro.proposta_painel_abertura.identificador is 'Identificador do link usado na tentativa.';
comment on column perdigueiro.proposta_painel_abertura.proposta_id is 'Painel (e proposta do Perdigueiro) aberto.';
comment on column perdigueiro.proposta_painel_abertura.quando is 'Data e hora da tentativa.';
comment on column perdigueiro.proposta_painel_abertura.resultado is 'Resultado da tentativa. Valores: ok (senha certa, página aberta), senha_incorreta, vencida (link fora da validade).';
comment on column perdigueiro.proposta_painel_abertura.aparelho is 'Tipo de aparelho, resumido pela Edge Function a partir do navegador. Valores: celular, tablet, computador ou vazio. Não guarda endereço IP nem a identificação completa do navegador.';
create index proposta_painel_abertura_por_proposta on perdigueiro.proposta_painel_abertura (proposta_id, quando desc);

-- A senha é lida sem diferença de maiúsculas, espaços ou hifens (a mesma regra da página).
create or replace function perdigueiro.proposta_painel_normalizar_senha(p_senha text) returns text
language sql immutable set search_path = '' as $$
  select left(lower(regexp_replace(coalesce(p_senha, ''), '[^a-zA-Z0-9]', '', 'g')), 64);
$$;

-- Publica ou atualiza a página. Com p_senha, define a senha (publicação nova ou troca). Sem p_senha, mantém a atual.
create or replace function perdigueiro.proposta_painel_publicar(p_proposta_id uuid, p_pacote jsonb, p_senha text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_painel perdigueiro.proposta_painel;
  v_senha text := perdigueiro.proposta_painel_normalizar_senha(p_senha);
  v_validade date;
  v_pub perdigueiro.proposta_painel_publicacao;
begin
  if not public.perdigueiro_esta_autorizado() then raise exception 'Sem permissão para publicar.' using errcode = '42501'; end if;
  select * into v_painel from perdigueiro.proposta_painel where proposta_id = p_proposta_id;
  if not found then raise exception 'Painel não encontrado: grave o painel antes de publicar.'; end if;
  if p_pacote is null or p_pacote ->> 'slug' is distinct from v_painel.identificador then
    raise exception 'O pacote não corresponde ao painel.';
  end if;
  if p_senha is not null and length(v_senha) < 8 then raise exception 'A senha precisa ter pelo menos 8 letras ou números.'; end if;
  begin
    v_validade := nullif(p_pacote ->> 'validade', '')::date;
  exception when others then raise exception 'Validade inválida no pacote.';
  end;

  select * into v_pub from perdigueiro.proposta_painel_publicacao where proposta_id = p_proposta_id for update;
  if not found then
    if p_senha is null then raise exception 'Primeira publicação: informe a senha.'; end if;
    insert into perdigueiro.proposta_painel_publicacao (identificador, proposta_id, pacote, senha_hash, validade)
    values (v_painel.identificador, p_proposta_id, p_pacote, extensions.crypt(v_senha, extensions.gen_salt('bf', 10)), v_validade)
    returning * into v_pub;
  else
    update perdigueiro.proposta_painel_publicacao set
      identificador = v_painel.identificador,
      pacote = p_pacote,
      validade = v_validade,
      publicada_em = now(),
      publicada_por = auth.uid(),
      senha_hash = case when p_senha is null then senha_hash else extensions.crypt(v_senha, extensions.gen_salt('bf', 10)) end,
      senha_trocada_em = case when p_senha is null then senha_trocada_em else now() end,
      tentativas_erradas = case when p_senha is null then tentativas_erradas else 0 end,
      bloqueada_ate = case when p_senha is null then bloqueada_ate else null end
    where proposta_id = p_proposta_id
    returning * into v_pub;
  end if;
  return jsonb_build_object('identificador', v_pub.identificador, 'publicada_em', v_pub.publicada_em, 'validade', v_pub.validade);
end $$;

-- Situação do link, sem a senha: existe? está na validade? Só a Edge Function chama.
create or replace function perdigueiro.proposta_painel_situacao(p_identificador text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select case when p.validade is not null and p.validade < (now() at time zone 'America/Sao_Paulo')::date
                 then jsonb_build_object('estado', 'vencida', 'validade', p.validade)
                 else jsonb_build_object('estado', 'ok') end
       from perdigueiro.proposta_painel_publicacao p where p.identificador = p_identificador),
    jsonb_build_object('estado', 'nao_encontrada'));
$$;

-- Abre a página: confere validade, bloqueio e senha; registra; devolve o pacote. Só a Edge Function chama.
create or replace function perdigueiro.proposta_painel_abrir(p_identificador text, p_senha text, p_aparelho text default '')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_pub perdigueiro.proposta_painel_publicacao;
  v_aparelho text := case when p_aparelho in ('celular', 'tablet', 'computador') then p_aparelho else '' end;
  v_erros integer;
begin
  select * into v_pub from perdigueiro.proposta_painel_publicacao where identificador = p_identificador for update;
  if not found then return jsonb_build_object('estado', 'nao_encontrada'); end if;

  if v_pub.validade is not null and v_pub.validade < (now() at time zone 'America/Sao_Paulo')::date then
    if not exists (select 1 from perdigueiro.proposta_painel_abertura a
                    where a.proposta_id = v_pub.proposta_id and a.resultado = 'vencida' and a.quando > now() - interval '1 hour') then
      insert into perdigueiro.proposta_painel_abertura (identificador, proposta_id, resultado, aparelho)
      values (v_pub.identificador, v_pub.proposta_id, 'vencida', v_aparelho);
    end if;
    return jsonb_build_object('estado', 'vencida', 'validade', v_pub.validade);
  end if;

  if v_pub.bloqueada_ate is not null and v_pub.bloqueada_ate > now() then
    return jsonb_build_object('estado', 'bloqueada', 'minutos', ceil(extract(epoch from v_pub.bloqueada_ate - now()) / 60)::int);
  end if;

  if v_pub.senha_hash is distinct from extensions.crypt(perdigueiro.proposta_painel_normalizar_senha(p_senha), v_pub.senha_hash) then
    v_erros := v_pub.tentativas_erradas + 1;
    update perdigueiro.proposta_painel_publicacao set
      tentativas_erradas = case when v_erros >= 5 then 0 else v_erros end,
      bloqueada_ate = case when v_erros >= 5 then now() + interval '15 minutes' else null end
    where identificador = v_pub.identificador;
    insert into perdigueiro.proposta_painel_abertura (identificador, proposta_id, resultado, aparelho)
    values (v_pub.identificador, v_pub.proposta_id, 'senha_incorreta', v_aparelho);
    return jsonb_build_object('estado', 'senha_incorreta', 'restam', greatest(0, 5 - v_erros));
  end if;

  update perdigueiro.proposta_painel_publicacao set tentativas_erradas = 0, bloqueada_ate = null where identificador = v_pub.identificador;
  insert into perdigueiro.proposta_painel_abertura (identificador, proposta_id, resultado, aparelho)
  values (v_pub.identificador, v_pub.proposta_id, 'ok', v_aparelho);
  return jsonb_build_object('estado', 'ok', 'pacote', v_pub.pacote);
end $$;

-- ── RLS e permissões ─────────────────────────────────────────────────────────────────────────────────────

alter table perdigueiro.proposta_painel enable row level security;
alter table perdigueiro.proposta_painel_institucional enable row level security;
alter table perdigueiro.proposta_painel_publicacao enable row level security;
alter table perdigueiro.proposta_painel_abertura enable row level security;

create policy membros_leem on perdigueiro.proposta_painel for select to authenticated using (public.perdigueiro_esta_autorizado());
create policy membros_gravam on perdigueiro.proposta_painel for all to authenticated using (public.perdigueiro_esta_autorizado()) with check (public.perdigueiro_esta_autorizado());
create policy membros_leem on perdigueiro.proposta_painel_institucional for select to authenticated using (public.perdigueiro_esta_autorizado());
create policy membros_gravam on perdigueiro.proposta_painel_institucional for all to authenticated using (public.perdigueiro_esta_autorizado()) with check (public.perdigueiro_esta_autorizado());
create policy membros_leem on perdigueiro.proposta_painel_publicacao for select to authenticated using (public.perdigueiro_esta_autorizado());
create policy membros_tiram_do_ar on perdigueiro.proposta_painel_publicacao for delete to authenticated using (public.perdigueiro_esta_autorizado());
create policy membros_leem on perdigueiro.proposta_painel_abertura for select to authenticated using (public.perdigueiro_esta_autorizado());

revoke all on perdigueiro.proposta_painel, perdigueiro.proposta_painel_institucional, perdigueiro.proposta_painel_publicacao, perdigueiro.proposta_painel_abertura
  from public, anon, authenticated;
grant select, insert, update, delete on perdigueiro.proposta_painel, perdigueiro.proposta_painel_institucional to authenticated, service_role;
-- A publicação é gravada só pela função: o usuário lê (menos o hash da senha e o pacote) e pode apagar (tirar do ar).
grant select (identificador, proposta_id, validade, publicada_em, publicada_por, senha_trocada_em, bloqueada_ate), delete
  on perdigueiro.proposta_painel_publicacao to authenticated;
grant select on perdigueiro.proposta_painel_abertura to authenticated;
grant select, insert, update, delete on perdigueiro.proposta_painel_publicacao, perdigueiro.proposta_painel_abertura to service_role;

revoke execute on function perdigueiro.proposta_painel_marca_alteracao() from public, anon, authenticated;
revoke execute on function perdigueiro.proposta_painel_normalizar_senha(text) from public, anon, authenticated;
revoke execute on function perdigueiro.proposta_painel_publicar(uuid, jsonb, text) from public, anon;
grant execute on function perdigueiro.proposta_painel_publicar(uuid, jsonb, text) to authenticated;
revoke execute on function perdigueiro.proposta_painel_situacao(text) from public, anon, authenticated;
revoke execute on function perdigueiro.proposta_painel_abrir(text, text, text) from public, anon, authenticated;
grant execute on function perdigueiro.proposta_painel_situacao(text), perdigueiro.proposta_painel_abrir(text, text, text) to service_role;
