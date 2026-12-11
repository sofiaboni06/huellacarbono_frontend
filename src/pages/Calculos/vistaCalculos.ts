import { esTipoHidrica } from './familiaHidrica.ts'
import type { HijoHidrica } from './familiaHidrica.ts'

export type VistaCalculos = 'carbono' | 'historial' | HijoHidrica['tipo']

/**
 * Traduce el parámetro `?tipo=` de `/calculos` a la vista que se pinta.
 *
 * - `carbono` (y cualquier valor desconocido o ausente) → flujo real de carbono
 *   con el backend (`CalculoCarbono`). Nunca el asistente de demostración.
 * - `hidrica` → procedimiento de cálculo hídrico; `hidrica-reportes`,
 *   `hidrica-historico` y `hidrica-metas` → seguimiento de la huella hídrica.
 * - `historial` → historial de cálculos guardados.
 */
export function resolverVistaCalculos(tipo: string | null): VistaCalculos {
  if (esTipoHidrica(tipo)) return tipo
  return tipo === 'carbono' || tipo === 'historial' ? tipo : 'carbono'
}
