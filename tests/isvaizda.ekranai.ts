/* Kiekvienas puslapio tipas kiekviename plotyje: nėra horizontalaus slinkimo, niekas neišlenda
   už krašto, liečiami valdikliai ne mažesni kaip 44 px, tekstas įskaitomas, antraštės nuoseklios, nėra klaidų ir
   išorinių užklausų. */
import { expect, test, type Page } from '@playwright/test';
import { apsimesti, busena } from './cms.ts';
import { kontrastoIrankiai } from './kontrastas.ts';
import { DARBAI, id } from './pavyzdziai/darbai.mjs';

test.beforeEach(({ page }) => page.addInitScript(kontrastoIrankiai));

const PUSLAPIAI = [
  '/', '/darbai/', `/darbai/${id(DARBAI[0]!)}/`, `/darbai/${id(DARBAI[2]!)}/`, '/darbai/2025-05-09-pasukta/', '/darbai/2025-05-08-stacios/', '/darbai/2025-05-06-maza/', '/privatumas/', '/404.html',
];
/** Kitas turinys (tests/serveris.mjs) – tikroje svetainėje tokių adresų nėra. */
const KITAS_TURINYS = [
  '/be-darbu/', '/be-darbu/darbai/', '/vienas/', '/vienas/darbai/', '/vienas/darbas/', '/vienas-be-pries/', '/vienas-be-pries/darbas/',
  '/be-pries/', '/be-pries/darbai/', '/trys/', '/pasirinktas/',
];
const EKRANAI: [number, number][] = [
  [320, 640], [360, 740], [390, 844], [430, 932], [844, 390], [600, 960], [768, 1024], [820, 1180],
  [1024, 768], [1180, 820], [1280, 800], [1440, 900], [1920, 1080],
];

