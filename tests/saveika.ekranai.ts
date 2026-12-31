/* Kas veikia paspaudus: palyginimas „prieš ir po“, rūšių žymės, nuotraukų peržiūra, fokusas, limpanti skiltis – ir kas
   lieka be „JavaScript“ */
import { expect, test, type Page } from '@playwright/test';
import { kontrastoIrankiai } from './kontrastas.ts';
import { DARBAI, id } from './pavyzdziai/darbai.mjs';

const DARBAS = `/darbai/${id(DARBAI[0]!)}/`;
const SOFOS = DARBAI.filter((d) => d.rusis === 'Sofos ir kampai');
const vardai = (page: Page): Promise<string[]> => page.locator('[data-darbai] .darbas__vardas').allTextContents();
const siule = (page: Page): Promise<number> => page.locator('.pp').evaluate((e) => parseFloat(e.style.getPropertyValue('--x')));
const perziura = (page: Page) => page.locator('.perziura');
/** Kurios palyginimo žymės matomos: tikrinama, ar jų kraštai neapkirpti (apkirpta vieta į pelę nereaguoja). */
const zymes = (page: Page): Promise<string[]> => page.locator('.pp').evaluate((pp) => {
  const visos = [...pp.querySelectorAll<HTMLElement>('.pp__zyme')];
  for (const e of pp.querySelectorAll<HTMLElement>('*')) e.style.pointerEvents = visos.includes(e) ? 'auto' : 'none';
  const matomos = visos.filter((z) => {
    const r = z.getBoundingClientRect();
    return [r.left + 2, r.right - 2].some((x) => document.elementFromPoint(x, r.top + r.height / 2) === z);
  });
  for (const e of pp.querySelectorAll<HTMLElement>('*')) e.style.pointerEvents = '';
  return matomos.map((z) => z.textContent ?? '');
});

