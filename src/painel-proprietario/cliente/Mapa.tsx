/* Mapa da pesquisa de mercado (Leaflet + OpenStreetMap), carregado só quando a seção aparece.
   No celular o mapa começa travado, para não prender a rolagem da página: um botão libera o movimento. */
import { useEffect, useRef, useState } from "react";
import type { Map as MapaLeaflet } from "leaflet";
import { m2, reais } from "../formato";
import type { Amostra } from "../proposta/tipos";
import { T, useTexto } from "./edicao";

const texto = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

export function Mapa({ amostras, gleba, nomeGleba }: { amostras: Amostra[]; gleba: { lat: number; lng: number } | null; nomeGleba: string }) {
  const el = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLeaflet | null>(null);
  const toque = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const [livre, setLivre] = useState(!toque);
  const [erro, setErro] = useState(false);
  const pontos = amostras.filter((a) => a.lat !== null && a.lng !== null);
  const tx = useTexto();

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [{ default: L }] = await Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]);
        if (!vivo || !el.current) return;
        const m = L.map(el.current, { scrollWheelZoom: false, dragging: !toque, attributionControl: true });
        mapa.current = m;
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "&copy; OpenStreetMap" }).addTo(m);
        const limites: [number, number][] = [];
        for (const a of pontos) {
          const ll: [number, number] = [a.lat as number, a.lng as number];
          limites.push(ll);
          const vm = a.preco > 0 && a.tamanhoM2 > 0 ? `<br>${reais(a.preco / a.tamanhoM2)}/m²` : "";
          L.circleMarker(ll, { radius: 8, color: "#fff", weight: 2, fillColor: "#061B39", fillOpacity: 1 })
            .addTo(m)
            .bindPopup(`<strong>${texto(a.nome)}</strong><br>${texto(a.tipo)}<br>${reais(a.preco)} · ${m2(a.tamanhoM2)}${vm}`);
        }
        if (gleba) {
          const ll: [number, number] = [gleba.lat, gleba.lng];
          limites.push(ll);
          L.circleMarker(ll, { radius: 11, color: "#fff", weight: 3, fillColor: "#FE5009", fillOpacity: 1 }).addTo(m).bindPopup(`<strong>${texto(nomeGleba)}</strong><br>Área da proposta`);
        }
        if (limites.length > 1) m.fitBounds(limites, { padding: [28, 28] });
        else if (limites.length === 1) m.setView(limites[0], 14);
      } catch {
        if (vivo) setErro(true);
      }
    })();
    return () => { vivo = false; mapa.current?.remove(); mapa.current = null; };
    // o mapa é montado uma vez por pacote
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    if (livre) m.dragging.enable(); else m.dragging.disable();
  }, [livre]);

  if (!pontos.length && !gleba) return null;
  if (erro) return <T k="mercado.mapa.erro" como="p" className="aviso neutro" />;
  return (
    <div className="mapa-caixa">
      <div ref={el} className="mapa" aria-label="Mapa com a área da proposta e as referências de mercado" />
      {toque && (
        <button type="button" className="mapa-botao" onClick={() => setLivre((v) => !v)}>
          {tx(livre ? "mercado.mapa.travar" : "mercado.mapa.mover")}
        </button>
      )}
      <p className="mapa-legenda">
        <span><i className="ponto gleba" /> <T k="mercado.mapa.gleba" /></span>
        <span><i className="ponto ref" /> <T k="mercado.mapa.referencias" /></span>
      </p>
    </div>
  );
}
