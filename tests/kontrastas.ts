/* Kontrasto skaičiavimas puslapyje (pagal svetainės audito kodą). Įdedama į puslapį per addInitScript, todėl funkcija
   negali naudoti nieko iš šio failo. */
export interface Kontrastas {
  /** Spalvos ir elemento fono santykis (1–21). Pusiau permatomi fonai sudedami; nuotraukos nevertinamos. */
  suFonu: (spalva: string, e: Element | null) => number;
}
declare global { interface Window { kontrastas: Kontrastas } }

export const kontrastoIrankiai = (): void => {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const skaityti = (spalva: string): [number, number, number, number] => {
    c.clearRect(0, 0, 1, 1);
    c.fillStyle = spalva;
    c.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = c.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const skaistis = (rgb: number[]): number => {
    const [r = 0, g = 0, b = 0] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const fonas = (e: Element | null): number[] => {
    if (!e) return [255, 255, 255];
    const [r, g, b, a] = skaityti(getComputedStyle(e).backgroundColor);
    if (a > 0.99) return [r, g, b];
    const po = fonas(e.parentElement);
    return [r, g, b].map((v, i) => v * a + (po[i] ?? 0) * (1 - a));
  };
  window.kontrastas = {
    suFonu: (spalva, e) => {
      const [x, y] = [skaistis(skaityti(spalva).slice(0, 3)), skaistis(fonas(e))];
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    },
  };
};
