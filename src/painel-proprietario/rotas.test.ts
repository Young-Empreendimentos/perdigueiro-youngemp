import { describe, expect, it } from "vitest";
import { enderecoCorrigido, enderecoNoSiteDaProposta, identificadorDoEndereco, linkDoProprietario, novaSenha, temPainelProprietario } from "./rotas";

describe("endereço da página do proprietário", () => {
  it("o identificador é o que vem logo depois do ?", () => {
    expect(identificadorDoEndereco("?abcd234567")).toBe("abcd234567");
    expect(identificadorDoEndereco("?_previa")).toBe("_previa");
    expect(identificadorDoEndereco("")).toBe("");
  });
  it("ignora o que aplicativos de mensagem e redes sociais acrescentam ao link", () => {
    expect(identificadorDoEndereco("?abcd234567&fbclid=IwAR0xyz")).toBe("abcd234567");
    expect(identificadorDoEndereco("?abcd234567=&utm_source=whatsapp")).toBe("abcd234567");
    expect(identificadorDoEndereco("?%E0%A4%A")).toBe(""); // endereço quebrado não derruba a página
  });
  it("o link enviado ao proprietário é o do site da proposta, sem o nome do sistema interno", () => {
    const link = linkDoProprietario("abcd234567", "https://perdigueiro.youngempreendimentos.com.br");
    expect(link).toBe("https://proposta.youngempreendimentos.com.br/?abcd234567");
    expect(link).not.toContain("perdigueiro");
    // em desenvolvimento, a página que existe é a de dentro do sistema
    expect(linkDoProprietario("abcd234567", "http://localhost:8080")).toBe("http://localhost:8080/p/?abcd234567");
  });
  it("link antigo, no endereço do sistema, leva ao site da proposta; prévia e desenvolvimento ficam onde estão", () => {
    const sistema = "https://perdigueiro.youngempreendimentos.com.br";
    expect(enderecoNoSiteDaProposta(sistema, "abcd234567", false)).toBe("https://proposta.youngempreendimentos.com.br/?abcd234567");
    expect(enderecoNoSiteDaProposta(sistema, "_previa", true)).toBeNull();
    expect(enderecoNoSiteDaProposta(sistema, "_exemplo", false)).toBeNull();
    expect(enderecoNoSiteDaProposta(sistema, "abcd234567", true)).toBeNull();
    expect(enderecoNoSiteDaProposta(sistema, "", false)).toBeNull();
    expect(enderecoNoSiteDaProposta("http://localhost:8080", "abcd234567", false)).toBeNull();
    expect(enderecoNoSiteDaProposta("https://proposta.youngempreendimentos.com.br", "abcd234567", false)).toBeNull();
  });
  it("no site da proposta, /<identificador> sem o ? também abre", () => {
    expect(identificadorDoEndereco("", "/abcd234567")).toBe("abcd234567");
    expect(identificadorDoEndereco("", "/abcd234567/")).toBe("abcd234567");
    expect(identificadorDoEndereco("?zzzz999999", "/abcd234567")).toBe("zzzz999999");   // o que vem depois do ? vence
    expect(identificadorDoEndereco("", "/p/")).toBe("");
    expect(identificadorDoEndereco("", "/a/b")).toBe("");
    expect(identificadorDoEndereco("", "/")).toBe("");
  });
  it("corrige quem chega com /p/<identificador>, sem o ?", () => {
    expect(enderecoCorrigido("/p/abcd234567")).toBe("/p/?abcd234567");
    expect(enderecoCorrigido("/p/abcd234567/")).toBe("/p/?abcd234567");
    expect(enderecoCorrigido("/p/a/b")).toBe("/p/");
  });
  it("não mexe nos endereços do app interno", () => {
    expect(enderecoCorrigido("/")).toBeNull();
    expect(enderecoCorrigido("/propostas")).toBeNull();
    expect(enderecoCorrigido("/propostas/123/painel")).toBeNull();
    expect(enderecoCorrigido("/pesquisas-mercado")).toBeNull();
  });
});

describe("painel e senha", () => {
  it("só propostas de parceria ou mistas têm painel", () => {
    expect(temPainelProprietario("parceria")).toBe(true);
    expect(temPainelProprietario("mista")).toBe(true);
    expect(temPainelProprietario("compra")).toBe(false);
    expect(temPainelProprietario(null)).toBe(false);
  });
  it("a senha tem 8 caracteres em dois grupos, sem letras e números que se confundem", () => {
    for (let i = 0; i < 50; i++) expect(novaSenha()).toMatch(/^[a-hj-km-np-z2-9]{4}-[a-hj-km-np-z2-9]{4}$/);
  });
});