/** Kas netelpa į ekraną ir kurie valdikliai per maži pirštui. */
const patikrinti = (page: Page, telefonas: boolean) => page.evaluate((tikrintiDydi) => {
  const plotis = document.documentElement.clientWidth;
  const matomas = (e: Element): boolean => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.nematoma, .praleisti, .piktogramos');
  const vardas = (e: Element): string => `${e.tagName.toLowerCase()}.${e.className} „${(e.textContent ?? '').trim().slice(0, 40)}“`;
  const islenda: string[] = [];
  const mazi: string[] = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (!matomas(e)) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    // Nematomas slankiklis tyčia platesnis už palyginimą, kuris jį apkerpa
    if ((r.right > plotis + 0.5 || r.left < -0.5) && !e.matches('.pp__slankiklis')) islenda.push(`${vardas(e)} ${Math.round(r.left)}–${Math.round(r.right)}`);
    if (!tikrintiDydi || !e.matches('a, button, input, select, textarea')) continue;
    // Nuorodoms sakinio viduje dydžio reikalavimas netaikomas (WCAG 2.5.8 išimtis)
    const eilute = e.closest('p, li, dd, h2, h3');
    if (e.matches('a:not(.mygtukas)') && eilute && (eilute.textContent ?? '').trim().length > (e.textContent ?? '').trim().length + 3) continue;
    // Lietimo plotas gali būti didesnis už patį elementą (::after), todėl tikrinama, į ką pataikoma
    e.scrollIntoView({ block: 'center', behavior: 'instant' });
    const v = e.getClientRects()[0] ?? r;
    const pataiko = (dx: number, dy: number): boolean => e.contains(document.elementFromPoint(v.left + v.width / 2 + dx, v.top + v.height / 2 + dy));
    if ((r.width < 43.5 && !(pataiko(-21, 0) && pataiko(21, 0))) || (r.height < 43.5 && !(pataiko(0, -21) && pataiko(0, 21)))) mazi.push(`${vardas(e)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  // Niekas neišeina ir už bendrų puslapio paraščių
  for (const t of document.querySelectorAll('main .talpa')) {
    const s = getComputedStyle(t);
    const krastas = t.getBoundingClientRect().right - parseFloat(s.paddingRight);
    for (const e of t.querySelectorAll('*')) if (matomas(e) && !e.matches('.pp__slankiklis') && e.getBoundingClientRect().right > krastas + 0.5) islenda.push(`už paraštės: ${vardas(e)} ${Math.round(e.getBoundingClientRect().right - krastas)} px`);
  }
  // Žodis antraštėje neperlaužtas per dvi eilutes (jei jame nėra brūkšnelio)
  const lauzyti: string[] = [];
  for (const h of document.querySelectorAll('h1, h2, h3')) {
    if (!matomas(h)) continue;
    const tekstai = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (tekstai.nextNode()) {
      for (const z of (tekstai.currentNode.nodeValue ?? '').matchAll(/[^\s–—-]+/g)) {
        const sritis = document.createRange();
        sritis.setStart(tekstai.currentNode, z.index);
        sritis.setEnd(tekstai.currentNode, z.index + z[0].length);
        if (new Set([...sritis.getClientRects()].map((x) => Math.round(x.top))).size > 1) lauzyti.push(z[0]);
      }
    }
  }
  // Matomo teksto kontrastas – ne mažesnis kaip 4,5:1, didelio (nuo 24 px arba nuo 18,66 px pusjuodžio) – 3:1
  const blankus = new Set<string>();
  const visi = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (visi.nextNode()) {
    const e = visi.currentNode.parentElement!;
    if (!visi.currentNode.nodeValue?.trim() || !matomas(e)) continue;
    const s = getComputedStyle(e);
    const dydis = parseFloat(s.fontSize);
    const santykis = window.kontrastas.suFonu(s.color, e);
    if (santykis < (dydis >= 24 || (dydis >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5)) blankus.add(`${vardas(e)} ${santykis.toFixed(2)}:1`);
  }
  // Viena H1, o lygiai nešokinėja (po H2 – ne iškart H4)
  const lygiai = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(matomas).map((h) => Number(h.tagName[1]));
  const antrastes = lygiai.filter((x) => x === 1).length === 1 && lygiai.every((x, i) => x <= (lygiai[i - 1] ?? 0) + 1) ? [] : lygiai;
  // Antraštės dalys (ženklas, meniu, mygtukas) viena ant kitos neužlipa
  const dalys = [...document.querySelectorAll('.antraste .zenklas__vardas, .antraste .meniu a, .antraste .mygtukas')].filter(matomas).map((e) => e.getBoundingClientRect());
  const uzlipa = dalys.filter((r, i) => i > 0 && r.left < dalys[i - 1]!.right + 8).length;
  // Tarp paskutinio skyriaus ir poraštės nelieka kitos spalvos juostos
  const paskutinis = [...document.querySelectorAll('main > section')].at(-1);
  const juosta = paskutinis ? Math.round(document.querySelector('.poraste')!.getBoundingClientRect().top - paskutinis.getBoundingClientRect().bottom) : 0;
  return { lauzyti, slinkimas: document.documentElement.scrollWidth - plotis, islenda: islenda.slice(0, 5), mazi: mazi.slice(0, 8), blankus: [...blankus].slice(0, 5), antrastes, uzlipa, juosta };
}, telefonas);
const TVARKINGA = { lauzyti: [], slinkimas: 0, islenda: [], mazi: [], blankus: [], antrastes: [], uzlipa: 0, juosta: 0 };

/** Konsolės klaidos ir įspėjimai. */
function konsole(page: Page): string[] {
  const klaidos: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') klaidos.push(`konsolė: ${m.text()}`); });
  page.on('pageerror', (e) => klaidos.push(`skriptas: ${e.message}`));
  return klaidos;
}

for (const [width, height] of EKRANAI) {
  const lieciamas = width <= 1180;
  const telefonas = width <= 430 || height <= 430;
  test.describe(`${width}×${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: lieciamas, isMobile: lieciamas });
    for (const [vardas, puslapiai] of [['visi puslapiai', PUSLAPIAI], ['kitas turinys', KITAS_TURINYS]] as const) test(vardas, async ({ page, baseURL }) => {
      const klaidos = konsole(page);
      page.on('request', (r) => { if (!r.url().startsWith(baseURL ?? '') && !/^(?:data|blob):/.test(r.url())) klaidos.push(`išorinė užklausa: ${r.url()}`); });
      for (const p of puslapiai) {
        await page.goto(p);
        await page.evaluate(() => document.fonts.ready);
        expect.soft(await patikrinti(page, telefonas), p).toEqual(TVARKINGA);
      }
      expect(klaidos).toEqual([]);
    });
    test('būklės puslapis', async ({ page }) => {
      // Būklės puslapis kreipiasi į „GitHub“; ilgiausi tekstai – kai svetainė nepublikuota
      const klaidos = konsole(page);
      const { kitos } = await apsimesti(page, busena(0.97), 'talpa');
      await page.goto('/admin/bukle/');
      await expect(page.locator('[data-isvada]')).toContainText('Svetainė neatnaujinama');
      await page.locator('summary').click();
      expect.soft(await patikrinti(page, telefonas), '/admin/bukle/').toEqual(TVARKINGA);
      expect(kitos).toEqual([]);
      expect(klaidos).toEqual([]);
    });
  });
}

