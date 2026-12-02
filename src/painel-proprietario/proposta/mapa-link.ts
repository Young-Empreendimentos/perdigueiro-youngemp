/* Link do Google Maps de um empreendimento: reconhecer o link e tirar dele a latitude e a longitude.
   Só funções puras. O link curto (maps.app.goo.gl) não traz coordenadas: antes é aberto no servidor (Edge Function
   `mapa-link`), que devolve o endereço completo; a leitura das coordenadas é sempre a daqui. */

/* Endereços do Google Maps aceitos. Qualquer outro é recusado: o link vai para a página do proprietário. */
const HOSTS = /^(?:(?:www|maps)\.)?google\.(?:com|com\.br)$|^maps\.app\.goo\.gl$|^goo\.gl$|^g\.co$/i;
const CURTOS = /^maps\.app\.goo\.gl$|^goo\.gl$|^g\.co$/i;

function endereco(link: string): URL | null {
  try {
    const u = new URL(link.trim());
    return u.protocol === "https:" && HOSTS.test(u.hostname) ? u : null;
  } catch {
    return null;
  }
}

/* O link é do Google Maps (https, num dos endereços aceitos)? */
export const linkDoGoogleMaps = (link: string): boolean => endereco(link) !== null;
/* É um link curto, que precisa ser aberto para se saber o lugar? */
export const linkCurto = (link: string): boolean => { const u = endereco(link); return !!u && CURTOS.test(u.hostname); };
/* O link como vai para a página do proprietário: o próprio, se for do Google Maps; senão, vazio. */
export const linkSeguro = (link: string): string => (linkDoGoogleMaps(link) ? link.trim() : "");

const valido = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

/* Latitude e longitude escritas no link, ou nulo. Ordem de preferência: o ponto do lugar (!3d…!4d…), o ponto
   pedido (?q=, ?query=, ?ll=, ?destination=, /place/lat,lng, /search/lat,lng) e, por último, o centro da tela (@lat,lng). */
export function coordenadasDoLink(link: string): { lat: number; lng: number } | null {
  let t = link.trim();
  try { t = decodeURIComponent(t); } catch { /* fica como veio */ }
  const n = "(-?\\d{1,3}(?:\\.\\d+)?)";
  const moldes = [
    new RegExp(`!3d${n}!4d${n}`),
    new RegExp(`[?&](?:q|query|ll|sll|destination|daddr|center)=(?:loc:)?${n},\\s*\\+?${n}`),
    new RegExp(`/(?:place|search|dir)/${n},\\s*\\+?${n}`),
    new RegExp(`@${n},${n}`),
  ];
  for (const molde of moldes) {
    const m = t.match(molde);
    if (!m) continue;
    const lat = Number(m[1]), lng = Number(m[2]);
    if (valido(lat, lng)) return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
  }
  return null;
}
