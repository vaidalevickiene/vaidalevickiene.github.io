export interface Pavyzdys { data: string; pavadinimas: string; rusis: string; scena: string; spalva: string; nuotraukos: number; pries?: boolean; aprasas?: string }
export const DARBAI: Pavyzdys[];
export const id: (d: Pavyzdys) => string;
export const KONTAKTAI: { facebook: string };
