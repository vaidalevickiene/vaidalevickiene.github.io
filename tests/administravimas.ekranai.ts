/* Užsakovės kelias telefonu: naujas darbas su nuotraukomis, pataisymas, ištrynimas. CMS dirba su vietine saugykla
   naršyklės failų sistemoje (cms.ts), todėl matyti tikri failai, kokie patektų į repozitoriją. */
import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';
import { apsimesti, atidarytiVietineSaugykla, busena, vietiniaiFailai } from './cms.ts';

test.skip(({ browserName }) => browserName !== 'chromium', '„Playwright“ „WebKit“ neturi naršyklės failų sistemos');
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, actionTimeout: 10_000 });

const NAUJAS = '2026-12-29-kampine-sofa-pilku-audiniu';
const irasai = async (page: Page): Promise<string[]> => [...(await vietiniaiFailai(page, 'src/darbai')).keys()];
const yaml = async (page: Page): Promise<string> => (await vietiniaiFailai(page, 'src/darbai')).get(`${NAUJAS}/index.yml`)?.toString() ?? '';

/** Telefono nuotrauka: pasukta tik EXIF žyma, su fotografavimo vieta. Piešinys, ne tikra nuotrauka. */
async function foto(vardas: string, plotis: number, aukstis: number, pasukta = false): Promise<{ name: string; mimeType: string; buffer: Buffer }> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${plotis}" height="${aukstis}"><rect width="100%" height="100%" fill="#c9b8a0"/><rect width="50%" height="50%" fill="#1f6f6b"/></svg>`;
  const s = sharp(Buffer.from(svg)).jpeg({ quality: 90 }).withExif({ IFD0: { Make: 'Telefonas' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '55/1 50/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '21/1 15/1 0/1' } });
  return { name: vardas, mimeType: 'image/jpeg', buffer: await (pasukta ? s.withMetadata({ orientation: 6 }) : s).toBuffer() };
}

test('naujas darbas su trimis nuotraukomis ir „prieš“, pataisymas, ištrynimas', async ({ page }) => {
  await apsimesti(page, busena(0.13));
  await atidarytiVietineSaugykla(page, {
    'src/darbai/2026-01-05-senas-darbas/index.yml': 'pavadinimas: Senas darbas\nrusis: Kita\nnuotraukos:\n  - a.webp\ndata: 2026-01-05\n',
    'src/data/kontaktai.yml': 'telefonas: "+37060000001"\n',
  });

  await test.step('naujas darbas', async () => {
    await page.goto('/admin/#/collections/darbai/new');
    await page.getByRole('textbox', { name: 'Pavadinimas' }).fill('Kampinė sofa pilku audiniu');
    await page.getByRole('radio', { name: 'Sofos ir kampai' }).click();
    await page.locator('[data-key-path="nuotraukos"] input[type="file"]').first().setInputFiles([await foto('IMG_0001.JPG', 4032, 3024, true), await foto('IMG_0002.JPG', 4032, 3024), await foto('Nuotrauka ąčę.jpg', 640, 480)]);
    await expect(page.locator('[data-key-path^="nuotraukos"] img[src^="blob:"]')).toHaveCount(3);
    await page.locator('[data-key-path="pries"] input[type="file"]').first().setInputFiles(await foto('IMG_0003.JPG', 3024, 4032));
    await page.locator('[data-key-path="aprasas"]').scrollIntoViewIfNeeded(); // CMS nuotrauką rodo tik patekusią į ekraną
    await expect(page.locator('[data-key-path="pries"] img[src^="blob:"]').first()).toBeVisible();
    await page.getByRole('textbox', { name: 'Aprašymas' }).fill('Pirmas sakinys.\n\nAntras sakinys.');
    await page.locator('input[type="date"]').first().fill('2026-12-29');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => irasai(page)).toContain(`${NAUJAS}/index.yml`);
  });

  await test.step('į repozitoriją patenka sumažintos, teisingai pasuktos nuotraukos be fotografavimo vietos', async () => {
    const failai = await vietiniaiFailai(page, 'src/darbai');
    const nuotraukos = [...failai].filter(([k]) => k.startsWith(NAUJAS) && k.endsWith('.webp'));
    expect(nuotraukos.map(([k]) => k.slice(NAUJAS.length + 1))).toEqual(['img_0001.webp', 'img_0002.webp', 'img_0003.webp', 'nuotrauka-ace.webp']);
    const duomenys = await Promise.all(nuotraukos.map(async ([, b]) => { const m = await sharp(b).metadata(); return [m.width, m.height, m.exif, m.orientation]; }));
    expect(duomenys).toEqual([[1200, 1600, undefined, undefined], [1600, 1200, undefined, undefined], [1200, 1600, undefined, undefined], [640, 480, undefined, undefined]]);
    const y = await yaml(page);
    expect(y).toMatch(/^pavadinimas: Kampinė sofa pilku audiniu$/m);
    expect(y).toMatch(/^rusis: Sofos ir kampai$/m);
    expect(y).toMatch(/^nuotraukos:\n\s+- img_0001\.webp\n\s+- img_0002\.webp\n\s+- nuotrauka-ace\.webp$/m);
    expect(y).toMatch(/^pries: img_0003\.webp$/m);
    expect(y).toMatch(/^data: ['"]?2026-12-29['"]?$/m);
  });

  await test.step('pataisymas: naujas pavadinimas adreso nekeičia', async () => {
    await page.goto('/admin/#/collections/darbai');
    await page.getByText('Kampinė sofa pilku audiniu').first().click();
    const vardas = page.getByRole('textbox', { name: 'Pavadinimas' });
    await expect(vardas).toHaveValue('Kampinė sofa pilku audiniu');
    await vardas.fill('Kampinė sofa');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => yaml(page)).toMatch(/^pavadinimas: Kampinė sofa$/m);
    expect((await irasai(page)).filter((x) => x.endsWith('.yml'))).toEqual(['2026-01-05-senas-darbas/index.yml', `${NAUJAS}/index.yml`]);
  });

  await test.step('ištrynus darbą, ištrinamos ir jo nuotraukos', async () => {
    await page.goto('/admin/#/collections/darbai');
    await page.getByText('Kampinė sofa').first().click();
    await page.getByRole('button', { name: 'Show Editor Options' }).click();
    await page.getByRole('menuitem', { name: 'Delete Entry' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => irasai(page)).toEqual(['2026-01-05-senas-darbas/index.yml']);
  });
});

test('darbas pradžios puslapio viršuje pasirenkamas iš sąrašo, o įrašomas jo adresas', async ({ page }) => {
  await apsimesti(page, busena(0.13));
  await atidarytiVietineSaugykla(page, {
    'src/darbai/2026-01-05-senas-darbas/index.yml': 'pavadinimas: Senas darbas\nrusis: Kita\nnuotraukos:\n  - a.webp\ndata: 2026-01-05\n',
    'src/darbai/2026-03-01-kitas/index.yml': 'pavadinimas: Kitas\nrusis: Kita\nnuotraukos:\n  - a.webp\ndata: 2026-03-01\n',
    'src/data/pradzia.yml': 'sakinys: Sakinys.\nvietove: Vieta\n',
  });
  await page.goto('/admin/#/collections/_singletons/entries/pradzia');
  await expect(page.getByRole('textbox', { name: 'Vietovė' })).toHaveValue('Vieta');
  await page.locator('[data-key-path="darbas"] button[aria-haspopup="listbox"], [data-key-path="darbas"] [role="combobox"]').first().click();
  await page.getByRole('option', { name: /Senas darbas/ }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await vietiniaiFailai(page, 'src/data')).get('pradzia.yml')?.toString() ?? '').toMatch(/^darbas: 2026-01-05-senas-darbas$/m);
});
