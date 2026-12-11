import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, RotateCcw } from 'lucide-react'
import Button from '../../../components/common/Button'
import { useAviso } from '../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../context/PerfilContext'
import waterdrop from '../../../assets/images/waterdrop.png'
import follaje from '../../../assets/images/follaje-dashboard.jpg'
import plantula from '../../../assets/images/plantula-dashboard.jpg'
import NuevaActividadHidrica from './hidrica/NuevaActividadHidrica'
import RegistroDatoHidrico from './hidrica/RegistroDatoHidrico'
import ResultadosCalculoHidrico from './hidrica/ResultadosCalculoHidrico'
import ExportarHuellaHidrica from './hidrica/ExportarHuellaHidrica'
import {
  buscarProductosCatalogo,
  calcularHidrico,
  formatearVolumen,
  listarOrganizacionesHidricas,
  mensajeUsuarioCalculoHidrico,
  opcionesCalculoHidrico,
  opcionesDatosHidricos,
  persistirRegistroHidrico,
  rechazarDatoHidrico,
} from '../../../services/hidricosService'
import {
  confirmarEmpezarCalculoHidricoNuevo,
  confirmarLimpiarRegistrosHidricos,
} from '../../../utils/alertas'
import type { Organizacion } from '../../../services/organizacionesService'
import type {
  ProductoCatalogoHidrico,
  RegistroDatoHidrico as RegistroHidrico,
} from '../../../types/hidricos'
import type {
  ActividadHidrica,
  CalculoHidrico,
  OpcionesDatosHidricos,
  PeriodoHidrico,
  SedeHidrica,
  VersionHidrica,
} from '../../../types/hidricosCalculo'
import './AsistenteCalculo.css'

type Paso = 1 | 2 | 3

const PASOS: { n: Paso; titulo: string }[] = [
  { n: 1, titulo: 'Datos básicos' },
  { n: 2, titulo: 'Consumo' },
  { n: 3, titulo: 'Resultados' },
]

interface AsistenteCalculoProps {
  /** Conservado por compatibilidad de ruta; el asistente solo opera huella hídrica real. */
  tipo?: 'hidrica'
}

/**
 * Asistente hídrico de 3 pasos:
 * 1) alcance real (org/sede/periodo/versión)
 * 2) formularios Meble + persistencia API
 * 3) cálculo real del motor Sofía
 */