/* Siauriausiame kompiuterio lange meniu su visais punktais dar turi tilpti greta ženklo ir mygtuko */
test('antraštė su keturiais meniu punktais telpa nuo 992 px', async ({ page }) => {
  for (const width of [992, 1000, 1060, 1119, 1120, 1160]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/trys/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.meniu a')).toHaveText(['Darbai', 'Ką pertraukiame', 'Kainos', 'Kontaktai']);
    expect.soft(await patikrinti(page, false), `${width} px`).toEqual(TVARKINGA);
  }
});

/* Telefono numeris visur toks, koks surenkamas, ir niekur neperlaužtas */
for (const width of [320, 360, 390, 768, 992, 993, 1280]) {
  test(`telefono numeris nelaužomas: ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const p of ['/', `/darbai/${id(DARBAI[0]!)}/`, '/privatumas/']) {
      await page.goto(p);
      await page.evaluate(() => document.fonts.ready);
      const numeriai = await page.locator('a[href^="tel:"]').evaluateAll((l) => l.filter((a) => a.checkVisibility()).map((a) => {
        const sritis = document.createRange();
        sritis.selectNodeContents(a);
        const eilutes = [...sritis.getClientRects()].filter((r) => r.width > 0);
        const skaiciai = (a.textContent ?? '').replace(/[^+\d]/g, '');
        return {
          adresas: a.getAttribute('href'), tekstas: !skaiciai || skaiciai === '+37060000001',
          vienojeEiluteje: Math.max(...eilutes.map((r) => r.top)) < Math.min(...eilutes.map((r) => r.bottom)),
          telpa: Math.max(...eilutes.map((r) => r.right)) <= document.documentElement.clientWidth,
        };
      }));
      expect(numeriai.length, p).toBeGreaterThan(1);
      for (const n of numeriai) expect(n, p).toEqual({ adresas: 'tel:+37060000001', tekstas: true, vienojeEiluteje: true, telpa: true });
    }
  });
}

/* Slapukų pranešimo svetainėje nėra, nes nėra ko pranešti. Jei šis testas nebepraeina, pirmiausia spręsti dėl
   pranešimo ir privatumo puslapio, o ne taisyti testą. */
test('vieši puslapiai neįrašo slapukų, nenaudoja naršyklės saugyklos ir nesikreipia į kitus serverius', async ({ page, context, baseURL }) => {
  const isorines: string[] = [];
  context.on('request', (r) => { if (!r.url().startsWith(`${baseURL}/`) && !/^(?:data|blob):/.test(r.url())) isorines.push(r.url()); });
  // Visi vieši puslapiai – iš svetainės žemėlapio, todėl nauji patikrinami savaime
  const zemelapis = await (await page.request.get('/sitemap-0.xml')).text();
  const puslapiai = [...[...zemelapis.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1] ?? '').pathname), '/404.html'];
  expect(puslapiai).toEqual(expect.arrayContaining(PUSLAPIAI));
  for (const p of puslapiai) {
    await page.goto(p, { waitUntil: 'networkidle' });
    const irasai = await page.evaluate(async () => ({
      slapukai: document.cookie, localStorage: Object.keys(localStorage), sessionStorage: Object.keys(sessionStorage),
      duomenuBazes: (await indexedDB.databases()).length, tarnybiniai: 'serviceWorker' in navigator ? (await navigator.serviceWorker.getRegistrations()).length : 0,
    }));
    expect.soft(irasai, p).toEqual({ slapukai: '', localStorage: [], sessionStorage: [], duomenuBazes: 0, tarnybiniai: 0 });
  }
  expect(await context.cookies()).toEqual([]);
  expect(isorines).toEqual([]);
});
