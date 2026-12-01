/* Testes do que o painel aproveita da proposta, da gleba e da pesquisa de mercado. Os dados são inventados: só reproduzem o formato das linhas. */
import { describe, expect, it } from "vitest";


import { propostaDeExemplo } from "./proposta/padrao";
import { amostraDoTerreno, camposDoPerdigueiro, centroDoGeoJson, painelInicial, type OrigemPerdigueiro } from "./origem";

describe("pesquisa de mercado do Perdigueiro", () => {
  it("converte a linha de pesquisa_mercado_terrenos em amostra (números chegam como texto)", () => {
    const a = amostraDoTerreno({
      id: "t1", nome: "  Loteamento X ", preco: "95480.00", tamanho_m2: "250", condicoes_pagamento: " 60m, 9% ",
      tipo_terreno: "rESIDENCIAL   cond.", latitude: "-29.7", longitude: -53.7,
    });
    expect(a).toEqual({ id: "t1", nome: "Loteamento X", tipo: "RESIDENCIAL cond.", preco: 95480, tamanhoM2: 250, condicoes: "60m, 9%", lat: -29.7, lng: -53.7 });
  });
  it("campos vazios não quebram: sem coordenada, a amostra fica fora do mapa", () => {
    const a = amostraDoTerreno({ id: "t2", nome: null, preco: null, tamanho_m2: null, condicoes_pagamento: null, tipo_terreno: null, latitude: null, longitude: null });
    expect(a.nome).toBe("Sem nome");
    expect(a.preco).toBe(0);
    expect(a.lat).toBeNull();
  });
});

describe("painel a partir da proposta do Perdigueiro", () => {
  const quadrado = { type: "Polygon", coordinates: [[[-53.72, -29.70], [-53.70, -29.70], [-53.70, -29.72], [-53.72, -29.72]]] };
  const origem: OrigemPerdigueiro = {
    propostaId: "11111111-1111-4111-8111-111111111111", tipo: "parceria", dataProposta: "2026-11-20", percentualProposto: 23,
    glebaApelido: " Gleba de teste ", glebaNumero: 42, proprietario: " Fulano de Tal ", cidade: "Cidade Exemplo", tamanhoM2: 120000, loteMinimoM2: 250,
    poligono: quadrado, responsavel: " Pessoa Que Cadastrou ",
  };

  it("centro do polígono, nos formatos que o Perdigueiro guarda", () => {
    expect(centroDoGeoJson(quadrado)).toEqual({ lat: -29.71, lng: -53.71 });
    expect(centroDoGeoJson({ type: "FeatureCollection", features: [{ type: "Feature", geometry: quadrado }] })).toEqual({ lat: -29.71, lng: -53.71 });
    expect(centroDoGeoJson({ type: "Point", coordinates: [-53.5, -29.5] })).toEqual({ lat: -29.5, lng: -53.5 });
    expect(centroDoGeoJson({ type: "LineString", coordinates: [[-53.4, -29.4], [-53.6, -29.6]] })).toEqual({ lat: -29.5, lng: -53.5 });
    expect(centroDoGeoJson(null)).toBeNull();
    expect(centroDoGeoJson({ type: "Polygon", coordinates: [] })).toBeNull();
  });

  it("aproveita proprietário, cidade, área, localização, permuta e data", () => {
    expect(camposDoPerdigueiro(origem)).toEqual({
      proprietario: "Fulano de Tal", cidade: "Cidade Exemplo", gleba: "Gleba 42 · Gleba de teste", lat: -29.71, lng: -53.71,
      permutaPct: 0.23, areaGlebaM2: 120000, dataProposta: "2026-11-20",
    });
  });

  it("o percentual do Perdigueiro está em pontos percentuais; sem percentual ou sem área, fica em branco para preencher", () => {
    const c = camposDoPerdigueiro({ ...origem, percentualProposto: null, tamanhoM2: null, poligono: null, glebaNumero: null });
    expect(c.permutaPct).toBe(0);
    expect(c.areaGlebaM2).toBe(0);
    expect(c.lat).toBeNull();
    expect(c.gleba).toBe("Gleba de teste");
  });

  it("o painel novo usa o id da proposta do Perdigueiro e os padrões da carta", () => {
    const p = painelInicial(origem);
    expect(p.id).toBe(origem.propostaId);
    expect(p.permutaPct).toBe(0.23);
    expect(p.cronograma.length).toBe(9);
    expect(p.slug).toMatch(/^[a-z0-9]{10}$/);
    expect(p.validade >= "2026-12-20").toBe(true);
    expect(p.ficticia).toBe(false);
    expect(p.nome).toBe("Proposta de novembro de 2026");
    expect(p.ocultas).toEqual(["proposta.custos"]);
  });

  it("quem assina começa sendo quem cadastrou a proposta; buscar de novo não troca quem assina", () => {
    expect(painelInicial(origem).responsavel.nome).toBe("Pessoa Que Cadastrou");
    expect("responsavel" in camposDoPerdigueiro(origem)).toBe(false);
  });

  it("as seções ocultas do painel novo são as do padrão da Young", () => {
    expect(painelInicial(origem, ["mercado", "quem-somos.lancamentos"]).ocultas).toEqual(["mercado", "quem-somos.lancamentos"]);
  });

  it("copiar de outra proposta da gleba: parâmetros iguais; nome, código, data e permuta novos", () => {
    const anterior = { ...propostaDeExemplo(), id: "22222222-2222-4222-8222-222222222222", ocultas: ["mercado"], textos: { "fecho.titulo": "Vamos conversar" } };
    const p = painelInicial({ ...origem, dataProposta: "2026-12-05", percentualProposto: 25 }, ["proposta.custos"], anterior);
    expect(p.id).toBe(origem.propostaId);
    expect(p.slug).not.toBe(anterior.slug);
    expect(p.slug).toMatch(/^[a-z0-9]{10}$/);
    expect(p.nome).toBe("Proposta de dezembro de 2026");
    expect(p.ficticia).toBe(false);
    expect(p.permutaPct).toBe(0.25);
    expect(p.dataProposta).toBe("2026-12-05");
    expect(p.valorM2).toEqual(anterior.valorM2);
    expect(p.cenarios).toEqual(anterior.cenarios);
    expect(p.pesquisa.amostras.length).toBe(6);
    expect(p.ocultas).toEqual(["mercado"]);
    expect(p.textos).toEqual({ "fecho.titulo": "Vamos conversar" });
    expect(p.responsavel.nome).toBe("Pessoa Que Cadastrou");
    // sem permuta na proposta nova, vale a do painel copiado
    expect(painelInicial({ ...origem, percentualProposto: null }, undefined, anterior).permutaPct).toBe(anterior.permutaPct);
  });
});
