/**
 * Familia de la huella de carbono.
 * Abuelo: Calculadora. Padre: Carbono. Hijos: el procedimiento, los datos
 * de actividad y lo que solo existe para esa huella.
 */
export interface HijoCarbono {
  id: 'procedimiento' | 'asistente' | 'datos' | 'reportes' | 'historial'
  to: string
  etiqueta: string
  /** Si falta, el hijo se muestra a quien ya entró a Carbono. */
  permiso?: string | readonly string[]
}

export const HIJOS_CARBONO: HijoCarbono[] = [
  {
    id: 'procedimiento',
    to: '/calculos?tipo=carbono',
    etiqueta: 'Procedimiento',
    permiso: ['calculo_carbono.ver', 'calculo_carbono.crear'],
  },
  {
    id: 'asistente',
    to: '/asistente',
    etiqueta: 'Guía',
    permiso: ['calculo_carbono.ver', 'calculo_carbono.crear'],
  },
  {
    id: 'datos',
    to: '/datos-actividad',
    etiqueta: 'Datos de actividad',
    permiso: 'dato_actividad.ver',
  },
  {
    id: 'reportes',
    to: '/reportes',
    etiqueta: 'Reportes',
    permiso: 'calculo_carbono.ver',
  },
  {
    id: 'historial',
    to: '/calculos?tipo=historial',
    etiqueta: 'Historial',
    permiso: ['calculo_carbono.ver', 'calculo_carbono.crear'],
  },
]

/** Hijo visible según la ruta. La huella hídrica no pertenece a esta familia. */
export function hijoCarbonoActivo(pathname: string, search: string): HijoCarbono['id'] | null {
  if (pathname.startsWith('/reportes')) return 'reportes'
  if (pathname.startsWith('/datos-actividad')) return 'datos'
  if (pathname.startsWith('/asistente')) return 'asistente'
  if (!pathname.startsWith('/calculos')) return null
  const tipo = new URLSearchParams(search).get('tipo')
  if (tipo?.startsWith('hidrica')) return null
  if (tipo === 'historial') return 'historial'
  return 'procedimiento'
}
