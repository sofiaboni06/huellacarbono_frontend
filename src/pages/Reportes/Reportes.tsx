import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, ChartColumn } from 'lucide-react'
import PlantillaVista, { useAviso } from '../../components/layout/PlantillaVista'
import { ErrorApi } from '../../services/api'
import {
  listarOrganizacionesEstadisticas,
  obtenerEstadisticasCarbono,
  obtenerOpcionesEstadisticas,
} from '../../services/estadisticasCarbonoService'
import type {
  EstadisticasCarbono,
  FiltrosEstadisticas as Filtros,
  OpcionesEstadisticas,
  OrganizacionEstadisticas,
} from '../../services/estadisticasCarbonoService'
import { depurarSeleccion } from './estadisticasFormato'
import AccionInformePdf from './components/AccionInformePdf'
import MarcoCarbono from '../Calculos/components/MarcoCarbono'
import FiltrosEstadisticas from './components/FiltrosEstadisticas'
import GraficaActividadesOperativas from './components/GraficaActividadesOperativas'
import GraficaAlcancesPeriodo from './components/GraficaAlcancesPeriodo'
import GraficaCategoriasEmision from './components/GraficaCategoriasEmision'
import GraficaDistribucionAlcances from './components/GraficaDistribucionAlcances'
import GraficaEvolucionEmisiones from './components/GraficaEvolucionEmisiones'
import GraficaFuentes from './components/GraficaFuentes'
import IndicadoresCarbono from './components/IndicadoresCarbono'
import TablaResultados from './components/TablaResultados'
import './components/Estadisticas.css'
import './Reportes.css'

/** Última organización elegida en esta vista (solo Reportes; no es un contexto global). */
const CLAVE_ORGANIZACION = 'hv:reportes:organizacion'

function leerOrganizacionGuardada(): number | null {
  try {
    const valor = Number(sessionStorage.getItem(CLAVE_ORGANIZACION))
    return Number.isInteger(valor) && valor > 0 ? valor : null
  } catch {
    return null
  }
}

function guardarOrganizacion(id: number) {
  try {
    sessionStorage.setItem(CLAVE_ORGANIZACION, String(id))
  } catch {
    // Sin almacenamiento disponible: la vista sigue funcionando sin recordar la elección.
  }
}

function filtrosIniciales(organizacionId: number): Filtros {
  return {
    organizacionId,
    sedeId: null,
    periodoIds: [],
    alcanceIds: [],
    fuenteIds: [],
    actividadOperativaIds: [],
    categoriaEmisionIds: [],
  }
}

/** Clave estable de lo que recorta las opciones: organización, sede y periodos. */
function claveAmbito(filtros: Filtros | null): string | null {
  if (!filtros) return null
  const periodos = [...filtros.periodoIds].sort((a, b) => a - b).join(',')
  return `${filtros.organizacionId}|${filtros.sedeId ?? ''}|${periodos}`
}

function leerAmbito(clave: string) {
  const [organizacion, sede, periodos] = clave.split('|')
  return {
    organizacionId: Number(organizacion),
    sedeId: sede ? Number(sede) : null,
    periodoIds: periodos ? periodos.split(',').map(Number) : [],
  }
}

function mensajeError(error: unknown, respaldo: string): string {
  if (error instanceof ErrorApi) {
    if (error.status === 404) return 'No tienes acceso a esa organización o ya no existe.'
    if (error.status === 403) return 'Tu rol no tiene permiso para consultar los cálculos de carbono.'
    if (error.status === 409) return error.message
    if (error.status === 0) return 'No fue posible comunicarse con el servicio. Revisa tu conexión.'
  }
  return respaldo
}

/**
 * Estadísticas de huella de carbono (ruta existente `/reportes`).
 *
 * Todos los datos salen de `/calculos-carbono/estadisticas`, que agrega los
 * resultados reales (`resultado_carbono.valor_co2e`) del cálculo vigente de cada
 * periodo y respeta las sedes autorizadas del usuario.
 */
