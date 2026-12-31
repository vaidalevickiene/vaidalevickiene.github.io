/* Nuotraukų peržiūros langas: klaviatūra (rodyklės, „Esc“), braukimas, skaitiklis, naršyklės „Atgal“.
   Atidarytas langas – atskiras naršyklės istorijos įrašas su būsena { perziura: nuotraukos nr. }: „Atgal“ langą
   uždaro, o uždarius kitaip, įrašas iš istorijos atsukamas. Perkrovus puslapį ar paspaudus „Pirmyn“ – vėl atidaromas.
   Be JavaScript miniatiūra tiesiog atveria didelę nuotrauką. */
const langas = document.querySelector<HTMLDialogElement>('.perziura');
const nuorodos = [...document.querySelectorAll<HTMLAnchorElement>('[data-nuotrauka]')];

if (langas && nuorodos.length && typeof langas.showModal === 'function') {
  const rasti = <E extends HTMLElement>(zyme: string): E => langas.querySelector<E>(zyme) as E;
  const vaizdas = rasti<HTMLImageElement>('[data-didele]');
  const skaitiklis = rasti('[data-skaitiklis]');
  let dabar = 0;

  const rodyti = (nr: number): void => {
    dabar = (nr + nuorodos.length) % nuorodos.length;
    const a = nuorodos[dabar] as HTMLAnchorElement;
    // Ankstesnė nuotrauka nerodoma, kol naujoji siunčiama
    vaizdas.removeAttribute('src');
    vaizdas.src = a.href;
    vaizdas.alt = a.querySelector('img')?.alt ?? '';
    skaitiklis.textContent = `${dabar + 1} iš ${nuorodos.length}`;
    const kita = nuorodos[(dabar + 1) % nuorodos.length];
    if (kita && nuorodos.length > 1) new Image().src = kita.href;
  };

  const istorijoje = (): number | undefined => (history.state as { perziura?: number } | null)?.perziura;
  const pagalIstorija = (): void => {
    const nr = istorijoje();
    if (nr === undefined) { history.scrollRestoration = 'auto'; langas.close(); return; }
    rodyti(nr);
    if (!langas.open) langas.showModal();
  };

  nuorodos.forEach((a, i) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    // Uždarius puslapis lieka ties paskutine žiūrėta nuotrauka, o ne grąžinamas ten, kur buvo atidarant
    history.scrollRestoration = 'manual';
    history.pushState({ perziura: i }, '');
    pagalIstorija();
  }));
  window.addEventListener('popstate', pagalIstorija);
  rasti('.perziura__apacia').hidden = nuorodos.length < 2;
  rasti('[data-ankstesne]').addEventListener('click', () => rodyti(dabar - 1));
  rasti('[data-tolesne]').addEventListener('click', () => rodyti(dabar + 1));
  rasti('[data-uzdaryti]').addEventListener('click', () => langas.close());
  langas.addEventListener('close', () => {
    nuorodos[dabar]?.focus();
    if (istorijoje() !== undefined) history.back();
  });
  langas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') rodyti(dabar - 1);
    if (e.key === 'ArrowRight') rodyti(dabar + 1);
  });

  let pradzia: Touch | null = null;
  const sritis = rasti('.perziura__foto');
  sritis.addEventListener('touchstart', (e) => { pradzia = e.touches.length === 1 ? (e.touches[0] as Touch) : null; }, { passive: true });
  sritis.addEventListener('touchend', (e) => {
    const galas = e.changedTouches[0];
    // Priartinta nuotrauka stumdoma, o ne verčiama
    if (!pradzia || !galas || nuorodos.length < 2 || (window.visualViewport?.scale ?? 1) > 1.05) return;
    const dx = galas.clientX - pradzia.clientX;
    const dy = galas.clientY - pradzia.clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) rodyti(dabar + (dx < 0 ? 1 : -1));
    pradzia = null;
  }, { passive: true });
  if (istorijoje() !== undefined) pagalIstorija();
}
