import type { Modulo } from './tipos'

/** Módulos que muestra la matriz de permisos. Cada fila tiene un código real de la API. */
export const MODULOS: Modulo[] = [
  { id: 'usuarios', nombre: 'Usuarios' },
  { id: 'perfiles', nombre: 'Perfiles' },
  { id: 'organizaciones', nombre: 'Organizaciones' },
  { id: 'sedes', nombre: 'Sedes' },
  { id: 'procesos', nombre: 'Procesos' },
  { id: 'actividades', nombre: 'Actividades' },
  { id: 'periodos', nombre: 'Periodos' },
  { id: 'alcances', nombre: 'Alcances de emisión' },
  { id: 'metodologias', nombre: 'Metodologías' },
  { id: 'calculo', nombre: 'Cálculo de carbono' },
  { id: 'papeles', nombre: 'Papeles de carbono' },
  { id: 'datos', nombre: 'Datos de actividad' },
  { id: 'unidades', nombre: 'Unidades de medida' },
  { id: 'factores', nombre: 'Factores de emisión' },
]
