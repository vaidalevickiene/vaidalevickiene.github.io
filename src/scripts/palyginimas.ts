/* „Prieš ir po“ palyginimas: slankiklio reikšmė – kintamasis --x, ties kuriuo nukerpama nuotrauka „prieš“. */

/** Rodyklės žingsnis. Pats slankiklis juda po 1, kad tempiama siūlė eitų tolygiai. */
const ZINGSNIS = 5;
const KRYPTYS: Record<string, number> = { ArrowRight: ZINGSNIS, ArrowUp: ZINGSNIS, ArrowLeft: -ZINGSNIS, ArrowDown: -ZINGSNIS };

for (const pp of document.querySelectorAll<HTMLElement>('[data-palyginimas]')) {
  const slankiklis = pp.querySelector<HTMLInputElement>('.pp__slankiklis');
  if (!slankiklis) continue;
  const nustatyti = (): void => {
    pp.style.setProperty('--x', `${slankiklis.value}%`);
    slankiklis.setAttribute('aria-valuetext', `Rodoma ${slankiklis.value}\u00a0% nuotraukos „prieš“`);
  };
  slankiklis.addEventListener('input', nustatyti);
  slankiklis.addEventListener('keydown', (e) => {
    const pokytis = KRYPTYS[e.key];
    // Su „Alt“ ar „Ctrl“ rodyklė – naršyklės komanda, pvz., „Atgal“
    if (!pokytis || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    slankiklis.valueAsNumber += pokytis; // už 0–100 ribų neišleidžia pati naršyklė
    nustatyti();
  });
  // Grįžus atgal ar perkrovus puslapį, naršyklė gali prisiminti ankstesnę reikšmę
  nustatyti();
  window.addEventListener('pageshow', nustatyti);
}
