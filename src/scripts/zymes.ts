/* Darbų rūšių žymės (DarbuSarasas.astro). Be „JavaScript“ žymių nėra, o rodomi visi puslapyje įrašyti darbai. */
for (const sritis of document.querySelectorAll<HTMLElement>('[data-darbai]')) {
  const tinklas = sritis.querySelector<HTMLElement>('.darbai');
  const mygtukai = [...sritis.querySelectorAll<HTMLButtonElement>('[data-zyme]')];
  if (!tinklas || !mygtukai.length) continue;

  // Laukiančios plytelės priklauso kitam dokumentui, todėl jų nuotraukos pradedamos siųsti tik įdėjus į tinklelį
  const laukia = sritis.querySelector<HTMLTemplateElement>('[data-kitos]');
  const plyteles = [...tinklas.children, ...(laukia ? laukia.content.children : [])] as HTMLElement[];
  const kiek = Number(sritis.dataset['kiek'] ?? Infinity);
  const adrese = 'adrese' in sritis.dataset;

  const rodyti = (rusis: string): void => {
    for (const m of mygtukai) m.setAttribute('aria-pressed', String(m.dataset['zyme'] === rusis));
    tinklas.replaceChildren(...plyteles.filter((p) => !rusis || p.dataset['rusis'] === rusis).slice(0, kiek));
  };
  const isAdreso = (): string => {
    const rusis = decodeURIComponent(location.hash.slice(1));
    return mygtukai.some((m) => m.dataset['zyme'] === rusis) ? rusis : '';
  };

  for (const m of mygtukai) {
    m.addEventListener('click', () => {
      const rusis = m.dataset['zyme'] ?? '';
      rodyti(rusis);
      // replaceState: mygtukas „Atgal“ grąžina į ankstesnį puslapį, o ne per visas spaustas žymes
      if (adrese) history.replaceState(null, '', rusis ? `#${rusis}` : location.pathname + location.search);
    });
  }
  if (adrese) {
    const pagalAdresa = (): void => {
      rodyti(isAdreso());
      // Telefone žymių juosta slenka į šoną – pasirinktoji turi būti matoma
      const m = mygtukai.find((x) => x.dataset['zyme'] === isAdreso());
      if (m?.parentElement) m.parentElement.scrollLeft += m.getBoundingClientRect().left - (m.parentElement.clientWidth - m.offsetWidth) / 2;
    };
    if (isAdreso()) pagalAdresa();
    window.addEventListener('hashchange', pagalAdresa);
  }
}