export default function Reportes() {
  const avisar = useAviso()
  const [organizaciones, setOrganizaciones] = useState<OrganizacionEstadisticas[]>([])
  const [organizacionId, setOrganizacionId] = useState<number | null>(null)
  const [opciones, setOpciones] = useState<OpcionesEstadisticas | null>(null)
  const [filtros, setFiltros] = useState<Filtros | null>(null)
  const [datos, setDatos] = useState<EstadisticasCarbono | null>(null)
  // Filtros exactos con los que se obtuvo `datos`: el PDF solo se arma si coinciden con los vigentes.
  const [filtrosDeDatos, setFiltrosDeDatos] = useState<Filtros | null>(null)
  const [cargandoOrganizaciones, setCargandoOrganizaciones] = useState(true)
  const [cargandoOpciones, setCargandoOpciones] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const peticion = useRef(0)
  // Un mismo error (p. ej. 404 de la organización) llega a la vez por opciones y estadísticas:
  // se avisa una sola vez. Un mensaje distinto sí se avisa.
  const ultimoAviso = useRef('')

  const avisarUnaVez = useCallback(
    (mensaje: string) => {
      if (ultimoAviso.current === mensaje) return
      ultimoAviso.current = mensaje
      avisar(mensaje, 'error')
    },
    [avisar],
  )

  const elegirOrganizacion = useCallback((id: number) => {
    guardarOrganizacion(id)
    ultimoAviso.current = ''
    setOrganizacionId(id)
    setOpciones(null)
    setDatos(null)
    setFiltrosDeDatos(null)
    setError('')
    setFiltros(filtrosIniciales(id))
  }, [])

  // 1. Organizaciones que el usuario puede consultar.
  useEffect(() => {
    let vigente = true
    listarOrganizacionesEstadisticas()
      .then((lista) => {
        if (!vigente) return
        setOrganizaciones(lista)
        if (!lista.length) {
          setError('No tienes organizaciones asignadas para consultar estadísticas.')
          return
        }
        const guardada = leerOrganizacionGuardada()
        const inicial = lista.find((item) => item.id === guardada) ?? lista[0]
        elegirOrganizacion(inicial.id)
      })
      .catch((causa: unknown) => {
        if (!vigente) return
        const mensaje = mensajeError(causa, 'No se pudieron cargar las organizaciones.')
        setError(mensaje)
        avisarUnaVez(mensaje)
      })
      .finally(() => {
        if (vigente) setCargandoOrganizaciones(false)
      })
    return () => {
      vigente = false
    }
  }, [avisarUnaVez, elegirOrganizacion])

  // 2. Valores de los filtros: se piden al elegir organización y al cambiar sede o periodos,
  //    que son lo único que recorta las opciones. Los demás filtros no vuelven a pedirlas.
  const ambito = claveAmbito(filtros)
  useEffect(() => {
    if (ambito === null) return
    const { organizacionId: organizacion, sedeId, periodoIds } = leerAmbito(ambito)
    let vigente = true
    setCargandoOpciones(true)
    obtenerOpcionesEstadisticas(organizacion, { sedeId, periodoIds })
      .then((valores) => {
        if (!vigente) return
        setOpciones(valores)
        // Una selección que ya no existe en el nuevo recorte se quita: no quedan filtros ocultos.
        // Solo cambia alcance/fuente/actividad/categoría, así que no vuelve a disparar este efecto.
        setFiltros((actuales) =>
          actuales && actuales.organizacionId === organizacion ? depurarSeleccion(actuales, valores) : actuales,
        )
      })
      .catch((causa: unknown) => {
        if (!vigente) return
        const mensaje = mensajeError(causa, 'No se pudieron cargar los filtros.')
        setError(mensaje)
        avisarUnaVez(mensaje)
      })
      .finally(() => {
        if (vigente) setCargandoOpciones(false)
      })
    return () => {
      vigente = false
    }
  }, [ambito, avisarUnaVez])

  // 3. Estadísticas: se vuelven a pedir con cada cambio de filtros.
  useEffect(() => {
    if (!filtros) return
    const numero = ++peticion.current
    setCargando(true)
    obtenerEstadisticasCarbono(filtros)
      .then((respuesta) => {
        if (numero !== peticion.current) return
        setDatos(respuesta)
        setFiltrosDeDatos(filtros)
        setError('')
        ultimoAviso.current = ''
      })
      .catch((causa: unknown) => {
        if (numero !== peticion.current) return
        setDatos(null)
        setFiltrosDeDatos(null)
        const mensaje = mensajeError(causa, 'No se pudieron cargar las estadísticas.')
        setError(mensaje)
        avisarUnaVez(mensaje)
      })
      .finally(() => {
        if (numero === peticion.current) setCargando(false)
      })
  }, [filtros, avisarUnaVez])

  const evolucion = datos?.evolucion ?? []
  const porAlcance = datos?.porAlcance ?? []

  return (
    <PlantillaVista titulo="SIGECA — Estadísticas de huella de carbono" className="est">
      <div className="est-layout">
        <div className="est-portada">
          <MarcoCarbono>
            <header className="est-encabezado">
              <span className="est-etiqueta">
                <ChartColumn size={15} strokeWidth={2.4} aria-hidden="true" />
                Huella de carbono · Alcances 1, 2 y 3
              </span>
              <h1>Estadísticas de huella de carbono</h1>
              <p>
                Resultados calculados y guardados por la plataforma. Para cada periodo se usa su cálculo más
                reciente.
              </p>
            </header>
          </MarcoCarbono>
          <AccionInformePdf
            datos={datos}
            opciones={opciones}
            filtros={filtros}
            actualizado={Boolean(datos) && filtrosDeDatos === filtros && !cargando}
          />
        </div>

        <FiltrosEstadisticas
          organizaciones={organizaciones}
          organizacionId={organizacionId}
          onOrganizacion={elegirOrganizacion}
          opciones={opciones}
          filtros={filtros}
          onCambiar={setFiltros}
          deshabilitado={cargandoOpciones}
        />

        {error ? (
          <p className="est-error" role="alert">
            <AlertTriangle size={16} strokeWidth={2.4} aria-hidden="true" />
            {error}
          </p>
        ) : null}

        {cargandoOrganizaciones ? (
          <p className="est-vacio" role="status">
            Cargando organizaciones…
          </p>
        ) : (
          <>
            <IndicadoresCarbono datos={datos} cargando={cargando} />

            <div className="est-rejilla est-rejilla--principal">
              <GraficaEvolucionEmisiones puntos={evolucion} cargando={cargando} />
              <GraficaDistribucionAlcances
                alcances={porAlcance}
                totalTCo2e={datos?.indicadores.totalTCo2e ?? null}
                cargando={cargando}
              />
            </div>

            <div className="est-rejilla">
              <GraficaAlcancesPeriodo puntos={evolucion} alcances={porAlcance} cargando={cargando} />
              <GraficaFuentes fuentes={datos?.porFuente ?? []} cargando={cargando} />
            </div>

            <div className="est-rejilla">
              <GraficaActividadesOperativas actividades={datos?.porActividadOperativa ?? []} cargando={cargando} />
              <GraficaCategoriasEmision categorias={datos?.porCategoriaEmision ?? []} cargando={cargando} />
            </div>

            <TablaResultados
              filas={datos?.tabla ?? []}
              trazabilidad={datos?.trazabilidad ?? []}
              unidadBase={datos?.unidad.base ?? 'kg CO₂e'}
              cargando={cargando}
            />
          </>
        )}
      </div>
    </PlantillaVista>
  )
}
