export type Rusis = 'pilnas' | 'tuscias' | 'be-darbu' | 'vienas' | 'vienas-be-pries' | 'be-pries' | 'trys' | 'pasirinktas';
export const TELEFONO: { IFD0: Record<string, string>; IFD3: Record<string, string> };
export function paruostiTurini(rusis: Rusis, vardas?: string, netvarkingi?: boolean): Promise<Record<string, string>>;
