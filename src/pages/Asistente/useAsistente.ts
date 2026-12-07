import { useCallback, useEffect, useMemo, useState } from 'react'
import { leerUsuario } from '../../services/sesion'
import { ajustarFuente, deshacerUltima, nuevaCaracterizacion, progreso, reabrir, registrarEvento } from './motor/conversacion'
import { buscarFuente } from './motor/conocimiento'
import { derivarFuentes, resumirDiagnostico } from './motor/diagnostico'
import { reportarNoReconocido } from '../../services/asistenteLexicoService'
import { cargarLexicoDelServidor } from './lexicoRemoto'
import { motorAsistente } from './motor'
import { interpretar } from './motor/interprete'
import { repositorioAsistente } from './repositorio'
import type { Caracterizacion, EstadoFuente, PasoAsistente, Pregunta, TipoEntidad } from './motor/tipos'

/**
 * Estado del asistente: la caracterización activa, los borradores guardados y
 * las acciones que los componentes pueden pedir. Cada acción deja constancia en
 * la bitácora (quién decidió qué) y se guarda sola.
 */
export function useAsistente() {
  const usuarioId = leerUsuario()?.id ?? ''
  const [borradores, setBorradores] = useState<Caracterizacion[]>(() => repositorioAsistente.listar(usuarioId))
  const [actual, setActual] = useState<Caracterizacion | null>(null)

  useEffect(() => {
    void cargarLexicoDelServidor()
  }, [])

  useEffect(() => {
    if (actual) repositorioAsistente.guardar(usuarioId, actual)
  }, [actual, usuarioId])

  const cambiar = useCallback((transformar: (c: Caracterizacion) => Caracterizacion) => {
    setActual((c) => (c ? transformar(c) : c))
  }, [])

  const iniciar = useCallback((tipo: TipoEntidad) => setActual(nuevaCaracterizacion(tipo)), [])

  const continuar = useCallback(
    (id: string) => {
      const encontrada = borradores.find((item) => item.id === id)
      if (encontrada) setActual(encontrada)
    },
    [borradores],
  )

  const salir = useCallback(() => {
    if (actual) repositorioAsistente.guardar(usuarioId, actual)
    setActual(null)
    setBorradores(repositorioAsistente.listar(usuarioId))
  }, [actual, usuarioId])

  const eliminar = useCallback(
    (id: string) => {
      repositorioAsistente.eliminar(usuarioId, id)
      setBorradores(repositorioAsistente.listar(usuarioId))
    },
    [usuarioId],
  )

  const describir = useCallback(
    (texto: string) => {
      // Si la guía no reconoce nada, el texto le sirve al administrador para ampliar el léxico.
      if (actual && texto.trim().length >= 3 && interpretar(texto, actual.tipo).length === 0) {
        void reportarNoReconocido(texto, actual.tipo)
      }
      cambiar((c) => motorAsistente.describir(c, texto))
    },
    [actual, cambiar],
  )

  const responder = useCallback(
    (pregunta: Pregunta, opcionId: string) => cambiar((c) => motorAsistente.responder(c, pregunta, opcionId)),
    [cambiar],
  )

  const atras = useCallback(() => cambiar((c) => deshacerUltima(c)), [cambiar])
  const cambiarRespuesta = useCallback((fuenteId: string) => cambiar((c) => ({ ...reabrir(c, fuenteId), paso: 'conversacion' })), [cambiar])

  const irA = useCallback(
    (paso: PasoAsistente, detalle: string) =>
      cambiar((c) => ({ ...registrarEvento(c, 'usuario', 'paso', detalle), paso })),
    [cambiar],
  )

  const ajustar = useCallback(
    (fuenteId: string, cambio: { estado?: EstadoFuente; descripcion?: string }, detalle: string) =>
      cambiar((c) => ajustarFuente(c, fuenteId, cambio, detalle)),
    [cambiar],
  )

  const confirmarSugeridas = useCallback(
    () =>
      cambiar((c) => {
        let siguiente = c
        for (const fuente of derivarFuentes(c)) {
          if (fuente.estado === 'sugerida') {
            siguiente = ajustarFuente(siguiente, fuente.id, { estado: 'confirmada' }, `Confirmó «${fuente.nombre}» en bloque.`)
          }
        }
        return siguiente
      }),
    [cambiar],
  )

  const elegirOrganizacion = useCallback(
    (organizacionId: string) => cambiar((c) => ({ ...c, organizacionId })),
    [cambiar],
  )

  const nombreFuente = useCallback((id: string) => buscarFuente(id)?.nombre ?? id, [])

  const derivados = useMemo(() => {
    if (!actual) return null
    const fuentes = motorAsistente.fuentes(actual)
    return {
      fuentes,
      resumen: resumirDiagnostico(fuentes),
      pregunta: motorAsistente.siguientePregunta(actual),
      avance: progreso(actual),
    }
  }, [actual])

  return {
    actual,
    borradores,
    derivados,
    iniciar,
    continuar,
    salir,
    eliminar,
    describir,
    responder,
    atras,
    cambiarRespuesta,
    irA,
    ajustar,
    confirmarSugeridas,
    elegirOrganizacion,
    nombreFuente,
  }
}

export type EstadoAsistente = ReturnType<typeof useAsistente>
