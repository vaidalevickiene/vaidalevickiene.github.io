/* Kas veikia paspaudus: palyginimas „prieš ir po“, rūšių žymės, nuotraukų peržiūra – ir kas lieka be „JavaScript“ */
import { expect, test, type Page } from '@playwright/test';
import { DARBAI, id } from './pavyzdziai/darbai.mjs';

const DARBAS = `/darbai/${id(DARBAI[0]!)}/`;
const SOFOS = DARBAI.filter((d) => d.rusis === 'Sofos ir kampai');
const vardai = (page: Page): Promise<string[]> => page.locator('[data-darbai] .darbas__vardas').allTextContents();
const siule = (page: Page): Promise<number> => page.locator('.pp').evaluate((e) => parseFloat(e.style.getPropertyValue('--x')));

test.describe('palyginimas „prieš ir po“', () => {
  test('klaviatūra: rodyklės stumdo siūlę ir nukerpa nuotrauką „prieš“', async ({ page }) => {
    await page.goto('/');
    const slankiklis = page.getByRole('slider', { name: 'Palyginimas prieš ir po: slinkite į kairę arba į dešinę' });
    await slankiklis.focus();
    for (let i = 0; i < 10; i += 1) await page.keyboard.press('ArrowRight');
    expect(await siule(page)).toBe(60);
    const r = await page.evaluate(() => {
      const pp = document.querySelector('.pp')!.getBoundingClientRect();
      const saga = document.querySelector('.pp__saga')!.getBoundingClientRect();
      return { saga: (saga.left + saga.width / 2 - pp.left) / pp.width, kirpimas: getComputedStyle(document.querySelector('.pp__sluoksnis--pries')!).clipPath };
    });
    expect(r.saga).toBeCloseTo(0.6, 2);
    expect(r.kirpimas).toMatch(/^inset\(0(?:px)? (?:40%|calc\(40%\)|calc\(100% - 60%\)) 0(?:px)? 0(?:px)?\)$/);
    await page.keyboard.press('Home');
    expect(await siule(page)).toBe(0);
    await page.keyboard.press('End');
    expect(await siule(page)).toBe(100);
  });

  test('pelė: tempiant sagą siūlė eina paskui', async ({ page }) => {
    await page.goto('/');
    const r = (await page.locator('.pp').boundingBox())!;
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * 0.2, r.y + r.height / 2, { steps: 5 });
    await page.mouse.up();
    expect(Math.abs((await siule(page)) - 20)).toBeLessThan(5);
  });

  test('vieno darbo puslapyje slankiklis neatidaro peržiūros, o klaviatūra ji pasiekiama', async ({ page }) => {
    await page.goto(DARBAS);
    await page.locator('.pp').click({ position: { x: 60, y: 60 } });
    await expect(page.locator('.perziura')).toBeHidden();
    await page.locator('.pp a[data-nuotrauka]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.perziura [data-skaitiklis]')).toHaveText('1 iš 5');
    await expect(page.locator('.perziura img')).toHaveAttribute('alt', 'Fotelis, žalias aksomas – po pertraukimo');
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

    await page.getByRole('button', { name: 'Sofos ir kampai' }).click();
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

  test.describe('telefone', () => {
    test.use({ viewport: { width: 390, height: 844 } });
    test('iš adreso perskaityta rūšis žymių juostoje matoma', async ({ page }) => {
      await page.goto('/darbai/#kedes');
      await expect(page.getByRole('button', { name: 'Kėdės' })).toBeInViewport({ ratio: 1 });
    });
  });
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
    await page.getByRole('button', { name: 'Kita' }).click();
    await expect(skaitiklis).toHaveText('5 iš 5');
    await page.getByRole('button', { name: 'Kita' }).click();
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
});

test.describe('be „JavaScript“', () => {
  test.use({ javaScriptEnabled: false });
  test('matoma „po“ su žyme, šeši darbai, visi kiti – darbų puslapyje, nuotraukos atsidaro', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.pp__zyme--po')).toBeVisible();
    for (const k of ['.pp__zyme--pries', '.pp__sluoksnis--pries', '.pp__saga', '.pp__siule', '.pp__slankiklis', '.zymes', '.pp-parasas']) await expect(page.locator(k), k).toBeHidden();
    expect(await vardai(page)).toHaveLength(6);
    await page.goto('/darbai/#kedes');
    expect((await vardai(page)).length).toBeGreaterThan(DARBAI.length);
    await page.goto(DARBAS);
    await page.locator('.pp a[data-nuotrauka]').click();
    expect(page.url()).toMatch(/\/nuotraukos\/[0-9a-f]+-\d+\.webp$/);
  });
});

test('kol darbų nėra: viršus be nuotraukos, skambinti galima, meniu „Darbai“ veda į sakinį', async ({ page }) => {
  await page.goto('/be-darbu/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minkštų baldų pertraukimas');
  await expect(page.locator('.pp, .darbai, .zymes')).toHaveCount(0);
  await expect(page.locator('.virsus a[href="tel:+37060000001"]')).toBeVisible();
  await page.goto('/be-darbu/darbai/');
  await expect(page.getByText('Darbų nuotraukos bus įkeltos netrukus.')).toBeVisible();
});
