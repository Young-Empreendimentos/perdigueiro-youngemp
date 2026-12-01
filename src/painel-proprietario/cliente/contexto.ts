/* Estado da simulação do proprietário, compartilhado entre as seções. */
import type { Produto } from "../proposta/calculo";
import type { Ajustes, Cenario, CenarioVenda, PacoteCliente } from "../proposta/tipos";

export interface Contexto {
  p: PacoteCliente;
  a: Ajustes;                         // valores das réguas
  mudar: (parte: Partial<Ajustes>) => void;
  pr: Produto;                        // produto com os valores das réguas
  prRef: Produto;                     // produto na referência da Young
  reguasMexidas: boolean;
  cenario: Cenario;
  setCenario: (c: Cenario) => void;
  venda: CenarioVenda;                // cenário escolhido, com a velocidade simulada
  setVenda: (c: CenarioVenda | null) => void;   // null volta à velocidade do cenário
  velocidadeMexida: boolean;
  simulando: boolean;                 // alguma régua fora da referência
  redefinir: () => void;
  ipca: boolean;
  setIpca: (v: boolean) => void;
  ve: (bloco: string) => boolean;     // o bloco está visível para o proprietário? (na prévia com edição, sempre)
}
