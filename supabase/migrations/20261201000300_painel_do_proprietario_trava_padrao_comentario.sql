-- Painel do proprietário, segundo lote (pedidos de Eduardo em 01/12/2026):
--
-- 1. Publicar FECHA o painel. Com o link na mão do proprietário, os parâmetros não mudam mais: o banco recusa a
--    alteração. Proposta diferente = outra proposta do Perdigueiro, com painel, nome e código próprios. Só
--    administrador do Perdigueiro reabre (função proposta_painel_reabrir) ou exclui um painel fechado.
-- 2. O padrão da Young (textos da página, seções ocultas, "Quem somos", fotos) passa a ser gravado só por
--    administrador. Os membros continuam lendo.
-- 3. Coluna de comentário curto na proposta (perdigueiro.propostas.comentario, até 280 caracteres).
-- 4. Balde público de imagens do padrão (fotos aéreas dos empreendimentos e selo): `proposta-painel`.
--
-- Ensaiada no banco em 01/12/2026 dentro de um bloco desfeito ao final (29 casos: membro, administrador e
-- anônimo), sem gravar nada. Aplicar junto com a publicação do código que a usa.
--
-- Acesso: nada para `anon`. Quem lê e grava é o app do Perdigueiro no navegador (authenticated, membro ativo);
-- conferido nos logs de requisição em 01/12/2026: só o app do Perdigueiro e a Edge Function proposta-abrir usam
-- estas tabelas.

-- ── 1. Trava do painel ───────────────────────────────────────────────────────────────────────────────────

alter table perdigueiro.proposta_painel
  add column fechado_em timestamptz,
  add column fechado_por uuid references auth.users (id);
comment on column perdigueiro.proposta_painel.fechado_em is 'Data e hora em que o painel foi fechado, ao ser publicado para o proprietário. Com valor, os parâmetros (dados) não podem mais ser alterados. Vazio = aberto para edição. Só as funções proposta_painel_publicar e proposta_painel_reabrir mudam esta coluna.';
comment on column perdigueiro.proposta_painel.fechado_por is 'Usuário (auth.users) que publicou e, com isso, fechou o painel. Vazio enquanto o painel está aberto.';
comment on table perdigueiro.proposta_painel is 'Perdigueiro · painel do proprietário de uma proposta de parceria: os parâmetros (réguas, cenários de venda, deduções, cronograma, pesquisa de mercado, seções ocultas e textos alterados) que geram a página enviada ao dono da gleba. No máximo um por proposta. Membros do Perdigueiro gravam e leem, pela tela da proposta, até publicar: publicar fecha o painel (fechado_em) e só administrador reabre. O proprietário nunca lê esta tabela.';
comment on column perdigueiro.proposta_painel.dados is 'Parâmetros do painel, no formato do tipo Proposta do repositório do Perdigueiro (src/painel-proprietario/proposta/tipos.ts): negócio, réguas, cenários, deduções, cronograma, pesquisa de mercado, seções ocultas, textos alterados, custo base interno e notas internas. Traz nome do proprietário e contato de quem assina. Não muda depois que o painel é fechado. [PII]';

-- Quem chega pela API (authenticated) não mexe no fechamento nem altera painel fechado. As funções de publicar e
-- reabrir rodam como o dono (security definer) e por isso passam.
create or replace function perdigueiro.proposta_painel_protege_fechado() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    new.fechado_em := null;
    new.fechado_por := null;
    return new;
  end if;
  if new.fechado_em is distinct from old.fechado_em or new.fechado_por is distinct from old.fechado_por then
    raise exception 'O fechamento do painel só muda ao publicar ou ao reabrir.' using errcode = '42501';
  end if;
  if old.fechado_em is not null and (new.dados is distinct from old.dados or new.identificador is distinct from old.identificador) then
    raise exception 'Painel fechado: foi publicado para o proprietário e não pode mais ser alterado. Para mudar a proposta, cadastre outra; só um administrador reabre.' using errcode = '42501';
  end if;
  return new;
end $fn$;
create trigger proposta_painel_protege_fechado before insert or update on perdigueiro.proposta_painel
  for each row execute function perdigueiro.proposta_painel_protege_fechado();

-- Publica a página e fecha o painel.
--   Painel aberto: publica o pacote (primeira vez: com senha; reaberto por administrador e ainda no ar: a senha é
--   opcional) e fecha.
--   Painel fechado e no ar: o conteúdo publicado não muda; só troca a senha (p_senha obrigatória).
--   Painel fechado e fora do ar: volta ao ar com o pacote enviado e senha nova.
create or replace function perdigueiro.proposta_painel_publicar(p_proposta_id uuid, p_pacote jsonb, p_senha text default null)
returns jsonb language plpgsql security definer set search_path = '' as $fn$
declare
  v_painel perdigueiro.proposta_painel;
  v_senha text := perdigueiro.proposta_painel_normalizar_senha(p_senha);
  v_validade date;
  v_pub perdigueiro.proposta_painel_publicacao;
  v_no_ar boolean;
  v_fechado_em timestamptz;
