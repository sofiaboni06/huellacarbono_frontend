import { buscarFuente } from './conocimiento.ts'
import type { TerminoLexico, TipoEntidad } from './tipos.ts'

const ENTIDADES: readonly string[] = ['hogar', 'empresa', 'organizacion', 'proyecto']

/**
 * Deja solo los términos bien formados de una lista externa (la del backend).
 * Un término con una fuente que la guía no conoce se descarta: así un dato mal
 * cargado nunca termina como una sugerencia que el asistente no sabe preguntar.
 */
export function terminosValidos(items: unknown): TerminoLexico[] {
  if (!Array.isArray(items)) return []
  const validos: TerminoLexico[] = []
  for (const item of items as Partial<Record<keyof TerminoLexico, unknown>>[]) {
    if (!item || typeof item.termino !== 'string' || !item.termino.trim()) continue
    if (typeof item.fuenteId !== 'string' || !buscarFuente(item.fuenteId)) continue
    if (item.confianza !== 'alta' && item.confianza !== 'media') continue
    const entidades = item.entidades
    if (entidades !== null && entidades !== undefined) {
      if (!Array.isArray(entidades) || entidades.length === 0) continue
      if (entidades.some((tipo) => typeof tipo !== 'string' || !ENTIDADES.includes(tipo))) continue
    }
    validos.push({
      termino: item.termino,
      fuenteId: item.fuenteId,
      entidades: (entidades ?? null) as TipoEntidad[] | null,
      confianza: item.confianza,
    })
  }
  return validos
}
