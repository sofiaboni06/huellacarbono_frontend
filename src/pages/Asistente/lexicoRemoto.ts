import { listarLexico } from '../../services/asistenteLexicoService'
import { usarLexico } from './motor/interprete'
import { terminosValidos } from './motor/lexico'

let carga: Promise<void> | null = null

/**
 * Sustituye el léxico que viaja con la aplicación por el del backend, que es el
 * que se alimenta con los CSV. Es una mejora opcional: si el servicio no
 * responde, el usuario no tiene permiso o la lista llega vacía, la guía sigue
 * con el léxico incluido y nadie ve un error. Se pide una sola vez por sesión
 * de la página.
 */
export function cargarLexicoDelServidor(): Promise<void> {
  carga ??= listarLexico()
    .then((items) => {
      const validos = terminosValidos(items)
      if (validos.length > 0) usarLexico(validos)
    })
    .catch(() => {
      carga = null
    })
  return carga
}
