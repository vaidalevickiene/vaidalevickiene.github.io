/* Svetainės būklės puslapis, talpos rodiklis ir įkėlimo kontrolė administravimo lange. Būklės duomenys ir
   „GitHub“ atsakymai – pakeisti (cms.ts), į tinklą nesikreipiama. */
import { expect, test, type Page } from '@playwright/test';
import { NEPUBLIKUOTA, apsimesti, atidarytiCms, busena, prisijungimoLangas, prisijungti } from './cms.ts';

const eilute = (page: Page, id: string) => page.locator(`[data-eilute="${id}"] [data-sakinys]`);

test.describe('būklės puslapis', () => {
  test('viskas gerai', async ({ page }) => {
    const klaidos: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') klaidos.push(m.text()); });
    const uzklausos = await apsimesti(page, busena(0.13));
    await page.goto('/admin/bukle/');
    await expect(page.locator('[data-isvada]')).toHaveText('Viskas gerai.');
    await expect(page.locator('[data-uzimta]')).toHaveText('Užimta 127 MB iš 980 MB (13 %).');
    await expect(page.locator('[data-laisva]')).toHaveText('Laisva 853 MB – dar tilptų apie 2 100 nuotraukų.');
    await expect(page.locator('[data-talpos-busena]')).toHaveText('Vietos pakanka.');
    await expect(page.locator('[data-dydis="nuotraukos"]')).toHaveText('121 MB');
    await expect(page.locator('[data-kiekis="nuotraukos"]')).toHaveText('312 nuotraukų, 78 darbai');
    await expect(eilute(page, 'publikavimas')).toHaveText('Paskutinis išsaugojimas publikuotas. Lankytojai mato 2026 m. liepos 27 d. 09:12 versiją.');
    await expect(page.locator('[data-eilute]'), 'savo domeno dar nėra – nėra ir jo eilutės').toHaveCount(1);
    await expect(page.locator('.bukle__techninis')).not.toHaveAttribute('open');
    await page.locator('summary').click();
    await expect(page.locator('[data-saugykla]')).toHaveText('42 MB');
    await expect(page.locator('[data-irasas] a')).toHaveText('1e13eb3');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    // Juostos dalys – proporcingos visai ribai
    const juosta = await page.locator('.vieta__juosta').evaluate((e) => e.clientWidth);
    const dalys = await page.locator('[data-juosta]').evaluateAll((l) => l.reduce((s, e) => s + e.getBoundingClientRect().width, 0));
    expect(dalys / juosta).toBeCloseTo(0.13, 1);
    expect(uzklausos.api).toHaveLength(2);
    expect(uzklausos.kitos).toEqual([]);
    expect(klaidos).toEqual([]);
  });

  for (const [dalis, isvada, talpa] of [
    [0.75, 'Reikia dėmesio: mažėja vietos.', 'Vietos mažėja.'],
    [0.93, 'Reikia dėmesio: baigiasi vieta.', 'Vieta baigiasi – ištrinkite senus darbus.'],
  ] as const) {
    test(`užimta ${dalis * 100} %`, async ({ page }) => {
      await apsimesti(page, busena(dalis));
      await page.goto('/admin/bukle/');
      await expect(page.locator('[data-isvada]')).toHaveText(isvada);
      await expect(page.locator('[data-talpos-busena]')).toHaveText(talpa);
    });
  }

  test('nepublikuota dėl vietos', async ({ page }) => {
    await apsimesti(page, busena(0.97), 'talpa');
    await page.goto('/admin/bukle/');
    await expect(page.locator('[data-isvada]')).toHaveText(/^Svetainė neatnaujinama: viršyta talpa\./);
    await expect(page.locator('[data-talpos-busena]')).toHaveText('Svetainė neatnaujinama, kol neatlaisvinsite vietos.');
    await expect(page.locator('[data-laisva]')).toHaveText('Tiek užima lankytojų matoma versija, o paskutinis išsaugojimas nebetilpo.');
    await expect(page.locator('[data-kiekis="nuotraukos"]')).toHaveText('2 328 nuotraukos, 582 darbai');
    await expect(eilute(page, 'publikavimas')).toContainText(`Nepavyko – viršyta talpa. ${NEPUBLIKUOTA}`);
    await expect(eilute(page, 'publikavimas').getByRole('link')).toHaveAttribute('href', /actions\/runs\/7$/);
  });

  test('„GitHub“ nepasiekiama – talpa vis tiek rodoma', async ({ page }) => {
    await apsimesti(page, busena(0.13), 'neveikia');
    await page.goto('/admin/bukle/');
    await expect(eilute(page, 'publikavimas')).toHaveText(/^Nepavyko patikrinti, bandykite vėliau\. Lankytojai mato/);
    await expect(page.locator('[data-uzimta]')).toBeVisible();
    await expect(page.locator('[data-isvada]')).toContainText('nepavyko patikrinti');
  });

  test('„GitHub“ vėluoja – talpa rodoma nelaukiant', async ({ page }) => {
    await apsimesti(page, busena(0.13));
    await page.route('https://api.github.com/**', () => { /* neatsako */ });
    await page.goto('/admin/bukle/');
    await expect(page.locator('[data-uzimta]')).toHaveText('Užimta 127 MB iš 980 MB (13 %).');
    await expect(page.locator('[data-isvada]')).toHaveText('Tikrinama…');
  });

  test('talpos duomenų nėra – kita vis tiek rodoma', async ({ page }) => {
    await apsimesti(page, null);
    await page.goto('/admin/bukle/');
    await expect(page.locator('[data-talpos-klaida]')).toBeVisible();
    await expect(page.locator('[data-talpos-duomenys]')).toBeHidden();
    await expect(eilute(page, 'publikavimas')).toHaveText('Paskutinis išsaugojimas publikuotas.');
  });

  test.describe('be „JavaScript“', () => {
    test.use({ javaScriptEnabled: false });
    test('paaiškinta, kodėl nieko nerodoma', async ({ page }) => {
      await page.goto('/admin/bukle/');
      await expect(page.locator('noscript p')).toContainText('Būklei parodyti reikia „JavaScript“');
      await expect(page.locator('noscript p')).toBeVisible();
      await expect(page.getByText('Tikrinama…').first()).toBeHidden();
    });
  });
});