test.describe('palyginimas „prieš ir po“', () => {
  test('klaviatūra: rodyklės stumdo siūlę ir nukerpa nuotrauką „prieš“', async ({ page }) => {
    await page.goto('/');
    const slankiklis = page.getByRole('slider', { name: 'Palyginimas prieš ir po: slinkite į kairę arba į dešinę' });
    await slankiklis.focus();
    await expect(slankiklis).toHaveAttribute('aria-valuetext', 'Rodoma 50\u00a0% nuotraukos „prieš“');
    for (const k of ['ArrowRight', 'ArrowUp', 'ArrowRight', 'ArrowLeft']) await page.keyboard.press(k);
    expect(await siule(page), 'rodyklės žingsnis – 5').toBe(60);
    await expect(slankiklis).toHaveAttribute('aria-valuetext', 'Rodoma 60\u00a0% nuotraukos „prieš“');
    const r = await page.evaluate(() => {
      const pp = document.querySelector('.pp')!.getBoundingClientRect();
      const saga = document.querySelector('.pp__saga')!.getBoundingClientRect();
      return { saga: (saga.left + saga.width / 2 - pp.left) / pp.width, kirpimas: getComputedStyle(document.querySelector('.pp__sluoksnis--pries')!).clipPath };
    });
    expect(r.saga).toBeCloseTo(0.6, 2);
    expect(r.kirpimas).toMatch(/^inset\(0(?:px)? (?:40%|calc\(40%\)|calc\(100% - 60%\)) 0(?:px)? 0(?:px)?\)$/);
    expect(await zymes(page)).toEqual(['Prieš', 'Po']);
    await page.keyboard.press('Home');
    expect(await siule(page)).toBe(0);
    expect(await zymes(page), 'žyma priklauso savo pusei').toEqual(['Po']);
    await page.keyboard.press('ArrowLeft');
    expect(await siule(page)).toBe(0);
    await page.keyboard.press('End');
    expect(await siule(page)).toBe(100);
    expect(await zymes(page), 'žyma priklauso savo pusei').toEqual(['Prieš']);
  });

  test('pelė: tempiant sagą siūlė eina paskui', async ({ page }) => {
    await page.goto('/');
    const r = (await page.locator('.pp').boundingBox())!;
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * 0.2, r.y + r.height / 2, { steps: 5 });
    await page.mouse.up();
    expect(Math.abs((await siule(page)) - 20)).toBeLessThan(5);
    // Pele – visas plotas, ne tik saga, ir ne šuoliais po 5
    await page.mouse.click(r.x + r.width * 0.8, r.y + r.height * 0.2);
    expect(Math.abs((await siule(page)) - 80)).toBeLessThan(5);
    const reiksmes = new Set<number>();
    await page.mouse.down();
    for (let i = 0; i < 12; i += 1) { await page.mouse.move(r.x + r.width * 0.8 - i * r.width / 100, r.y + 20); reiksmes.add(await siule(page)); }
    await page.mouse.up();
    expect(reiksmes.size).toBeGreaterThan(8);
  });

  test('vieno darbo puslapyje: pele peržiūrą atveria tik „Padidinti“, klaviatūra – pati nuotrauka', async ({ page }) => {
    await page.goto(DARBAS);
    await page.locator('.pp').click({ position: { x: 60, y: 60 } });
    await expect(perziura(page)).toBeHidden();
    const mygtukas = page.locator('.pp__didinti');
    const [r, pp] = [(await mygtukas.boundingBox())!, (await page.locator('.pp').boundingBox())!];
    expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
    expect(pp.x + pp.width - r.x - r.width, 'apatinis dešinys kampas').toBeLessThan(16);
    expect(pp.y + pp.height - r.y - r.height).toBeLessThan(16);
    await mygtukas.click();
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('1 iš 5');
    await expect(perziura(page).locator('img')).toHaveAttribute('alt', 'Fotelis, žalias aksomas – po pertraukimo');
    await page.keyboard.press('Escape');
    await expect(perziura(page)).toBeHidden();
    await page.locator('.pp a[data-nuotrauka]').focus();
    await page.keyboard.press('Enter');
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('1 iš 5');
  });

  test('pradžioje: po palyginimu – nuoroda į darbą, „Padidinti“ nėra', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.pp__didinti')).toHaveCount(0);
    await expect(page.locator('.pp-parasas')).toBeVisible();
    await page.getByRole('link', { name: 'Fotelis, žalias aksomas – visos nuotraukos' }).click();
    expect(new URL(page.url()).pathname).toBe(DARBAS);
  });

  test.describe('pirštu', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('slankiklį pasiekia tik sagos juosta, bakstelėjus nuotrauką atsidaro peržiūra', async ({ page }) => {
      await page.goto(DARBAS);
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'emuliuojamas lietimas').toBe(true);
      await page.locator('.pp').scrollIntoViewIfNeeded();
      const pataiko = await page.locator('.pp').evaluate((pp) => {
        const r = pp.getBoundingClientRect();
        return [0.05, 0.3, 0.5, 0.7, 0.95].map((x) => [0.1, 0.5, 0.9].map((y) => (document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)?.matches('.pp__slankiklis') ? 'saga' : 'foto')).join());
      });
      expect(pataiko).toEqual(['foto,foto,foto', 'foto,foto,foto', 'saga,saga,saga', 'foto,foto,foto', 'foto,foto,foto']);
      await expect(page.locator('.pp__didinti')).toBeHidden();
      const r = (await page.locator('.pp').boundingBox())!;
      for (const x of [0.2, 0.8]) {
        await page.touchscreen.tap(r.x + r.width * x, r.y + r.height * 0.3);
        await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('1 iš 5');
        await page.getByRole('button', { name: 'Uždaryti' }).tap();
        await expect(perziura(page)).toBeHidden();
      }
      expect(await siule(page), 'bakstelėjimas skirtuko nejudina').toBe(50);
    });

    test('pradžioje bakstelėjus nuotrauką nieko nenutinka', async ({ page }) => {
      await page.goto('/');
      await page.locator('.pp').scrollIntoViewIfNeeded();
      const r = (await page.locator('.pp').boundingBox())!;
      await page.touchscreen.tap(r.x + r.width * 0.8, r.y + r.height * 0.3);
      await page.waitForTimeout(200);
      expect([await siule(page), new URL(page.url()).pathname]).toEqual([50, '/']);
    });

    test('vertikalus braukimas slenka puslapį ir skirtuko nejudina, tempimas už sagos – judina', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Tikrą braukimą (su puslapio slinkimu) „Playwright“ leidžia imituoti tik per „Chromium“ protokolą');
      const cdp = await page.context().newCDPSession(page);
      const braukti = async (x: number, y: number, dx: number, dy: number): Promise<void> => {
        const taskas = (d: number) => [{ x: x + dx * d, y: y + dy * d }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: taskas(0) });
        for (let i = 1; i <= 12; i += 1) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: taskas(i / 12) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      for (const p of ['/', DARBAS]) {
        for (const x of [0.75, 0.5, 0.1]) {
          await page.goto(p);
          const r = (await page.locator('.pp').boundingBox())!;
          await braukti(r.x + r.width * x, r.y + r.height * 0.6, 0, -250);
          await expect.poll(() => page.evaluate(() => scrollY), `${p}: puslapis paslinko`).toBeGreaterThan(100);
          expect(await siule(page), `${p}: braukta ties ${x * 100} %`).toBe(50);
          await expect(perziura(page).and(page.locator('[open]'))).toHaveCount(0);
        }
        await page.goto(p);
        const r = (await page.locator('.pp').boundingBox())!;
        await braukti(r.x + r.width / 2, r.y + r.height / 2, -r.width * 0.3, 0);
        expect(Math.abs((await siule(page)) - 20), `${p}: tempta už sagos`).toBeLessThan(5);
        // Saga paėjo – už jos galima tempti ir iš naujos vietos, net nuo krašto
        await braukti(r.x + r.width * ((await siule(page)) / 100), r.y + r.height / 2, r.width * 0.9, 0);
        expect(await siule(page)).toBe(100);
        await braukti(r.x + r.width - 6, r.y + r.height / 2, -r.width * 0.5, 0);
        expect(Math.abs((await siule(page)) - 50), `${p}: tempta nuo krašto`).toBeLessThan(6);
      }
    });
  });
});

