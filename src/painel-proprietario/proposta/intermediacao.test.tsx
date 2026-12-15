/* Ressalva da comissão de intermediação do negócio: o que o proprietário vê na página e no resumo em PDF.
   A página é montada inteira, como o proprietário a recebe (sem a prévia de edição). */
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Pagina } from "../cliente/Pagina";
import { montarPacote } from "./pacote";
import { INSTITUCIONAL_PADRAO, propostaDeExemplo } from "./padrao";
import { textoPadrao } from "./textos";
import type { PacoteCliente } from "./tipos";

// O HTML troca aspas e afins por entidades; os textos conferidos aqui não têm nenhum desses caracteres.
const html = (pacote: PacoteCliente) => renderToStaticMarkup(<Pagina pacote={pacote} />);
const vezes = (texto: string, trecho: string) => texto.split(trecho).length - 1;

describe("ressalva da intermediação na página do proprietário", () => {
  const p = propostaDeExemplo();
  const TITULO = textoPadrao("condicoes.intermediacao.titulo");
  const TEXTO = textoPadrao("condicoes.intermediacao.texto");

  it("pacote novo: aparece nas condições e no resumo em PDF", () => {
    const pagina = html(montarPacote(p, INSTITUCIONAL_PADRAO));
    expect(vezes(pagina, TEXTO)).toBe(2);
    expect(pagina).toContain(`<h3>${TITULO}</h3>`);
    expect(pagina).toContain(`<strong>${TITULO}.</strong>`);
  });

  it("pacote publicado antes de o bloco existir (sem a marca): não aparece", () => {
    const { intermediacao, ...antigo } = montarPacote(p, INSTITUCIONAL_PADRAO);
    expect(intermediacao).toBe(true);
    const pagina = html(antigo);
    expect(pagina).not.toContain(TEXTO);
    expect(pagina).not.toContain(TITULO);
  });

  it("bloco oculto na proposta, ou a seção de condições inteira: não aparece em lugar nenhum", () => {
    for (const ocultas of [["condicoes.intermediacao"], ["condicoes"]]) {
      const pagina = html(montarPacote({ ...p, ocultas }, INSTITUCIONAL_PADRAO));
      expect(pagina).not.toContain(TEXTO);
    }
  });

  it("texto alterado na proposta vale na página e no resumo", () => {
    const novo = "A intermediação deste negócio será tratada em instrumento à parte.";
    const pagina = html(montarPacote({ ...p, textos: { "condicoes.intermediacao.texto": novo } }, INSTITUCIONAL_PADRAO));
    expect(vezes(pagina, novo)).toBe(2);
    expect(pagina).not.toContain(TEXTO);
  });
});