/* CMS bandomoji saugykla yra naršyklės failų sistemoje – „Playwright“ „WebKit“ jos neturi */
test.describe('administravimo langas', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'CMS bandomajai saugyklai reikia „Chromium“');
  const rodiklis = (page: Page) => page.locator('#talpos-rodiklis');

  for (const [width, height] of [[390, 844], [820, 1180], [1280, 800]] as const) {
    test.describe(`${width}×${height}`, () => {
      test.use({ viewport: { width, height }, hasTouch: width < 1000, isMobile: width < 1000 });

      test('rodiklis matomas prisijungus ir nieko neuždengia', async ({ page }) => {
        const uzklausos = await apsimesti(page, busena(0.13));
        await prisijungimoLangas(page);
        await prisijungti(page).waitFor();
        await page.waitForTimeout(1500);
        await expect(rodiklis(page), 'neprisijungus nerodomas').toHaveCount(0);
        expect(uzklausos.api).toEqual([]);

        await prisijungti(page).click();
        await expect(rodiklis(page)).toHaveText('✓Talpa 13 %');
        await expect(rodiklis(page)).toHaveAttribute('href', '/admin/bukle/');
        await expect(rodiklis(page)).toHaveAttribute('target', '_blank');
        for (const kelias of ['#/', '#/collections/darbai', '#/collections/darbai/new', '#/assets', '#/collections/_singletons/entries/kontaktai']) {
          await page.goto(`/admin/${kelias}`);
          await page.waitForTimeout(600);
          await expect(rodiklis(page), kelias).toBeVisible();
          const r = await page.evaluate(() => {
            const juosta = (document.getElementById('talpos-rodiklis') as HTMLElement).getBoundingClientRect();
            const uzdengti = [...document.querySelectorAll('button, a, input, [role="button"]')]
              .filter((e) => e.id !== 'talpos-rodiklis' && getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().bottom > juosta.top + 0.5)
              .map((e) => e.outerHTML.slice(0, 120));
            return { aukstis: juosta.height, plotis: juosta.width, cms: (document.getElementById('nc-root') as HTMLElement).getBoundingClientRect().bottom - juosta.top, uzdengti };
          });
          expect(r, kelias).toEqual({ aukstis: width < 1000 ? 44 : 32, plotis: width, cms: 0, uzdengti: [] });
        }
        // Publikavimo būsena klausiama ne dažniau kaip kas 10 min. (kiekvienas goto čia lango neperkrauna)
        expect(uzklausos.api).toHaveLength(1);
      });

      test('kai vietos neužtenka, įrašas su nuotrauka neišsaugomas', async ({ page }) => {
        await apsimesti(page, busena(0.99999));
        await atidarytiCms(page);
        await naujasDarbas(page);
        const pranesimas = page.getByRole('alert').filter({ hasText: 'Neišsaugota – trūksta vietos.' });
        await expect(pranesimas).toContainText(/Laisva 0,1\sMB, reikia apie \d(?:,\d)?\sMB\. Kelkite mažiau/);
        await expect(pranesimas).toBeInViewport({ ratio: 1 });
        await expect(rodiklis(page)).toHaveText('!Talpa 99 % – vieta baigiasi');
        expect(await irasai(page)).toEqual([]);
      });
    });
  }

  test('kai vietos užtenka arba būklė nežinoma – išsaugoma', async ({ page }) => {
    await apsimesti(page, busena(0.5));
    await atidarytiCms(page);
    await naujasDarbas(page);
    await expect.poll(() => irasai(page)).toEqual(['2026-07-20-bandomasis-azuolinis-kreslas/foto.webp', '2026-07-20-bandomasis-azuolinis-kreslas/index.yml']);

    await page.route('**/admin/busena.json', (r) => r.abort());
    await page.reload(); // CMS prisijungimą prisimena
    await page.locator('#nc-root nav, #nc-root main').first().waitFor();
    await naujasDarbas(page, 'Antras');
    await expect.poll(() => irasai(page)).toContain('2026-07-20-antras/index.yml');
    await expect(rodiklis(page), 'be talpos duomenų rodiklio nėra').toHaveCount(0);
  });

  for (const [dalis, github, tekstas, lygis] of [
    [0.75, 'gerai', '!Talpa 75 % – vietos mažėja', 'demesio'],
    [0.97, 'talpa', '✕Talpa 97 % – svetainė neatnaujinama', 'klaida'],
    [0.13, 'neveikia', '✓Talpa 13 %', 'gerai'],
  ] as const) {
    test(`rodiklis: ${dalis * 100} %, „GitHub“ – ${github}`, async ({ page }) => {
      await apsimesti(page, busena(dalis), github);
      await atidarytiCms(page);
      await expect(rodiklis(page)).toHaveText(tekstas);
      await expect(rodiklis(page)).toHaveAttribute('data-lygis', lygis);
    });
  }

});

