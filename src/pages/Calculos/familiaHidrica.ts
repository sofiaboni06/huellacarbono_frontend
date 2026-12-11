/**
 * Familia de la huella hídrica.
 * Abuelo: Calculadora. Padre: Huella hídrica. Hijos: el procedimiento de
 * cálculo, los reportes guardados, el histórico comparativo y las metas.
 */
export interface HijoHidrica {
  id: 'procedimiento' | 'reportes' | 'historico' | 'metas'
  tipo: 'hidrica' | 'hidrica-reportes' | 'hidrica-historico' | 'hidrica-metas'
  to: string
  etiqueta: string
  permiso: readonly string[]
}

export const HIJOS_HIDRICA: HijoHidrica[] = [
  {
    id: 'procedimiento',
    tipo: 'hidrica',
    to: '/calculos?tipo=hidrica',
    etiqueta: 'Procedimiento',
    permiso: ['calculo_hidrico.ver', 'calculo_hidrico.crear'],
  },
  {
    id: 'reportes',
    tipo: 'hidrica-reportes',
    to: '/calculos?tipo=hidrica-reportes',
    etiqueta: 'Reportes',
    permiso: ['calculo_hidrico.ver'],
  },
  {
    id: 'historico',
    tipo: 'hidrica-historico',
    to: '/calculos?tipo=hidrica-historico',
    etiqueta: 'Histórico',
    permiso: ['meta_hidrica.ver'],
  },
  {
    id: 'metas',
    tipo: 'hidrica-metas',
    to: '/calculos?tipo=hidrica-metas',
    etiqueta: 'Metas y alertas',
    permiso: ['meta_hidrica.ver'],
  },
]

export function esTipoHidrica(tipo: string | null): tipo is HijoHidrica['tipo'] {
  return HIJOS_HIDRICA.some((hijo) => hijo.tipo === tipo)
}

/** Hijo hídrico visible según la ruta, o `null` fuera de la huella hídrica. */
export function hijoHidricaActivo(pathname: string, search: string): HijoHidrica['id'] | null {
  if (!pathname.startsWith('/calculos')) return null
  const tipo = new URLSearchParams(search).get('tipo')
  return HIJOS_HIDRICA.find((hijo) => hijo.tipo === tipo)?.id ?? null
}
