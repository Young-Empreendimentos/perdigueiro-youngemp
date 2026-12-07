/* Criação de uma viabilidade: escolhe a gleba e confere as três premissas que vêm do cadastro dela (área, percentual
   de permuta e tamanho mínimo de lote). São só o ponto de partida: continuam editáveis aqui e depois, no editor. */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Campo, Num } from "@/components/painel-proprietario/campos";
import { GlebaAutocomplete } from "@/components/propostas/GlebaAutocomplete";
import { CHAVE_VIABILIDADES, chaveDaGleba } from "@/hooks/useViabilidade";
import { buscarGleba, criarViabilidade, listarDaGleba } from "@/viabilidade/dados";
import { inteiro, num } from "@/viabilidade/formato";
import { iniciaisDaGleba, premissasIniciais, type PremissasIniciais } from "@/viabilidade/premissas";

const EM_BRANCO: PremissasIniciais = { areaTotalHa: 0, parceiroPct: 0, tamanhoLote: 0 };

export function NovaViabilidadeDialog({ open, onOpenChange, glebaIdInicial }: { open: boolean; onOpenChange: (v: boolean) => void; glebaIdInicial?: string | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [glebaId, setGlebaId] = useState("");
  const [nome, setNome] = useState("");
  const [ini, setIni] = useState<PremissasIniciais>(EM_BRANCO);
  const [criando, setCriando] = useState(false);

  useEffect(() => { if (open) { setGlebaId(glebaIdInicial ?? ""); setNome(""); setIni(EM_BRANCO); } }, [open, glebaIdInicial]);

  const consulta = useQuery({
    queryKey: ["viabilidade-nova", glebaId],
    enabled: open && !!glebaId,
    gcTime: 0,
    queryFn: async () => {
      const [gleba, existentes] = await Promise.all([buscarGleba(glebaId), listarDaGleba(glebaId)]);
      return { gleba, existentes };
    },
  });
  const gleba = consulta.data?.gleba ?? null;
  const existentes = consulta.data?.existentes ?? [];

  // Ao escolher a gleba: área, permuta e lote mínimo dela entram como ponto de partida, e o nome ganha uma sugestão.
  useEffect(() => {
    if (!consulta.data?.gleba) return;
    setIni(iniciaisDaGleba(consulta.data.gleba));
    setNome((n) => n.trim() ? n : `Viabilidade ${consulta.data.existentes.length + 1}`);
  }, [consulta.data, open]);

  const nomeRepetido = existentes.some((v) => v.nome.trim().toLowerCase() === nome.trim().toLowerCase());
  const tamanho = gleba?.tamanho ?? null;

  async function criar() {
    if (!glebaId || !nome.trim()) return;
    setCriando(true);
    try {
      const nova = await criarViabilidade({ glebaId, nome, premissas: premissasIniciais(ini) });
      queryClient.invalidateQueries({ queryKey: CHAVE_VIABILIDADES });
      queryClient.invalidateQueries({ queryKey: chaveDaGleba(glebaId) });
      onOpenChange(false);
      navigate(`/viabilidades/${nova.id}`);
    } catch (e) {
      toast.error("Não foi possível criar a viabilidade: " + (e as Error).message);
    }
    setCriando(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Nova viabilidade</DialogTitle>
          <DialogDescription>Um estudo de viabilidade de uma gleba. Uma gleba pode ter vários, cada um com o seu nome.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm">Gleba</Label>
            <GlebaAutocomplete value={glebaId} onSelect={(id) => { setGlebaId(id); setNome(""); setIni(EM_BRANCO); }} />
          </div>
          {glebaId && consulta.isLoading && <p className="text-sm text-muted-foreground">Lendo o cadastro da gleba…</p>}
          {glebaId && consulta.isError && <p className="text-sm text-destructive">Não foi possível ler a gleba: {(consulta.error as Error).message}</p>}
          {glebaId && consulta.data && !gleba && <p className="text-sm text-destructive">Gleba não encontrada.</p>}
          {gleba && (
            <>
              <Campo rotulo="Nome da viabilidade" ajuda={nomeRepetido ? "Esta gleba já tem uma viabilidade com este nome." : "O que distingue este estudo dos outros da gleba. Ex.: Loteamento aberto, permuta de 30%."}>
                <Input value={nome} maxLength={120} onChange={(e) => setNome(e.target.value)} aria-invalid={nomeRepetido} />
              </Campo>
              <div className="space-y-3 rounded-lg border p-3">
                <p className="text-sm font-medium">Vêm do cadastro da gleba</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Campo rotulo="Área da gleba, em hectares" ajuda={
                    tamanho === null || !(tamanho > 0) ? "A gleba não tem tamanho no cadastro."
                      : tamanho >= 10000 ? `No cadastro: ${inteiro(tamanho)}, lido como m².`
                      : `No cadastro: ${num(tamanho)} ha.`}>
                    <Num valor={ini.areaTotalHa} onChange={(v) => setIni({ ...ini, areaTotalHa: Math.max(0, v) })} />
                  </Campo>
                  <Campo rotulo="Permuta (parte do terrenista)" ajuda={gleba.percentualPermuta ? undefined : "A gleba não tem percentual de permuta no cadastro."}>
                    <Num unidade="pct" valor={ini.parceiroPct} onChange={(v) => setIni({ ...ini, parceiroPct: Math.min(1, Math.max(0, v)) })} />
                  </Campo>
                  <Campo rotulo="Tamanho do lote" ajuda={gleba.loteMinimoM2 ? "O lote mínimo da zona, como ponto de partida." : "A gleba não tem lote mínimo no cadastro."}>
                    <Num unidade="m2" valor={ini.tamanhoLote} onChange={(v) => setIni({ ...ini, tamanhoLote: Math.max(0, v) })} />
                  </Campo>
                </div>
                <p className="text-xs text-muted-foreground">Confira e corrija se for o caso. Mudar aqui não altera o cadastro da gleba, e tudo continua editável na viabilidade.</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {existentes.length === 0
                  ? "É a primeira viabilidade desta gleba: nasce marcada como a principal, a que aparece no detalhe da gleba."
                  : `Esta gleba já tem ${existentes.length} ${existentes.length === 1 ? "viabilidade" : "viabilidades"} (${existentes.map((v) => v.nome).join(", ")}). A nova não nasce como principal; isso se muda dentro dela.`}
              </p>
            </>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type="button" disabled={!gleba || !nome.trim() || criando} onClick={criar}>{criando ? "Criando…" : "Criar viabilidade"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
