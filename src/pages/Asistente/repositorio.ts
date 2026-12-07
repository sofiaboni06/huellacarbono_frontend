import { guardarColeccion, leerColeccion } from '../../services/persistencia'
import type { Caracterizacion } from './motor/tipos'

/**
 * Persistencia de las caracterizaciones.
 *
 * El backend aún no tiene endpoints para el asistente, así que se guardan en el
 * navegador, por usuario, reutilizando `services/persistencia`. La interfaz
 * `RepositorioAsistente` aísla ese detalle: cuando exista la API se escribe otra
 * implementación sin tocar los componentes.
 */
export interface RepositorioAsistente {
  listar(usuarioId: string): Caracterizacion[]
  guardar(usuarioId: string, caracterizacion: Caracterizacion): boolean
  eliminar(usuarioId: string, id: string): void
}

const clave = (usuarioId: string) => `asistente.${usuarioId || 'anonimo'}`

function esValida(item: unknown): item is Caracterizacion {
  const candidato = item as Partial<Caracterizacion> | null
  return Boolean(
    candidato &&
      candidato.version === 1 &&
      typeof candidato.id === 'string' &&
      typeof candidato.tipo === 'string' &&
      candidato.respuestas &&
      Array.isArray(candidato.bitacora),
  )
}

export const repositorioLocal: RepositorioAsistente = {
  listar(usuarioId) {
    return leerColeccion<Caracterizacion>(clave(usuarioId), [])
      .filter(esValida)
      .sort((a, b) => b.actualizada.localeCompare(a.actualizada))
  },
  guardar(usuarioId, caracterizacion) {
    const resto = leerColeccion<Caracterizacion>(clave(usuarioId), []).filter(
      (item) => esValida(item) && item.id !== caracterizacion.id,
    )
    return guardarColeccion(clave(usuarioId), [caracterizacion, ...resto])
  },
  eliminar(usuarioId, id) {
    const resto = leerColeccion<Caracterizacion>(clave(usuarioId), []).filter((item) => item.id !== id)
    guardarColeccion(clave(usuarioId), resto)
  },
}

export const repositorioAsistente: RepositorioAsistente = repositorioLocal
