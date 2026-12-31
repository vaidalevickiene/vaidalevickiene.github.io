/* Vidinių nuorodų patikra sukurtoje svetainėje: ar yra visi puslapiai, failai ir žymos (#…).
   Paleidimas: npm run nuorodos [katalogas] – į tinklą nesikreipiama. */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { SVETAINE } from '../src/lib/adresas.ts';

const saknis = path.resolve(process.argv[2] ?? 'dist');
const failai = readdirSync(saknis, { recursive: true }).map((f) => path.join(saknis, String(f)));
const puslapiai = failai.filter((f) => f.endsWith('.html'));
// Įterptų skriptų tekstas – ne puslapio nuorodos
const beSkriptu = (h) => h.replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/g, '$1$2');
const SAVA = new RegExp(`^(?!${RegExp.escape(SVETAINE)})[a-z]+:`, 'i');
const turinys = new Map(puslapiai.map((f) => [f, beSkriptu(readFileSync(f, 'utf8'))]));
const atkoduoti = (t) => t.replaceAll('&amp;', '&').replaceAll('&#38;', '&').replaceAll('&quot;', '"');

function rasti(kelias) {
  const f = path.join(saknis, decodeURIComponent(kelias));
  if (existsSync(f) && statSync(f).isFile()) return f;
  const i = path.join(f, 'index.html');
  // Nuoroda be pasvirojo brūkšnio gale veiktų tik per nukreipimą – laikoma klaida
  return kelias.endsWith('/') && existsSync(i) ? i : null;
}

const klaidos = new Set();
let patikrinta = 0;
for (const [f, h] of turinys) {
  const puslapis = `/${path.relative(saknis, f).replaceAll(path.sep, '/').replace(/index\.html$/, '')}`;
  const adresai = [
    ...[...h.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => atkoduoti(m[1])).filter((a) => !SAVA.test(a)),
    // Bendrinimo žymos (og:image, og:url)
    ...[...h.matchAll(/\scontent="(https?:[^"]*)"/g)].map((m) => atkoduoti(m[1])).filter((a) => a.startsWith(SVETAINE)),
    ...[...h.matchAll(/\s(?:data-)?srcset="([^"]*)"/g)].flatMap((m) => atkoduoti(m[1]).split(/,\s+/).map((x) => x.trim().split(/\s+/)[0])),
  ];
  for (const a of adresai) {
    if (!a) continue;
    patikrinta++;
    const u = new URL(a, SVETAINE + puslapis);
    const tikslas = rasti(u.pathname);
    if (!tikslas) klaidos.add(`${puslapis}: nutrūkusi nuoroda ${a}`);
    // Svetainės būklės puslapis skirtas administratoriui – iš viešų puslapių į jį nerodoma
    else if (u.pathname.startsWith('/admin/bukle/') && !puslapis.startsWith('/admin/')) klaidos.add(`${puslapis}: neturi būti nuorodos ${a}`);
    else if (u.hash && turinys.has(tikslas) && !turinys.get(tikslas).includes(`id="${decodeURIComponent(u.hash.slice(1))}"`)) {
      klaidos.add(`${puslapis}: puslapyje nėra žymos ${a}`);
    }
  }
}
const zemelapis = failai.filter((f) => /sitemap-\d+\.xml$/.test(f)).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
for (const a of zemelapis) {
  patikrinta++;
  const f = rasti(new URL(a).pathname);
  if (!f) klaidos.add(`sitemap: nėra puslapio ${a}`);
  else if (/<meta name="robots" content="noindex"/.test(turinys.get(f) ?? '')) klaidos.add(`sitemap: neindeksuojamas puslapis ${a}`);
  if (a.includes('/admin')) klaidos.add(`sitemap: neturi būti ${a}`);
}
for (const k of klaidos) console.error(k);
console.log(`Patikrinta: ${turinys.size} puslapių, ${patikrinta} nuorodų; nutrūkusių: ${klaidos.size}`);
process.exitCode = klaidos.size ? 1 : 0;
