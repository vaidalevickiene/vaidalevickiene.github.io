/* Vieno darbo puslapio dešinė skiltis kompiuteryje „limpa“ po antrašte (priedai.css, .darbo-tekstas). Kai ji aukštesnė už
   langą, lipti turi ne viršus, o apačia – kitaip kvietimas liktų už ekrano. Tam stiliams reikia skilties aukščio. */
const skiltis = document.querySelector<HTMLElement>('.darbo-tekstas');
if (skiltis) new ResizeObserver(() => skiltis.style.setProperty('--aukstis', `${skiltis.offsetHeight}px`)).observe(skiltis);
