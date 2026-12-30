/* Bandomosios „nuotraukos“ – prototipo baldų piešiniai (dizainas/saltiniai/prototipas.html), o ne tikri darbai. */

export const SIENOS = ['#e7e3dc', '#dfe5e4', '#ece6da', '#e4e0ea', '#e2e6dc'];

function atspalvis(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`;
}

function baldas(scena, c, nudevetas) {
  const t = atspalvis(c, -0.24), s = atspalvis(c, 0.2), med = '#7a4f2b', medT = '#5d3b1f';
  const sagos = (taskai) => (nudevetas ? '' : taskai.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${t}"/>`).join(''));
  const demes = nudevetas ? `<g fill="${s}" opacity=".55"><ellipse cx="178" cy="120" rx="26" ry="16"/><ellipse cx="232" cy="190" rx="30" ry="10"/></g><path d="M214 96l10 14-12 8 9 16" fill="none" stroke="${t}" stroke-width="2.5" stroke-linecap="round"/>` : '';
  if (scena === 'fotelis') return `
    <ellipse cx="200" cy="264" rx="124" ry="10" fill="#000" opacity=".13"/>
    <rect x="112" y="244" width="12" height="20" rx="3" fill="${medT}"/><rect x="276" y="244" width="12" height="20" rx="3" fill="${medT}"/>
    <rect x="112" y="60" width="176" height="156" rx="34" fill="${c}"/>
    ${sagos([[152, 100], [200, 100], [248, 100], [176, 138], [224, 138]])}${demes}
    <rect x="100" y="212" width="200" height="36" rx="12" fill="${t}"/>
    <rect x="128" y="168" width="144" height="54" rx="17" fill="${s}"/>
    <rect x="82" y="128" width="54" height="120" rx="25" fill="${c}"/><rect x="264" y="128" width="54" height="120" rx="25" fill="${c}"/>
    <rect x="82" y="128" width="54" height="26" rx="13" fill="${s}" opacity=".55"/><rect x="264" y="128" width="54" height="26" rx="13" fill="${s}" opacity=".55"/>`;
  if (scena === 'sofa' || scena === 'kampas') return `
    <ellipse cx="200" cy="266" rx="176" ry="10" fill="#000" opacity=".13"/>
    <rect x="58" y="246" width="12" height="18" rx="3" fill="${medT}"/><rect x="330" y="246" width="12" height="18" rx="3" fill="${medT}"/>
    <rect x="50" y="86" width="300" height="128" rx="28" fill="${c}"/>
    <path d="M200 96v72" stroke="${t}" stroke-width="3" stroke-linecap="round"/>
    ${sagos([[110, 122], [160, 122], [240, 122], [290, 122]])}${demes}
    <rect x="42" y="212" width="316" height="38" rx="12" fill="${t}"/>
    <rect x="82" y="168" width="116" height="52" rx="15" fill="${s}"/><rect x="202" y="168" width="116" height="52" rx="15" fill="${s}"/>
    <rect x="28" y="132" width="52" height="118" rx="24" fill="${c}"/><rect x="320" y="132" width="52" height="118" rx="24" fill="${c}"/>
    ${scena === 'kampas' ? `<rect x="28" y="206" width="172" height="62" rx="14" fill="${t}"/><rect x="36" y="196" width="156" height="44" rx="14" fill="${s}"/>` : ''}`;
  const kede = (dx) => `<g transform="translate(${dx})">
    <ellipse cx="200" cy="266" rx="74" ry="8" fill="#000" opacity=".13"/>
    <rect x="148" y="50" width="11" height="206" rx="4" fill="${medT}"/><rect x="241" y="50" width="11" height="206" rx="4" fill="${medT}"/>
    <rect x="148" y="42" width="104" height="18" rx="9" fill="${med}"/>
    <rect x="165" y="66" width="70" height="86" rx="28" fill="${c}"/>${nudevetas ? `<ellipse cx="200" cy="108" rx="16" ry="22" fill="${s}" opacity=".6"/>` : `<rect x="175" y="76" width="50" height="66" rx="20" fill="none" stroke="${t}" stroke-width="2" opacity=".5"/>`}
    <rect x="154" y="224" width="92" height="8" rx="3" fill="${medT}"/>
    <rect x="140" y="190" width="13" height="72" rx="4" fill="${med}"/><rect x="247" y="190" width="13" height="72" rx="4" fill="${med}"/>
    <rect x="134" y="176" width="132" height="20" rx="9" fill="${t}"/>
    <rect x="134" y="158" width="132" height="30" rx="13" fill="${c}"/></g>`;
  if (scena === 'kede') return kede(0);
  if (scena === 'kedes') return kede(-72) + kede(72);
  return `
    <ellipse cx="200" cy="262" rx="98" ry="9" fill="#000" opacity=".13"/>
    <rect x="132" y="244" width="12" height="16" rx="3" fill="${medT}"/><rect x="256" y="244" width="12" height="16" rx="3" fill="${medT}"/>
    <rect x="118" y="168" width="164" height="82" rx="24" fill="${t}"/>
    <rect x="112" y="146" width="176" height="50" rx="22" fill="${c}"/>
    ${sagos([[160, 170], [200, 170], [240, 170]])}`;
}

/** Piešinys SVG tekstu. `mastelis` – kad to paties baldo nuotraukos skirtųsi; plati scena kvadratinėje plytelėje
    kitaip netilptų. Fonas – per visą plotą, kokių proporcijų jis bebūtų. */
export function piesinys({ scena, spalva, nudevetas = false, siena = SIENOS[0], plotis = 1600, aukstis = 1200, mastelis = 1 }) {
  const k = Math.min(plotis / 400, aukstis / 300);
  const [x, y] = [(plotis / k - 400) / 2, (aukstis / k - 300) / 2];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${plotis}" height="${aukstis}" viewBox="${-x} ${-y} ${plotis / k} ${aukstis / k}">
    <rect x="${-x}" y="${-y}" width="100%" height="100%" fill="${nudevetas ? '#dcd6cc' : siena}"/>
    <rect x="${-x}" y="238" width="100%" height="${62 + y}" fill="#c9bca9"/><rect x="${-x}" y="234" width="100%" height="6" fill="#fff" opacity=".55"/>
    <g transform="translate(200 150) scale(${mastelis}) translate(-200 -150)">${baldas(scena, spalva, nudevetas)}</g></svg>`;
}
