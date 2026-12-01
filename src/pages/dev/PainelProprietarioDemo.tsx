import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PainelEditor } from "@/components/painel-proprietario/PainelEditor";
import type { InfoPublicacao } from "@/painel-proprietario/dados/banco";
import { INSTITUCIONAL_PADRAO, propostaDeExemplo } from "@/painel-proprietario/proposta/padrao";

/**
 * Só em desenvolvimento (/dev/painel-proprietario): o painel do proprietário com a proposta fictícia, sem login e
 * sem banco. Serve para ver e mexer na tela sem tocar em proposta de verdade. Nada é gravado; "publicar" só simula.
 * A rota não existe no build de produção (ver App.tsx).
 */
export default function PainelProprietarioDemo() {
  const [painel, setPainel] = useState(() => propostaDeExemplo());
  const [institucional, setInstitucional] = useState(() => structuredClone(INSTITUCIONAL_PADRAO));
  const [publicacao, setPublicacao] = useState<InfoPublicacao | null>(null);
  return (
    <div className="mx-auto max-w-[1400px] space-y-4 p-6">
      <Alert>
        <AlertTitle>Demonstração com dados fictícios</AlertTitle>
        <AlertDescription>Nomes, áreas, preços e pesquisa de mercado são inventados. Nada é gravado e o link gerado não abre.</AlertDescription>
      </Alert>
      <PainelEditor
        painel={painel} onChange={setPainel} institucional={institucional} onChangeInstitucional={setInstitucional} origem={null}
        publicacao={publicacao}
        publicar={async () => setPublicacao({ publicadaEm: new Date().toISOString(), validade: painel.validade, aberturas: 0, ultimaAbertura: null, senhasErradas: 0, bloqueadaAte: null })}
        tirarDoAr={async () => setPublicacao(null)}
      />
    </div>
  );
}
