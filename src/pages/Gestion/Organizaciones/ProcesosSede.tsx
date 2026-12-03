import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ListTree, Pencil, Plus, Power, Workflow } from 'lucide-react'
import PlantillaVista, { useAviso } from '../../../components/layout/PlantillaVista'
import PageHeader from '../../../components/common/PageHeader'
import Button from '../../../components/common/Button'
import { usePerfil } from '../../../context/PerfilContext'
import ModalFicha from './components/ModalFicha'
import { obtenerOrganizacion, obtenerSede } from '../../../services/organizacionesService'
import type { Organizacion, Sede } from '../../../services/organizacionesService'
import {
  actualizarActividad,
  actualizarProceso,
  cambiarEstadoActividad,
  cambiarEstadoProceso,
  crearActividad,
  crearProceso,
  listarActividades,
  listarProcesos,
} from '../../../services/procesosService'
import type { Ficha, FichaFormulario } from '../../../services/procesosService'
import './Organizaciones.css'

export default function ProcesosSede() {
  const { id = '', sedeId = '' } = useParams()
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrearProceso = puede('proceso.crear')
  const puedeEditarProceso = puede('proceso.editar')
  const puedeCrearActividad = puede('actividad.crear')
  const puedeEditarActividad = puede('actividad.editar')

  const [organizacion, setOrganizacion] = useState<Organizacion | null>(null)
  const [sede, setSede] = useState<Sede | null>(null)
  const [procesos, setProcesos] = useState<Ficha[]>([])
  const [actividades, setActividades] = useState<Ficha[]>([])
  const [procesoActivo, setProcesoActivo] = useState<Ficha | null>(null)
  const [cargando, setCargando] = useState(true)
  const [modalProceso, setModalProceso] = useState(false)
  const [edicionProceso, setEdicionProceso] = useState<Ficha | null>(null)
  const [modalActividad, setModalActividad] = useState(false)
  const [edicionActividad, setEdicionActividad] = useState<Ficha | null>(null)

  const cargarActividades = useCallback(async (proceso: Ficha | null) => {
    if (!proceso) {
      setActividades([])
      return
    }
    const lista = await listarActividades(proceso.id)
    setActividades(lista)
  }, [])

  const recargar = useCallback(async () => {
    try {
      const [ficha, lugar, lista] = await Promise.all([
        obtenerOrganizacion(id),
        obtenerSede(sedeId),
        listarProcesos(sedeId),
      ])
      setOrganizacion(ficha)
      setSede(lugar)
      setProcesos(lista)
      setProcesoActivo((actual) => {
        if (!actual) return lista[0] ?? null
        return lista.find((proceso) => proceso.id === actual.id) ?? lista[0] ?? null
      })
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar los procesos.')
    } finally {
      setCargando(false)
    }
  }, [avisar, id, sedeId])

  useEffect(() => {
    void recargar()
  }, [recargar])

  useEffect(() => {
    void cargarActividades(procesoActivo).catch((error: unknown) => {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar las actividades.')
    })
  }, [procesoActivo, cargarActividades, avisar])

  async function guardarProceso(datos: FichaFormulario) {
    try {
      if (edicionProceso) {
        const actualizado = await actualizarProceso(edicionProceso.id, datos)
        if (procesoActivo?.id === actualizado.id) setProcesoActivo(actualizado)
        avisar('Proceso actualizado.')
      } else {
        await crearProceso(sedeId, datos)
        avisar('Proceso creado.')
      }
      await recargar()
      return true
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar el proceso.')
      return false
    }
  }

  async function alternarProceso(proceso: Ficha) {
    const siguiente = proceso.estado === 'activo' ? 'inactivo' : 'activo'
    try {
      const actualizado = await cambiarEstadoProceso(proceso, siguiente)
      if (procesoActivo?.id === actualizado.id) setProcesoActivo(actualizado)
      avisar(siguiente === 'activo' ? 'Proceso activado.' : 'Proceso desactivado.')
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado del proceso.')
    }
  }

  async function guardarActividad(datos: FichaFormulario) {
    if (!procesoActivo) return false
    try {
      if (edicionActividad) {
        await actualizarActividad(edicionActividad.id, datos)
        avisar('Actividad actualizada.')
      } else {
        await crearActividad(procesoActivo.id, datos)
        avisar('Actividad creada.')
      }
      await cargarActividades(procesoActivo)
      await recargar()
      return true
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar la actividad.')
      return false
    }
  }

  async function alternarActividad(actividad: Ficha) {
    const siguiente = actividad.estado === 'activo' ? 'inactivo' : 'activo'
    try {
      await cambiarEstadoActividad(actividad, siguiente)
      avisar(siguiente === 'activo' ? 'Actividad activada.' : 'Actividad desactivada.')
      await cargarActividades(procesoActivo)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado de la actividad.')
    }
  }

  const titulo = sede ? `Procesos de ${sede.nombre}` : 'Procesos'
  const procesosActivos = procesos.filter((proceso) => proceso.estado === 'activo').length

  return (
    <PlantillaVista titulo={titulo} className="gst gst-usuarios">
      <PageHeader
        titulo="Procesos y actividades"
        subtitulo="Elige un proceso a la izquierda y administra sus actividades a la derecha."
        acciones={
          <div className="gst-acciones">
            <Link to={`/gestion/organizaciones/${id}`} className="hv-btn hv-btn-contorno">
              <ArrowLeft size={16} />
              Sedes
            </Link>
            {puedeCrearProceso && sede?.estado === 'activo' ? (
              <Button
                onClick={() => {
                  setEdicionProceso(null)
                  setModalProceso(true)
                }}
              >
                <Plus size={16} />
                Nuevo proceso
              </Button>
            ) : null}
          </div>
        }
      />

      {sede ? (
        <section className="org-overview" aria-label="Resumen de la sede">
          <div className="org-overview-lado org-overview-lado--resumen">
            <div className="org-overview-icono" aria-hidden="true">
              <Workflow size={24} />
            </div>
            <div>
              <h2 className="org-overview-nombre">{sede.nombre}</h2>
              <p className="org-overview-id">
                {sede.codigo ? `Código ${sede.codigo}` : 'Sin código'}
                {organizacion ? ` · ${organizacion.nombre}` : ''}
              </p>
            </div>
            <span className={`org-badge${sede.estado === 'inactivo' ? ' org-badge--inactivo' : ''}`}>
              <span className="org-badge-punto" aria-hidden="true" />
              {sede.estado === 'activo' ? 'Activa' : 'Inactiva'}
            </span>
            <div className="org-meta">
              <div className="org-meta-fila">
                <span>Responsable</span>
                <b>{sede.responsableNombre || 'Sin responsable'}</b>
              </div>
              <div className="org-meta-fila">
                <span>Procesos activos</span>
                <b>
                  {procesosActivos} de {procesos.length}
                </b>
              </div>
              <div className="org-meta-fila">
                <span>Ubicación</span>
                <b>
                  {organizacion
                    ? `${organizacion.municipioNombre}, ${organizacion.departamentoNombre}`
                    : '—'}
                </b>
              </div>
            </div>
            <div className="org-overview-barra">
              {sede.direccion || sede.correo || 'Sede operativa del inventario'}
            </div>
          </div>

          <div className="org-overview-lado org-overview-lado--detalle">
            <h3 className="org-overview-detalle-titulo">Detalle de la sede</h3>
            <p className="org-overview-detalle-texto">
              Los procesos agrupan las actividades que luego alimentan la calculadora de huella.
            </p>
            <div className="org-overview-chips">
              {sede.responsableCargo ? (
                <span className="org-chip">{sede.responsableCargo}</span>
              ) : null}
              {sede.telefono ? <span className="org-chip">{sede.telefono}</span> : null}
              {sede.correo ? <span className="org-chip">{sede.correo}</span> : null}
            </div>
          </div>
        </section>
      ) : null}

      {cargando ? (
        <div className="gst-cargando" role="status">
          <span className="gst-spinner" aria-hidden="true" />
          Cargando procesos…
        </div>
      ) : (
        <div className="org-panel-doble">
          <section className="org-panel" aria-label="Procesos">
            <div className="org-panel-cabeza">
              <h2>Procesos</h2>
              {puedeCrearProceso && sede?.estado === 'activo' ? (
                <button
                  type="button"
                  className="org-btn-suave"
                  onClick={() => {
                    setEdicionProceso(null)
                    setModalProceso(true)
                  }}
                >
                  <Plus size={14} />
                  Nuevo
                </button>
              ) : null}
            </div>

            {procesos.length === 0 ? (
              <div className="org-vacio-suave">
                <h3>Sin procesos</h3>
                <p>Crea el primer proceso de esta sede.</p>
              </div>
            ) : (
              <div className="org-panel-lista">
                {procesos.map((proceso) => {
                  const activo = procesoActivo?.id === proceso.id
                  return (
                    <article
                      key={proceso.id}
                      className={`org-item${activo ? ' is-activo' : ''}${proceso.estado === 'inactivo' ? ' is-inactiva' : ''}`}
                    >
                      <button
                        type="button"
                        className="org-item-boton"
                        onClick={() => setProcesoActivo(proceso)}
                      >
                        <div className="org-item-arriba">
                          <div>
                            <h3>{proceso.nombre}</h3>
                            <p>{proceso.actividadesActivas ?? 0} actividades activas</p>
                          </div>
                          <span
                            className={`org-badge${proceso.estado === 'inactivo' ? ' org-badge--inactivo' : ''}`}
                          >
                            <span className="org-badge-punto" aria-hidden="true" />
                            {proceso.estado === 'activo' ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                        {proceso.descripcion ? (
                          <p className="org-item-desc">{proceso.descripcion}</p>
                        ) : null}
                      </button>
                      {puedeEditarProceso ? (
                        <div className="org-item-acciones">
                          <button
                            type="button"
                            className="org-btn-suave"
                            onClick={() => {
                              setEdicionProceso(proceso)
                              setModalProceso(true)
                            }}
                          >
                            <Pencil size={14} />
                            Editar
                          </button>
                          <button
                            type="button"
                            className={`org-btn-suave ${proceso.estado === 'activo' ? 'org-btn-suave--peligro' : 'org-btn-suave--ok'}`}
                            onClick={() => void alternarProceso(proceso)}
                          >
                            <Power size={14} />
                            {proceso.estado === 'activo' ? 'Desactivar' : 'Activar'}
                          </button>
                        </div>
                      ) : null}
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          <section className="org-panel" aria-label="Actividades del proceso">
            <div className="org-panel-cabeza">
              <h2>
                {procesoActivo ? `Actividades · ${procesoActivo.nombre}` : 'Actividades'}
              </h2>
              {puedeCrearActividad && procesoActivo?.estado === 'activo' ? (
                <button
                  type="button"
                  className="org-btn-suave org-btn-suave--primario"
                  onClick={() => {
                    setEdicionActividad(null)
                    setModalActividad(true)
                  }}
                >
                  <Plus size={14} />
                  Nueva actividad
                </button>
              ) : null}
            </div>

            {!procesoActivo ? (
              <div className="org-vacio-suave">
                <ListTree size={22} aria-hidden="true" />
                <h3>Selecciona un proceso</h3>
                <p>Al elegirlo verás aquí sus actividades.</p>
              </div>
            ) : actividades.length === 0 ? (
              <div className="org-vacio-suave">
                <h3>Sin actividades</h3>
                <p>Este proceso todavía no tiene actividades registradas.</p>
              </div>
            ) : (
              <div className="org-panel-lista">
                {actividades.map((actividad) => (
                  <article
                    key={actividad.id}
                    className={`org-tarjeta${actividad.estado === 'inactivo' ? ' is-inactiva' : ''}`}
                    style={{ boxShadow: 'none' }}
                  >
                    <div className="org-tarjeta-arriba">
                      <div className="org-tarjeta-identidad">
                        <span className="org-tarjeta-icono" aria-hidden="true">
                          <ListTree size={16} />
                        </span>
                        <div>
                          <h3>{actividad.nombre}</h3>
                          <p>{actividad.descripcion || 'Sin descripción'}</p>
                        </div>
                      </div>
                      <span
                        className={`org-badge${actividad.estado === 'inactivo' ? ' org-badge--inactivo' : ''}`}
                      >
                        <span className="org-badge-punto" aria-hidden="true" />
                        {actividad.estado === 'activo' ? 'Activa' : 'Inactiva'}
                      </span>
                    </div>
                    {puedeEditarActividad ? (
                      <div className="org-tarjeta-pie">
                        <button
                          type="button"
                          className="org-btn-suave"
                          onClick={() => {
                            setEdicionActividad(actividad)
                            setModalActividad(true)
                          }}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`org-btn-suave ${actividad.estado === 'activo' ? 'org-btn-suave--peligro' : 'org-btn-suave--ok'}`}
                          onClick={() => void alternarActividad(actividad)}
                        >
                          <Power size={14} />
                          {actividad.estado === 'activo' ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <ModalFicha
        abierto={modalProceso}
        titulo={edicionProceso ? 'Editar proceso' : 'Nuevo proceso'}
        ficha={edicionProceso}
        onCerrar={() => setModalProceso(false)}
        onGuardar={guardarProceso}
      />
      <ModalFicha
        abierto={modalActividad}
        titulo={edicionActividad ? 'Editar actividad' : 'Nueva actividad'}
        ficha={edicionActividad}
        onCerrar={() => setModalActividad(false)}
        onGuardar={guardarActividad}
      />
    </PlantillaVista>
  )
}
