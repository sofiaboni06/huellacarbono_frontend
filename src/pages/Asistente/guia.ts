import { leerUsuario } from '../../services/sesion'
import { derivarFuentes } from './motor/diagnostico'
import { repositorioAsistente } from './repositorio'
import type { Caracterizacion, FuenteCandidata } from './motor/tipos'

/**
 * Puente entre la guía (asistente) y el Procedimiento: el procedimiento lee la
 * caracterización guardada por quien la hizo; no recibe datos por otra vía y
 * no se modifica desde allí.
 */
export const PARAMETRO_GUIA = 'guia'

export function enlaceAProcedimiento(caracterizacionId: string): string {
  return `/calculos?tipo=carbono&${PARAMETRO_GUIA}=${encodeURIComponent(caracterizacionId)}`
}

/** Caracterización del usuario actual con ese id, o `null` si no existe. */
export function cargarGuia(id: string | null): Caracterizacion | null {
  if (!id) return null
  const usuarioId = leerUsuario()?.id ?? ''
  return repositorioAsistente.listar(usuarioId).find((item) => item.id === id) ?? null
}

export function fuentesConfirmadas(caracterizacion: Caracterizacion): FuenteCandidata[] {
  return derivarFuentes(caracterizacion).filter((fuente) => fuente.estado === 'confirmada')
}