begin
  if not public.perdigueiro_esta_autorizado() then raise exception 'Sem permissão para publicar.' using errcode = '42501'; end if;
  select * into v_painel from perdigueiro.proposta_painel where proposta_id = p_proposta_id for update;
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
  v_no_ar := found;
  v_fechado_em := v_painel.fechado_em;

  if not v_no_ar then
    if p_senha is null then raise exception 'Informe a senha para pôr a página no ar.'; end if;
    insert into perdigueiro.proposta_painel_publicacao (identificador, proposta_id, pacote, senha_hash, validade)
    values (v_painel.identificador, p_proposta_id, p_pacote, extensions.crypt(v_senha, extensions.gen_salt('bf', 10)), v_validade)
    returning * into v_pub;
  elsif v_painel.fechado_em is not null then
    if p_senha is null then
      raise exception 'Painel fechado: o conteúdo publicado não pode ser alterado. Só a senha pode ser trocada.' using errcode = '42501';
    end if;
    update perdigueiro.proposta_painel_publicacao set
      senha_hash = extensions.crypt(v_senha, extensions.gen_salt('bf', 10)),
      senha_trocada_em = now(),
      tentativas_erradas = 0,
      bloqueada_ate = null
    where proposta_id = p_proposta_id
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

  if v_painel.fechado_em is null then
    update perdigueiro.proposta_painel set fechado_em = now(), fechado_por = auth.uid()
    where proposta_id = p_proposta_id
    returning fechado_em into v_fechado_em;
  end if;
  return jsonb_build_object('identificador', v_pub.identificador, 'publicada_em', v_pub.publicada_em, 'validade', v_pub.validade, 'fechado_em', v_fechado_em);
end $fn$;

-- Reabre um painel fechado para edição. Só administrador do Perdigueiro. A página continua no ar com o conteúdo
-- já publicado, até ser publicada de novo.
create or replace function perdigueiro.proposta_painel_reabrir(p_proposta_id uuid)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if not public.perdigueiro_esta_admin() then
    raise exception 'Só administradores do Perdigueiro reabrem um painel fechado.' using errcode = '42501';
  end if;
  update perdigueiro.proposta_painel set fechado_em = null, fechado_por = null where proposta_id = p_proposta_id;
  if not found then raise exception 'Painel não encontrado.'; end if;
end $fn$;

revoke execute on function perdigueiro.proposta_painel_protege_fechado() from public, anon, authenticated;
revoke execute on function perdigueiro.proposta_painel_reabrir(uuid) from public, anon;
grant execute on function perdigueiro.proposta_painel_reabrir(uuid) to authenticated;

-- Excluir: painel aberto, qualquer membro; painel fechado, só administrador.
drop policy membros_gravam on perdigueiro.proposta_painel;
create policy membros_criam on perdigueiro.proposta_painel for insert to authenticated with check (public.perdigueiro_esta_autorizado());
create policy membros_alteram on perdigueiro.proposta_painel for update to authenticated using (public.perdigueiro_esta_autorizado()) with check (public.perdigueiro_esta_autorizado());
create policy membros_excluem on perdigueiro.proposta_painel for delete to authenticated
  using (public.perdigueiro_esta_autorizado() and (fechado_em is null or public.perdigueiro_esta_admin()));

-- ── 2. Padrão da Young: só administrador grava ───────────────────────────────────────────────────────────

drop policy membros_gravam on perdigueiro.proposta_painel_institucional;
create policy admins_gravam on perdigueiro.proposta_painel_institucional for all to authenticated
  using (public.perdigueiro_esta_admin()) with check (public.perdigueiro_esta_admin());
comment on table perdigueiro.proposta_painel_institucional is 'Perdigueiro · padrão da Young para a página do proprietário (linha única): textos alterados, seções ocultas por padrão e o conteúdo de "Quem somos" (apresentação, indicadores, selo, vendas no lançamento e empreendimentos com foto). Membros do Perdigueiro leem; só administrador grava, pela tela "Padrão do painel". Entra em cada painel no momento da publicação. Sem linha, vale o padrão do código.';
comment on column perdigueiro.proposta_painel_institucional.dados is 'Padrão da página, no formato do tipo Institucional do repositório do Perdigueiro (src/painel-proprietario/proposta/tipos.ts): apresentação, indicadores, selo (com o endereço da imagem), lançamentos, empreendimentos (com o endereço da foto), cidades, textos alterados e seções ocultas.';

-- ── 3. Comentário curto na proposta ──────────────────────────────────────────────────────────────────────

alter table perdigueiro.propostas
  add column comentario text constraint propostas_comentario_curto check (comentario is null or char_length(comentario) <= 280);
comment on column perdigueiro.propostas.comentario is 'Comentário curto sobre a proposta, digitado no detalhe da proposta (até 280 caracteres). Texto livre: pode citar pessoas. Quem altera é quem pode alterar a proposta (quem cadastrou, por 15 dias, ou administrador). [PII]';

-- ── 4. Imagens do padrão (fotos aéreas e selo) ───────────────────────────────────────────────────────────
-- Balde público de propósito: a página do proprietário não tem login e mostra essas imagens pelo endereço
-- público. Não há política para `anon` (o endereço público de um balde público não passa por política; sem
-- política, anônimo não lista nem envia). Só administrador envia e apaga; membro lista.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proposta-painel', 'proposta-painel', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "proposta-painel: membros listam" on storage.objects for select to authenticated
  using (bucket_id = 'proposta-painel' and public.perdigueiro_esta_autorizado());
create policy "proposta-painel: admins enviam" on storage.objects for insert to authenticated
  with check (bucket_id = 'proposta-painel' and public.perdigueiro_esta_admin());
create policy "proposta-painel: admins apagam" on storage.objects for delete to authenticated
  using (bucket_id = 'proposta-painel' and public.perdigueiro_esta_admin());
