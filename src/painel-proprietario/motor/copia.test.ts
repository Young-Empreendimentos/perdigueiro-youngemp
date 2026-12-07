/* O motor desta pasta é uma CÓPIA do sistema de Viabilidade de empreendimentos (ver ORIGEM.json e LEIA-ME.md).
   Este teste acusa quando um arquivo copiado é alterado aqui: o conteúdo deixa de bater com o que foi copiado.
   Mudança no motor se faz lá; depois, `npm run conferir:motor -- --atualizar` traz a versão nova e regrava ORIGEM.json.
   Para saber se o sistema de Viabilidade mudou depois da cópia: `npm run conferir:motor`. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (arquivo: string) => readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");
// Fim de linha e marca de início de arquivo não contam (o Git do Windows troca o fim de linha).
const hash = (texto: string) => createHash("sha256").update(texto.replace(/^﻿/, "").replace(/\r\n/g, "\n"), "utf8").digest("hex");

const origem = JSON.parse(ler("ORIGEM.json")) as { repositorio: string; commit: string; arquivos: Record<string, string> };

describe("cópia do motor de viabilidade", () => {
  it("traz o cálculo, os tipos, os critérios e os testes de lá", () => {
    expect(Object.keys(origem.arquivos).sort()).toEqual(["caso-de-referencia.json", "criterios.ts", "motor.test.ts", "motor.ts", "tipos.ts"]);
    expect(origem.commit).toMatch(/^[0-9a-f]{40}$/);
  });
  it.each(Object.entries(origem.arquivos))("%s está como foi copiado do sistema de Viabilidade", (arquivo, esperado) => {
    expect(hash(ler(arquivo)), `${arquivo} foi alterado no Perdigueiro. O motor é mantido em ${origem.repositorio}: mude lá e rode "npm run conferir:motor -- --atualizar".`).toBe(esperado);
  });
});