export default function AsistenteCalculo(_props: AsistenteCalculoProps) {
  const avisar = useAviso()
  const [paso, setPaso] = useState<Paso>(1)
  const [organizaciones, setOrganizaciones] = useState<Organizacion[]>([])
  const [periodos, setPeriodos] = useState<PeriodoHidrico[]>([])
  const [sedes, setSedes] = useState<SedeHidrica[]>([])
  const [versiones, setVersiones] = useState<VersionHidrica[]>([])
  const [opcionesDatos, setOpcionesDatos] = useState<OpcionesDatosHidricos | null>(null)
  const [productos, setProductos] = useState<ProductoCatalogoHidrico[]>([])

  const [organizacionId, setOrganizacionId] = useState('')
  const [periodoId, setPeriodoId] = useState('')
  const [sedeId, setSedeId] = useState('')
  const [versionId, setVersionId] = useState('')
  const [actividadId, setActividadId] = useState('')
  const [modalActividad, setModalActividad] = useState(false)
  const { puede } = usePerfil()

  const [registros, setRegistros] = useState<RegistroHidrico[]>([])
  const [idsServidor, setIdsServidor] = useState<Record<string, string>>({})

  const [cargandoCatalogos, setCargandoCatalogos] = useState(true)
  const [cargandoOpciones, setCargandoOpciones] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [calculando, setCalculando] = useState(false)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [resultado, setResultado] = useState<CalculoHidrico | null>(null)

  useEffect(() => {
    let vivo = true
    setCargandoCatalogos(true)
    void listarOrganizacionesHidricas()
      .then((lista) => {
        if (vivo) setOrganizaciones(lista)
      })
      .catch((error) => {
        if (!vivo) return
        const mensaje = mensajeUsuarioCalculoHidrico(error)
        setErrorGeneral(mensaje)
        avisar(mensaje, 'error')
      })
      .finally(() => {
        if (vivo) setCargandoCatalogos(false)
      })
    return () => {
      vivo = false
    }
  }, [avisar])

  useEffect(() => {
    if (!organizacionId) {
      setPeriodos([])
      setSedes([])
      setVersiones([])
      setPeriodoId('')
      setSedeId('')
      setVersionId('')
      return
    }

    let vivo = true
    setCargandoOpciones(true)
    setErrorGeneral(null)
    void opcionesCalculoHidrico(organizacionId)
      .then((opciones) => {
        if (!vivo) return
        setPeriodos(opciones.periodos)
        setSedes(opciones.sedes)
        setVersiones(opciones.versiones)
        setPeriodoId('')
        setSedeId('')
        setVersionId('')
      })
      .catch((error) => {
        if (!vivo) return
        const mensaje = mensajeUsuarioCalculoHidrico(error)
        setErrorGeneral(mensaje)
        avisar(mensaje, 'error')
      })
      .finally(() => {
        if (vivo) setCargandoOpciones(false)
      })

    return () => {
      vivo = false
    }
  }, [organizacionId, avisar])

  useEffect(() => {
    if (!organizacionId || !sedeId || paso < 2) return
    let vivo = true
    void opcionesDatosHidricos(organizacionId, sedeId)
      .then((opciones) => {
        if (!vivo) return
        setOpcionesDatos(opciones)
        if (!actividadId && opciones.actividades.length === 1) {
          setActividadId(opciones.actividades[0].id)
        }
      })
      .catch((error) => {
        if (!vivo) return
        const mensaje = mensajeUsuarioCalculoHidrico(error)
        setErrorGeneral(mensaje)
        avisar(mensaje, 'error')
      })
    return () => {
      vivo = false
    }
  }, [organizacionId, sedeId, paso, actividadId, avisar])

  useEffect(() => {
    if (paso < 2 || !periodoId) return
    const periodo = periodos.find((item) => item.id === periodoId)
    let vivo = true
    void buscarProductosCatalogo('', periodo?.fechaFin || undefined)
      .then((lista) => {
        if (vivo) setProductos(lista)
      })
      .catch(() => {
        if (vivo) setProductos([])
      })
    return () => {
      vivo = false
    }
  }, [paso, periodoId, periodos])

  const organizacion = useMemo(
    () => organizaciones.find((item) => item.id === organizacionId) ?? null,
    [organizaciones, organizacionId],
  )
  const periodo = useMemo(
    () => periodos.find((item) => item.id === periodoId) ?? null,
    [periodos, periodoId],
  )
  const sede = useMemo(() => sedes.find((item) => item.id === sedeId) ?? null, [sedes, sedeId])
  const version = useMemo(
    () => versiones.find((item) => item.id === versionId) ?? null,
    [versiones, versionId],
  )
  const actividades: ActividadHidrica[] = opcionesDatos?.actividades ?? []

  const pendientes = useMemo(() => {
    if (!resultado?.observacion) return [] as string[]
    const coincidencia = /Pendientes:\s*(.+?)(?:\s*\|\s*Balance:|$)/i.exec(resultado.observacion)
    if (!coincidencia?.[1]) return []
    return coincidencia[1]
      .split(';')
      .map((item) => item.trim())
      .filter(Boolean)
  }, [resultado])

  const limpiarError = (clave: string) => {
    setErrores((prev) => {
      if (!prev[clave]) return prev
      const copia = { ...prev }
      delete copia[clave]
      return copia
    })
  }

  const validarPaso1 = () => {
    const fallos: Record<string, string> = {}
    if (!organizacionId) fallos.organizacion = 'Selecciona una organización.'
    if (!periodoId) fallos.periodo = 'Selecciona un periodo de medición.'
    if (!sedeId) fallos.sede = 'Selecciona una sede.'
    if (!versionId) fallos.version = 'Selecciona una versión metodológica hídrica.'
    setErrores(fallos)
    return Object.keys(fallos).length === 0
  }

  const contextoPersistencia = () => {
    if (!opcionesDatos) {
      throw new Error('Aún se están cargando las opciones de captura hídrica')
    }
    return {
      organizacionId,
      periodoId,
      sedeId,
      actividadId: actividadId || null,
      opciones: opcionesDatos,
    }
  }

  const agregarRegistro = async (registro: RegistroHidrico) => {
    setGuardando(true)
    setErrorGeneral(null)
    try {
      const idServidor = await persistirRegistroHidrico(registro, contextoPersistencia())
      setIdsServidor((prev) => ({ ...prev, [registro.id]: idServidor }))
      setRegistros((actuales) => [...actuales, registro])
      avisar('Registro hídrico guardado.', 'exito')
    } catch (error) {
      const mensaje = mensajeUsuarioCalculoHidrico(error)
      setErrorGeneral(mensaje)
      avisar(mensaje, 'error')
    } finally {
      setGuardando(false)
    }
  }

  const actualizarRegistro = async (registro: RegistroHidrico) => {
    setGuardando(true)
    setErrorGeneral(null)
    try {
      const idExistente = idsServidor[registro.id]
      const idServidor = await persistirRegistroHidrico(
        registro,
        contextoPersistencia(),
        idExistente,
      )
      setIdsServidor((prev) => ({ ...prev, [registro.id]: idServidor }))
      setRegistros((actuales) =>
        actuales.map((actual) => (actual.id === registro.id ? registro : actual)),
      )
      avisar('Registro hídrico actualizado.', 'exito')
    } catch (error) {
      const mensaje = mensajeUsuarioCalculoHidrico(error)
      setErrorGeneral(mensaje)
      avisar(mensaje, 'error')
    } finally {
      setGuardando(false)
    }
  }

  const eliminarRegistro = async (id: string) => {
    setGuardando(true)
    setErrorGeneral(null)
    try {
      const idServidor = idsServidor[id]
      const registro = registros.find((item) => item.id === id)
      if (idServidor && registro?.tipo !== 'producto') {
        await rechazarDatoHidrico(idServidor)
      }
      setRegistros((actuales) => actuales.filter((item) => item.id !== id))
      setIdsServidor((prev) => {
        const copia = { ...prev }
        delete copia[id]
        return copia
      })
      avisar('Registro eliminado.', 'exito')
    } catch (error) {
      const mensaje = mensajeUsuarioCalculoHidrico(error)
      setErrorGeneral(mensaje)
      avisar(mensaje, 'error')
    } finally {
      setGuardando(false)
    }
  }

  const buscarProductos = async (texto: string) => {
    try {
      return await buscarProductosCatalogo(texto, periodo?.fechaFin || undefined)
    } catch {
      return productos.filter((item) =>
        item.producto.toLowerCase().includes(texto.trim().toLowerCase()),
      )
    }
  }

  const reiniciar = () => {
    setPaso(1)
    setOrganizacionId('')
    setPeriodoId('')
    setSedeId('')
    setVersionId('')
    setActividadId('')
    setRegistros([])
    setIdsServidor({})
    setErrores({})
    setErrorGeneral(null)
    setResultado(null)
  }

  const limpiarTodosLosRegistros = async () => {
    if (registros.length === 0) return
    const acepta = await confirmarLimpiarRegistrosHidricos(registros.length)
    if (!acepta) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      for (const registro of registros) {
        const idServidor = idsServidor[registro.id]
        if (idServidor && registro.tipo !== 'producto') {
          await rechazarDatoHidrico(idServidor)
        }
      }
      setRegistros([])
      setIdsServidor({})
      setResultado(null)
      avisar('Se quitaron todos los registros de esta captura.', 'exito')
    } catch (error) {
      const mensaje = mensajeUsuarioCalculoHidrico(error)
      setErrorGeneral(mensaje)
      avisar(mensaje, 'error')
    } finally {
      setGuardando(false)
    }
  }

  const empezarDeNuevo = async () => {
    const acepta = await confirmarEmpezarCalculoHidricoNuevo(registros.length)
    if (!acepta) return

    setGuardando(true)
    setErrorGeneral(null)
    try {
      for (const registro of registros) {
        const idServidor = idsServidor[registro.id]
        if (idServidor && registro.tipo !== 'producto') {
          await rechazarDatoHidrico(idServidor)
        }
      }
      reiniciar()
      avisar('Listo: puedes empezar un cálculo hídrico nuevo.', 'exito')
    } catch (error) {
      const mensaje = mensajeUsuarioCalculoHidrico(error)
      setErrorGeneral(mensaje)
      avisar(mensaje, 'error')
    } finally {
      setGuardando(false)
    }
  }

  const avanzar = async () => {
    if (paso === 1) {
      if (!validarPaso1()) return
      setErrores({})
      setErrorGeneral(null)
      setPaso(2)
      return
    }

    if (paso === 2) {
      if (registros.length === 0) {
        const mensaje = 'Registra al menos un dato hídrico antes de calcular.'
        setErrorGeneral(mensaje)
        avisar(mensaje, 'error')
        return
      }
      if (!actividadId && actividades.length > 1 && registros.length > 0) {
        const mensaje = 'Selecciona la actividad del proceso que aplica a los registros directos.'
        setErrorGeneral(mensaje)
        avisar(mensaje, 'error')
        return
      }
      setCalculando(true)
      setErrorGeneral(null)
      try {
        const idsDirectos: string[] = []
        const idsProducto: string[] = []
        for (const registro of registros) {
          const idServidor = idsServidor[registro.id]
          if (!idServidor) continue
          if (registro.tipo === 'producto') idsProducto.push(idServidor)
          else idsDirectos.push(idServidor)
        }
        if (idsDirectos.length + idsProducto.length === 0) {
          const mensaje =
            'Los registros de esta sesión no quedaron guardados en el servidor. Vuelve a agregarlos y calcula de nuevo.'
          setErrorGeneral(mensaje)
          avisar(mensaje, 'error')
          return
        }
        // Siempre mandar ambos arrays: [] en productos evita arrastrar demos viejos del periodo.
        const calculo = await calcularHidrico({
          organizacionId,
          periodoId,
          versionId,
          sedeId,
          ambito: 'SEDE',
          datoHidricoIds: idsDirectos,
          datoHidricoProductoIds: idsProducto,
        })
        setResultado(calculo)
        setPaso(3)
        avisar(
          `Huella hídrica calculada: ${formatearVolumen(calculo.totalHuella, calculo.unidadResultadoSimbolo ?? 'm³')}.`,
          'exito',
        )
      } catch (error) {
        const mensaje = mensajeUsuarioCalculoHidrico(error)
        setErrorGeneral(mensaje)
        avisar(mensaje, 'error')
      } finally {
        setCalculando(false)
      }
    }
  }

  const retroceder = () => {
    setErrores({})
    setErrorGeneral(null)
    setPaso((p) => (p === 3 ? 2 : 1) as Paso)
  }

  return (
    <div className={`cal-formulario${paso === 3 ? ' cal-formulario--resultados' : ''}`}>
      <div className="cal-form-principal vst-tarjeta">
        <ol className="cal-pasos" aria-label="Progreso del cálculo">
          {PASOS.map((item, indice) => {
            const estado = item.n < paso ? 'hecho' : item.n === paso ? 'activo' : 'pendiente'
            return (
              <li key={item.n} className={`cal-paso ${estado}`}>
                <span className="cal-paso-numero">
                  {item.n < paso ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : item.n}
                </span>
                <span className="cal-paso-etiqueta">{item.titulo}</span>
                {indice < PASOS.length - 1 ? (
                  <span
                    className={`cal-conector ${item.n < paso ? 'hecho' : ''}`}
                    aria-hidden="true"
                  />
                ) : null}
              </li>
            )
          })}
        </ol>

        {errorGeneral ? <p className="vst-error" role="alert">{errorGeneral}</p> : null}
        {guardando ? <p className="cal-seccion-texto">Guardando registro en el servidor…</p> : null}

        {paso === 1 ? (
          <section className="cal-seccion" aria-label="Paso 1: datos básicos">
            <h2 className="cal-seccion-titulo">Información general</h2>
            <p className="cal-seccion-texto">
              Define el alcance real del cálculo hídrico. Organizaciones, sedes, periodos y
              metodologías provienen del backend.
            </p>

            <div className="cal-rejilla-campos">
              <div className="vst-campo">
                <label htmlFor="cal-organizacion">Organización</label>
                <select
                  id="cal-organizacion"
                  className="vst-select"
                  value={organizacionId}
                  disabled={cargandoCatalogos}
                  aria-invalid={errores.organizacion ? true : undefined}
                  onChange={(e) => {
                    setOrganizacionId(e.target.value)
                    limpiarError('organizacion')
                  }}
                >
                  <option value="">
                    {cargandoCatalogos ? 'Cargando organizaciones…' : 'Seleccione una organización'}
                  </option>
                  {organizaciones.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre}
                    </option>
                  ))}
                </select>
                {errores.organizacion ? <p className="vst-error">{errores.organizacion}</p> : null}
              </div>

              <div className="vst-campo">
                <label htmlFor="cal-periodo">Periodo de medición</label>
                <select
                  id="cal-periodo"
                  className="vst-select"
                  value={periodoId}
                  disabled={!organizacionId || cargandoOpciones}
                  aria-invalid={errores.periodo ? true : undefined}
                  onChange={(e) => {
                    setPeriodoId(e.target.value)
                    limpiarError('periodo')
                  }}
                >
                  <option value="">
                    {cargandoOpciones ? 'Cargando periodos…' : 'Seleccione un periodo'}
                  </option>
                  {periodos.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre}
                    </option>
                  ))}
                </select>
                {errores.periodo ? <p className="vst-error">{errores.periodo}</p> : null}
              </div>

              <div className="vst-campo">
                <label htmlFor="cal-sede">Sede</label>
                <select
                  id="cal-sede"
                  className="vst-select"
                  value={sedeId}
                  disabled={!organizacionId || cargandoOpciones}
                  aria-invalid={errores.sede ? true : undefined}
                  onChange={(e) => {
                    setSedeId(e.target.value)
                    limpiarError('sede')
                  }}
                >
                  <option value="">
                    {cargandoOpciones ? 'Cargando sedes…' : 'Seleccione una sede'}
                  </option>
                  {sedes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre}
                    </option>
                  ))}
                </select>
                {errores.sede ? <p className="vst-error">{errores.sede}</p> : null}
              </div>

              <div className="vst-campo">
                <label htmlFor="cal-version">Versión metodológica</label>
                <select
                  id="cal-version"
                  className="vst-select"
                  value={versionId}
                  disabled={!organizacionId || cargandoOpciones}
                  aria-invalid={errores.version ? true : undefined}
                  onChange={(e) => {
                    setVersionId(e.target.value)
                    limpiarError('version')
                  }}
                >
                  <option value="">
                    {cargandoOpciones ? 'Cargando metodologías…' : 'Seleccione una versión'}
                  </option>
                  {versiones.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.metodologiaNombre} — {item.numeroVersion}
                    </option>
                  ))}
                </select>
                {errores.version ? <p className="vst-error">{errores.version}</p> : null}
              </div>
            </div>
          </section>
        ) : null}

        {paso === 2 ? (
          <section className="cal-seccion" aria-label="Paso 2: consumo">
            <h2 className="cal-seccion-titulo">Registro de consumo hídrico</h2>
            <p className="cal-seccion-texto">
              Completa los formularios de captura. Cada registro se guarda en el backend antes del
              cálculo.
            </p>

            <div className="cal-rejilla-campos" style={{ marginBottom: '1rem' }}>
              <div className="vst-campo">
                <label htmlFor="cal-actividad">Actividad del proceso</label>
                <select
                  id="cal-actividad"
                  className="vst-select"
                  value={actividadId}
                  onChange={(e) => setActividadId(e.target.value)}
                >
                  <option value="">Seleccione una actividad</option>
                  {actividades.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre}
                      {item.sedeNombre ? ` (${item.sedeNombre})` : ''}
                    </option>
                  ))}
                </select>
                {puede('actividad.crear') ? (
                  <Button variante="contorno" onClick={() => setModalActividad(true)}>
                    <Plus size={16} />
                    Nueva actividad
                  </Button>
                ) : null}
                <p className="cal-seccion-texto">
                  Es la actividad de tu organización (sede → proceso → actividad). Ahí se cuelga el
                  dato en el sistema. No es el nombre del cultivo.
                  {puede('actividad.crear')
                    ? ' Si no está en la lista, créala con «Nueva actividad».'
                    : ' Si no está en la lista, pide a un administrador que la cree en Gestión › Organizaciones › sede.'}
                </p>
              </div>
              <div className="vst-campo">
                <label>Alcance</label>
                <p className="cal-seccion-texto">
                  {organizacion?.nombre ?? '—'} · {periodo?.nombre ?? '—'} · {sede?.nombre ?? '—'}
                </p>
              </div>
            </div>

            <NuevaActividadHidrica
              abierto={modalActividad}
              sedeId={sedeId}
              sedeNombre={sede?.nombre}
              onCerrar={() => setModalActividad(false)}
              onCreada={async (id) => {
                setOpcionesDatos(await opcionesDatosHidricos(organizacionId, sedeId))
                setActividadId(id)
                avisar('Actividad creada y seleccionada.')
              }}
            />

            <RegistroDatoHidrico
              registros={registros}
              actividadSugerida={
                actividades.find((item) => item.id === actividadId)?.nombre ?? ''
              }
              onAgregar={(registro) => {
                void agregarRegistro(registro)
              }}
              onActualizar={(registro) => {
                void actualizarRegistro(registro)
              }}
              onEliminar={(id) => {
                void eliminarRegistro(id)
              }}
              onLimpiarTodos={() => {
                void limpiarTodosLosRegistros()
              }}
              onEmpezarDeNuevo={() => {
                void empezarDeNuevo()
              }}
              limpiando={guardando}
              productos={productos}
              buscarProductos={buscarProductos}
              contaminantes={opcionesDatos?.contaminantes}
              criteriosCalidad={opcionesDatos?.criteriosCalidad}
            />
          </section>
        ) : null}

        {paso === 3 && resultado ? (
          <section className="cal-seccion" aria-label="Paso 3: resultados">
            <ResultadosCalculoHidrico
              resultado={resultado}
              registros={registros}
              organizacionNombre={organizacion?.nombre}
              sedeNombre={sede?.nombre}
              periodoNombre={periodo?.nombre}
              actividadNombre={actividades.find((item) => item.id === actividadId)?.nombre}
              metodologiaNombre={version?.metodologiaNombre ?? resultado.metodologiaNombre}
              numeroVersion={version?.numeroVersion ?? resultado.numeroVersion}
            />
            {pendientes.length > 0 ? (
              <div className="cal-nota" role="status" style={{ marginTop: '1rem' }}>
                <strong>Datos pendientes:</strong> {pendientes.join('; ')}
              </div>
            ) : null}
          </section>
        ) : null}

        <div className="cal-acciones">
          {paso === 1 ? (
            <Button variante="contorno" onClick={reiniciar}>
              Cancelar
            </Button>
          ) : (
            <Button variante="contorno" onClick={retroceder} disabled={calculando || guardando}>
              <ArrowLeft size={15} strokeWidth={2.3} aria-hidden="true" />
              Anterior
            </Button>
          )}

          {paso === 3 ? (
            <>
              {resultado ? (
                <ExportarHuellaHidrica
                  resultado={resultado}
                  registros={registros}
                  organizacionNombre={organizacion?.nombre}
                  sedeNombre={sede?.nombre}
                  periodoNombre={periodo?.nombre}
                  actividadNombre={actividades.find((item) => item.id === actividadId)?.nombre}
                  metodologiaNombre={version?.metodologiaNombre ?? resultado.metodologiaNombre}
                  numeroVersion={version?.numeroVersion ?? resultado.numeroVersion}
                />
              ) : null}
              <Button
                variante="primario"
                onClick={() => void empezarDeNuevo()}
                disabled={guardando}
              >
                <RotateCcw size={15} strokeWidth={2.3} aria-hidden="true" />
                Empezar de nuevo
              </Button>
            </>
          ) : paso === 2 ? (
            <Button
              variante="primario"
              onClick={() => void avanzar()}
              disabled={calculando || guardando}
            >
              {calculando ? (
                <Loader2 size={15} strokeWidth={2.3} className="cal-spin" aria-hidden="true" />
              ) : null}
              {calculando ? 'Calculando…' : 'Calcular huella hídrica'}
            </Button>
          ) : (
            <Button
              variante="primario"
              onClick={() => void avanzar()}
              disabled={cargandoCatalogos || cargandoOpciones}
            >
              Siguiente
              <ArrowRight size={15} strokeWidth={2.3} aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {paso !== 3 ? (
        <aside className={`cal-lamina cal-lamina--paso-${paso}`} aria-hidden="true">
          <div className="cal-lamina-mosaico">
            <img className="cal-lamina-img cal-lamina-img--principal" src={waterdrop} alt="" />
            <img className="cal-lamina-img cal-lamina-img--sec" src={follaje} alt="" />
            <img className="cal-lamina-img cal-lamina-img--ter" src={plantula} alt="" />
          </div>

          <div className="cal-lamina-copy">
            <p className="cal-lamina-kicker">
              <span className="cal-lamina-paso">Paso {paso} de 3</span>
              Huella hídrica
            </p>
            <p className="cal-lamina-texto">Pequeñas acciones, grandes cambios.</p>
            <p className="cal-lamina-sub">
              {paso === 1
                ? 'Define alcance y metodología antes de capturar consumos.'
                : 'Registra verde, azul, gris o productos según tu estudio.'}
            </p>
          </div>

          <div className="cal-lamina-componentes">
            <p className="cal-lamina-titulo">Cómo se calcula cada componente</p>
            <ul className="cal-lamina-tips">
              <li className="cal-lamina-tip cal-lamina-tip--verde">
                <strong>Agua verde</strong>
                <span>Lluvia del cultivo</span>
                <code>ET × área</code>
              </li>
              <li className="cal-lamina-tip cal-lamina-tip--azul">
                <strong>Agua azul</strong>
                <span>Captación neta</span>
                <code>Captación − retorno</code>
              </li>
              <li className="cal-lamina-tip cal-lamina-tip--gris">
                <strong>Agua gris</strong>
                <span>Dilución de carga</span>
                <code>L / (Cmax − Cnat)</code>
              </li>
              <li className="cal-lamina-tip cal-lamina-tip--producto">
                <strong>Producto</strong>
                <span>Huella indirecta</span>
                <code>Cantidad × factor</code>
              </li>
            </ul>
          </div>
        </aside>
      ) : null}
    </div>
  )
}
