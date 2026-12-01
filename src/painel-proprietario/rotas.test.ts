import { describe, expect, it } from "vitest";
import { enderecoCorrigido, identificadorDoEndereco, novaSenha, temPainelProprietario } from "./rotas";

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
