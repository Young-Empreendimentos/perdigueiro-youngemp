/* Mapa dos empreendimentos da Young no estado (Leaflet + OpenStreetMap), carregado só quando a seção aparece.
   Abre mostrando o Rio Grande do Sul inteiro; se houver ponto fora, a vista se alarga para caber.
   No celular começa travado, para não prender a rolagem da página: um botão libera o movimento. */
import { useEffect, useRef, useState } from "react";
import type { Map as MapaLeaflet } from "leaflet";
import { T, useTexto } from "./edicao";

export interface PontoNoMapa { nome: string; cidade: string; lat: number; lng: number; link: string }

const texto = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
/* Cantos do Rio Grande do Sul: a vista inicial mostra o estado todo. */
const ESTADO: [number, number][] = [[-33.76, -57.65], [-27.08, -49.69]];

export function MapaEmpreendimentos({ pontos }: { pontos: PontoNoMapa[] }) {
  const el = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLeaflet | null>(null);
  const toque = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const [livre, setLivre] = useState(!toque);
  const [erro, setErro] = useState(false);
  const tx = useTexto();
  const verNoMapa = tx("quem-somos.portfolio.link");
  // O mapa é refeito quando a lista de pontos muda (na prévia do padrão, a cada empreendimento localizado).
  const assinatura = pontos.map((p) => `${p.nome}|${p.lat}|${p.lng}`).join(";");

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [{ default: L }] = await Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]);
        if (!vivo || !el.current) return;
        const m = L.map(el.current, { scrollWheelZoom: false, dragging: !toque, attributionControl: true });
        mapa.current = m;
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "&copy; OpenStreetMap" }).addTo(m);
        const limites: [number, number][] = [...ESTADO];
        for (const p of pontos) {
          const ll: [number, number] = [p.lat, p.lng];
          limites.push(ll);
          const link = p.link ? `<br><a href="${texto(p.link)}" target="_blank" rel="noopener noreferrer">${texto(verNoMapa)}</a>` : "";
          L.circleMarker(ll, { radius: 9, color: "#fff", weight: 2, fillColor: "#FE5009", fillOpacity: 1 })
            .addTo(m)
            .bindTooltip(texto(p.nome), { direction: "top", offset: [0, -8] })
            .bindPopup(`<strong>${texto(p.nome)}</strong>${p.cidade ? "<br>" + texto(p.cidade) : ""}${link}`);
        }
        m.fitBounds(limites, { padding: [16, 16] });
      } catch {
        if (vivo) setErro(true);
      }
    })();
    return () => { vivo = false; mapa.current?.remove(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinatura]);

  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    if (livre) m.dragging.enable(); else m.dragging.disable();
  }, [livre]);

  if (!pontos.length) return null;
  if (erro) return <T k="quem-somos.mapa.erro" como="p" className="aviso neutro" />;
  return (
    <div className="mapa-caixa">
      <div ref={el} className="mapa mapa-estado" aria-label={tx("quem-somos.mapa.titulo")} />
      {toque && (
        <button type="button" className="mapa-botao" onClick={() => setLivre((v) => !v)}>
          {tx(livre ? "mercado.mapa.travar" : "mercado.mapa.mover")}
        </button>
      )}
    </div>
  );
}