async function naujasDarbas(page: Page, vardas = 'Bandomasis ąžuolinis krėslas'): Promise<void> {
  await page.goto('/admin/#/collections/darbai/new');
  await page.getByRole('textbox', { name: 'Pavadinimas' }).fill(vardas);
  await page.locator('input[type="date"]').first().fill('2026-07-20');
  await page.getByRole('radio', { name: 'Kėdės' }).click();
  await page.locator('[data-key-path="nuotraukos"] input[type="file"]').first().setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: await paveikslas(page) });
  await expect(page.locator('[data-key-path^="nuotraukos"] img[src^="blob:"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
}

/** Triukšmas: jo suspausti beveik neįmanoma, todėl failas – tikroviško dydžio. */
async function paveikslas(page: Page): Promise<Buffer> {
  return Buffer.from(await page.evaluate(() => {
    const d = Object.assign(document.createElement('canvas'), { width: 700, height: 500 });
    const k = d.getContext('2d') as CanvasRenderingContext2D;
    const v = k.createImageData(d.width, d.height);
    for (let i = 0; i < v.data.length; i += 4) { v.data.fill(Math.random() * 256, i, i + 3); v.data[i + 3] = 255; }
    k.putImageData(v, 0, 0);
    return (d.toDataURL('image/png').split(',')[1] ?? '');
  }), 'base64');
}

/** Bandomosios CMS saugyklos failai – naršyklės failų sistemoje (OPFS). */
const irasai = (page: Page): Promise<string[]> => page.evaluate(async () => {
  try {
    let k = await navigator.storage.getDirectory();
    for (const v of ['sveltia-cms-test', 'src', 'darbai']) k = await k.getDirectoryHandle(v);
    const rasti: string[] = [];
    const eik = async (d: FileSystemDirectoryHandle, pradzia: string): Promise<void> => {
      for await (const [v, h] of d as unknown as AsyncIterable<[string, FileSystemHandle]>) {
        if (h.kind === 'directory') await eik(h as FileSystemDirectoryHandle, `${pradzia}${v}/`);
        else rasti.push(pradzia + v);
      }
    };
    await eik(k, '');
    return rasti.sort();
  } catch { return []; }
});
