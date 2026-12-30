/* „Prieš ir po“ palyginimas: slankiklio reikšmė – kintamasis --x, ties kuriuo nukerpama nuotrauka „prieš“. */
for (const pp of document.querySelectorAll<HTMLElement>('[data-palyginimas]')) {
  const slankiklis = pp.querySelector<HTMLInputElement>('.pp__slankiklis');
  const nustatyti = (): void => pp.style.setProperty('--x', `${slankiklis?.value ?? 50}%`);
  slankiklis?.addEventListener('input', nustatyti);
  // Grįžus atgal ar perkrovus puslapį, naršyklė gali prisiminti ankstesnę reikšmę
  nustatyti();
  window.addEventListener('pageshow', nustatyti);
}