test.describe('rūšių žymės', () => {
  test('pagrindinis: daugiausia šeši darbai, ne pirmo šešeto nuotraukos nesiunčiamos, kol neprireikia', async ({ page }) => {
    const nuotraukos: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/nuotraukos/')) nuotraukos.push(new URL(r.url()).pathname); });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('.poraste').scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    expect(await vardai(page)).toEqual(DARBAI.slice(0, 6).map((d) => d.pavadinimas));
    const laukia = await page.locator('template[data-kitos]').evaluate((e) => [...(e as HTMLTemplateElement).content.querySelectorAll('img')].flatMap((i) => i.srcset.split(', ').map((x) => x.split(' ')[0] ?? '')));
    expect(laukia.length).toBeGreaterThan(5);
    expect(nuotraukos.filter((x) => laukia.includes(x))).toEqual([]);

    const rodoma = page.locator('[data-rodoma][aria-live="polite"]');
    await expect(rodoma, 'atidarius nieko neskelbiama').toHaveText('');
    await page.getByRole('button', { name: 'Kita' }).click();
    await expect(rodoma).toHaveText(/^Kita\. Rodoma: \d darbai$/);
    await page.getByRole('button', { name: 'Sofos ir kampai' }).click();
    await expect(rodoma).toHaveText(/^Sofos ir kampai\. Rodoma: \d darbai$/);
    const sofos = await vardai(page);
    expect(sofos.slice(0, SOFOS.length)).toEqual(SOFOS.map((d) => d.pavadinimas).slice(0, 6));
    expect(sofos.length).toBeLessThanOrEqual(6);
    await expect(page.getByRole('button', { name: 'Sofos ir kampai' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Visi' })).toHaveAttribute('aria-pressed', 'false');
    expect(new URL(page.url()).hash, 'pagrindiniame adresas nekeičiamas').toBe('');
    await page.getByRole('button', { name: 'Visi' }).click();
    expect(await vardai(page)).toEqual(DARBAI.slice(0, 6).map((d) => d.pavadinimas));
  });

  test('visi darbai: rūšis įrašoma į adresą ir iš jo perskaitoma', async ({ page }) => {
    await page.goto('/darbai/#kedes');
    const kedes = DARBAI.filter((d) => d.rusis === 'Kėdės').map((d) => d.pavadinimas);
    await expect.poll(async () => (await vardai(page)).slice(0, kedes.length)).toEqual(kedes);
    await expect(page.getByRole('button', { name: 'Kėdės' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Foteliai' }).click();
    expect(new URL(page.url()).hash).toBe('#foteliai');
    await page.getByRole('button', { name: 'Visi' }).click();
    expect(page.url()).toMatch(/\/darbai\/$/);
    // Nežinoma rūšis adrese – rodomi visi
    await page.goto('/darbai/#tokios-nera');
    expect((await vardai(page)).length).toBeGreaterThan(DARBAI.length);
  });

  for (const width of [320, 390, 412]) {
    test(`telefone visos žymės matomos – lūžta į eilutes: ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const p of ['/', '/darbai/']) {
        await page.goto(p);
        const juosta = page.locator('.zymes');
        expect(await juosta.evaluate((e) => e.scrollWidth - e.clientWidth), 'į šoną neslenka').toBe(0);
        for (const m of await juosta.getByRole('button').all()) {
          const r = (await m.boundingBox())!;
          expect(r.x).toBeGreaterThanOrEqual(0);
          expect(r.x + r.width).toBeLessThanOrEqual(width);
        }
      }
    });
  }
});

test.describe('nuotraukų peržiūra', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('rodyklės, mygtukai, „Esc“ ir fokusas', async ({ page }) => {
    await page.goto(DARBAS);
    const miniatiuros = page.locator('.darbo-nuotraukos a[data-nuotrauka]');
    await expect(miniatiuros).toHaveCount(4);
    await miniatiuros.nth(1).click();
    const skaitiklis = page.locator('.perziura [data-skaitiklis]');
    await expect(skaitiklis).toHaveText('3 iš 5');
    await expect.poll(() => page.locator('.perziura img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(1000);
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'Tolesnė' }).click();
    await expect(skaitiklis).toHaveText('5 iš 5');
    await page.getByRole('button', { name: 'Tolesnė' }).click();
    await expect(skaitiklis).toHaveText('1 iš 5');
    await page.getByRole('button', { name: 'Ankstesnė' }).click();
    await expect(skaitiklis).toHaveText('5 iš 5');
    // Mygtukai piršto dydžio ir telpa
    for (const b of await page.locator('.perziura button').all()) {
      const r = (await b.boundingBox())!;
      expect(r.height).toBeGreaterThanOrEqual(43.5);
      expect(r.x + r.width).toBeLessThanOrEqual(390);
    }
    await page.keyboard.press('Escape');
    await expect(page.locator('.perziura')).toBeHidden();
    await expect(miniatiuros.last()).toBeFocused();
  });

  test('naršyklės „Atgal“ uždaro langą, o ne išmeta iš darbo puslapio', async ({ page }) => {
    const kelias = (): string => new URL(page.url()).pathname;
    const istorijoje = (): Promise<unknown> => page.evaluate(() => (history.state as { perziura?: number } | null)?.perziura ?? null);
    const foto = page.locator('.darbo-nuotraukos a').first();
    await page.goto('/darbai/');
    await page.locator('.darbas__nuoroda').first().click();
    await expect(foto).toBeVisible();
    await foto.click();
    await expect(perziura(page)).toBeVisible();
    await page.goBack();
    await expect(perziura(page)).toBeHidden();
    expect(kelias()).toBe(DARBAS);
    await expect(foto).toBeFocused();

    // Uždarius mygtuku ar „Esc“, perteklinio įrašo nelieka: „Atgal“ iškart grąžina į sąrašą
    for (const uzdaryti of [() => page.getByRole('button', { name: 'Uždaryti' }).click(), () => page.keyboard.press('Escape')]) {
      await foto.click();
      await expect(perziura(page)).toBeVisible();
      await uzdaryti();
      await expect(perziura(page)).toBeHidden();
      await expect.poll(istorijoje).toBeNull();
      expect(kelias()).toBe(DARBAS);
    }
    await page.goBack();
    await expect.poll(kelias).toBe('/darbai/');

    // „Pirmyn“ ir perkrovimas: langas ir istorija sutampa
    await page.goForward();
    await expect(foto).toBeVisible();
    await foto.click();
    await page.goBack();
    await expect(perziura(page)).toBeHidden();
    await page.goForward();
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('2 iš 5');
    await page.reload();
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('2 iš 5');
    await page.getByRole('button', { name: 'Uždaryti' }).click();
    await expect.poll(istorijoje).toBeNull();
    await page.goBack();
    await expect.poll(kelias).toBe('/darbai/');
  });
});

for (const kaip of ['mygtuku', '„Esc“', '„Atgal“']) {
  test(`uždarius peržiūrą ${kaip}, puslapis lieka ties paskutine žiūrėta nuotrauka`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto(`/darbai/${id(DARBAI[2]!)}/`);
    await page.locator('a.pp').click();
    await page.getByRole('button', { name: 'Ankstesnė' }).click();
    await expect(perziura(page).locator('[data-skaitiklis]')).toHaveText('6 iš 6');
    if (kaip === 'mygtuku') await page.getByRole('button', { name: 'Uždaryti' }).click(); else if (kaip === '„Esc“') await page.keyboard.press('Escape'); else await page.goBack();
    await expect(perziura(page)).toBeHidden();
    await expect.poll(() => page.evaluate(() => [history.state, history.scrollRestoration])).toEqual([null, 'auto']);
    const paskutine = page.locator('.darbo-nuotraukos a').last();
    await expect(paskutine).toBeFocused();
    await expect(paskutine).toBeInViewport({ ratio: 0.9 });
  });
}

test.describe('kvietimas vieno darbo puslapyje', () => {
  for (const width of [320, 390]) {
    test(`telefone mygtukai – vienas po kitu, per visą plotį: ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(DARBAS);
      const blokas = (await page.locator('.kvietimas .kontaktai__mygtukai').boundingBox())!;
      const mygtukai = await Promise.all((await page.locator('.kvietimas .mygtukas').all()).map((m) => m.boundingBox()));
      expect(mygtukai).toHaveLength(3);
      mygtukai.forEach((r, i) => {
        expect(r!.width).toBeCloseTo(blokas.width, 0);
        if (i > 0) expect(r!.y).toBeGreaterThan(mygtukai[i - 1]!.y + mygtukai[i - 1]!.height);
      });
    });
  }

  test('kompiuteryje skiltis limpa po antrašte, o aukštesnė už langą – apačia', async ({ page }) => {
    const kvietimas = page.locator('.kvietimas');
    const slinkti = (): Promise<void> => page.locator('.darbo-nuotraukos li').last().evaluate((e) => e.scrollIntoView({ block: 'end', behavior: 'instant' }));
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(DARBAS);
    await slinkti();
    const skiltis = (await page.locator('.darbo-tekstas').boundingBox())!;
    const antraste = (await page.locator('.antraste').boundingBox())!;
    expect(skiltis.y - antraste.y - antraste.height).toBeCloseTo(24, 0);
    await expect(kvietimas).toBeInViewport({ ratio: 1 });
    // Labai ilgas aprašymas: kvietimas vis tiek matomas
    await page.locator('.darbo-aprasas').evaluate((e) => { for (let i = 0; i < 6; i += 1) e.append(e.firstElementChild!.cloneNode(true)); });
    await page.setViewportSize({ width: 1280, height: 600 });
    await slinkti();
    await expect(kvietimas).toBeInViewport({ ratio: 1 });
    // Planšetėje – viena skiltis, niekas nelimpa
    await page.setViewportSize({ width: 820, height: 1100 });
    expect(await page.locator('.darbo-tekstas').evaluate((e) => getComputedStyle(e).position)).toBe('static');
  });
});

test.describe('pirmieji darbai', () => {
  const plociai = (page: Page): Promise<number[]> => page.locator('.darbai .darbas').evaluateAll((l) => l.map((e) => Math.round((e.getBoundingClientRect().width / e.parentElement!.clientWidth) * 100)));
  for (const [width, vienas, du, trys] of [[390, [100], [48, 48], [48, 48, 48]], [820, [49], [49, 49], [32, 32, 32]], [1280, [49], [49, 49], [32, 32, 32]]] as const) {
    test(`plytelių plotis pagal darbų skaičių: ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const [p, laukiama] of [['/vienas/darbai/', vienas], ['/be-pries/', du], ['/be-pries/darbai/', du], ['/trys/', trys]] as const) {
        await page.goto(p);
        const rasta = await plociai(page);
        expect(rasta, p).toHaveLength(laukiama.length);
        rasta.forEach((x, i) => expect(Math.abs(x - laukiama[i]!), `${p}: ${x} %`).toBeLessThanOrEqual(1));
      }
    });
  }
});

/* Fokusas matomas visur: rėmelio ir fono kontrastas – ne mažesnis kaip 3:1 */
test('fokuso rėmelis įžiūrimas ir šviesiame, ir tamsiame fone', async ({ page }) => {
  await page.addInitScript(kontrastoIrankiai);
  for (const p of ['/', '/darbai/', DARBAS, '/vienas-be-pries/', '/trys/', '/privatumas/', '/404.html']) {
    await page.goto(p);
    await page.keyboard.press('Tab');
    const blankus = await page.evaluate(() => {
      const rasti: string[] = [];
      for (const e of document.querySelectorAll<HTMLElement>('a, button, input')) {
        if (!e.checkVisibility()) continue;
        e.focus({ preventScroll: true });
        // Nuotraukų rėmelis – viduje (::after, su baltu apvadu), slankiklio – aplink visą palyginimą
        const foto = e.matches('a.pp, a.pp__sluoksnis, .darbo-nuotraukos a');
        const kas = e.matches('.pp__slankiklis') ? e.closest('.pp')! : e;
        const s = getComputedStyle(kas, foto ? '::after' : null);
        const santykis = window.kontrastas.suFonu(s.outlineColor, e.matches('.praleisti') ? document.querySelector('.antraste') : kas.parentElement);
        if (s.outlineStyle !== 'solid' || parseFloat(s.outlineWidth) < 3 || santykis < 3) rasti.push(`${e.className || e.tagName} „${(e.textContent ?? '').trim().slice(0, 30)}“: ${s.outlineStyle} ${s.outlineWidth} ${santykis.toFixed(2)}`);
      }
      return rasti;
    });
    expect.soft(blankus, p).toEqual([]);
  }
});

test.describe('be „JavaScript“', () => {
  test.use({ javaScriptEnabled: false });
  test('matoma „po“ su žyme, šeši darbai, visi kiti – darbų puslapyje, nuotraukos atsidaro', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.pp__zyme--po')).toBeVisible();
    await expect(page.locator('.pp__didinti')).toHaveCount(0);
    for (const k of ['.pp__zyme--pries', '.pp__sluoksnis--pries', '.pp__saga', '.pp__siule', '.pp__slankiklis', '.zymes', '.pp-parasas']) await expect(page.locator(k), k).toBeHidden();
    expect(await vardai(page)).toHaveLength(6);
    await page.goto('/darbai/#kedes');
    expect((await vardai(page)).length).toBeGreaterThan(DARBAI.length);
    await page.goto(DARBAS);
    await expect(page.locator('.pp__didinti')).toBeHidden();
    await page.locator('.pp a[data-nuotrauka]').click();
    expect(page.url()).toMatch(/\/nuotraukos\/[0-9a-f]+-\d+\.webp$/);
  });
});

test('kol darbų nėra: viršus be nuotraukos, skambinti galima, į darbus niekas neveda', async ({ page }) => {
  await page.goto('/be-darbu/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minkštų baldų pertraukimas');
  await expect(page.locator('.pp, .darbai, .zymes, a[href^="/darbai/"], a[href="#darbai"]')).toHaveCount(0);
  await expect(page.locator('.virsus a[href="tel:+37060000001"]')).toBeVisible();
  await page.goto('/be-darbu/darbai/');
  await expect(page.getByText('Darbų nuotraukų čia dar nėra.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Rašyti el. laišką' })).toBeVisible();
});
