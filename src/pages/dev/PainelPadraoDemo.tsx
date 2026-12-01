import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PadraoEditor } from "@/components/painel-proprietario/PadraoEditor";
import { INSTITUCIONAL_PADRAO } from "@/painel-proprietario/proposta/padrao";
import type { Institucional } from "@/painel-proprietario/proposta/tipos";

/**
 * Só em desenvolvimento (/dev/painel-padrao): o editor do padrão do painel, sem login e sem banco. Nada é gravado, e
 * o envio de imagem falha (precisa de login de administrador). A rota não existe no build de produção (ver App.tsx).
 */
export default function PainelPadraoDemo() {
  const [inst, setInst] = useState<Institucional>(() => structuredClone(INSTITUCIONAL_PADRAO));
  return (
    <div className="mx-auto max-w-[1400px] space-y-4 p-6">
      <Alert>
        <AlertTitle>Demonstração do padrão do painel</AlertTitle>
        <AlertDescription>Nada é gravado. O envio de imagens só funciona na tela de verdade, com login de administrador.</AlertDescription>
      </Alert>
      <PadraoEditor inst={inst} mudar={(parte) => setInst((i) => ({ ...i, ...parte }))} admin />
    </div>
  );
}
