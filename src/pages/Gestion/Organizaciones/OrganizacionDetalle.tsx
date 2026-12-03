import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  ListTree,
  MapPin,
  Pencil,
  Plus,
  Power,
  Warehouse,
} from 'lucide-react'
import PlantillaVista, { useAviso } from '../../../components/layout/PlantillaVista'
import PageHeader from '../../../components/common/PageHeader'
import Button from '../../../components/common/Button'
import { usePerfil } from '../../../context/PerfilContext'
import ModalSede from './components/ModalSede'
import PeriodosOrganizacion from './components/PeriodosOrganizacion'
import {
  actualizarSede,
  cambiarEstadoSede,
  crearSede,
  etiquetaTipo,
  listarSedes,
  obtenerOrganizacion,
} from '../../../services/organizacionesService'
import type { Organizacion, Sede, SedeFormulario } from '../../../services/organizacionesService'
import './Organizaciones.css'

export default function OrganizacionDetalle() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrear = puede('sede.crear')
  const puedeEditar = puede('sede.editar')
  const puedeVerProcesos = puede('proceso.ver')

  const [organizacion, setOrganizacion] = useState<Organizacion | null>(null)
  const [sedes, setSedes] = useState<Sede[]>([])
  const [cargando, setCargando] = useState(true)
  const [modalSede, setModalSede] = useState(false)
  const [edicion, setEdicion] = useState<Sede | null>(null)

  const recargar = useCallback(async () => {
    try {
      const [ficha, lista] = await Promise.all([obtenerOrganizacion(id), listarSedes(id)])
      setOrganizacion(ficha)
      setSedes(lista)
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar la organización.')
    } finally {
      setCargando(false)
    }
  }, [avisar, id])

  useEffect(() => {
    void recargar()
  }, [recargar])

  async function guardarSede(datos: SedeFormulario) {
    try {
      if (edicion) {
        await actualizarSede(edicion.id, datos)
        avisar('Sede actualizada.')
      } else {
        await crearSede(id, datos)
        avisar('Sede creada.')
      }
      await recargar()
      return true
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar la sede.')
      return false
    }
  }

  async function alternar(sede: Sede) {
    const siguiente = sede.estado === 'activo' ? 'inactivo' : 'activo'
    try {
      await cambiarEstadoSede(sede, siguiente)
      avisar(siguiente === 'activo' ? 'Sede activada.' : 'Sede desactivada.')
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado de la sede.')
    }
  }

  const titulo = organizacion?.nombre ?? 'Organización'
  const sedesActivas = sedes.filter((sede) => sede.estado === 'activo').length

  return (
    <PlantillaVista titulo={titulo} className="gst gst-usuarios">
      <PageHeader
        titulo="Sedes de la organización"
        subtitulo="Consulta el resumen, crea sedes y entra a sus procesos y actividades."
        acciones={
          <div className="gst-acciones">
            <Link to="/gestion/organizaciones" className="hv-btn hv-btn-contorno">
              <ArrowLeft size={16} />
              Organizaciones
            </Link>
            {puedeCrear && organizacion?.estado === 'activo' ? (
              <Button
                onClick={() => {
                  setEdicion(null)
                  setModalSede(true)
                }}
              >
                <Plus size={16} />
                Nueva sede
              </Button>
            ) : null}
          </div>
        }
      />

      {organizacion ? (
        <section className="org-overview" aria-label="Resumen de la organización">
          <div className="org-overview-lado org-overview-lado--resumen">
            <div className="org-overview-icono" aria-hidden="true">
              <Building2 size={24} />
            </div>
            <div>
              <h2 className="org-overview-nombre">{organizacion.nombre}</h2>
              <p className="org-overview-id">
                {organizacion.nombreCorto ? `${organizacion.nombreCorto} · ` : ''}
                NIT {organizacion.nit}
              </p>
            </div>
            <span
              className={`org-badge${organizacion.estado === 'inactivo' ? ' org-badge--inactivo' : ''}`}
            >
              <span className="org-badge-punto" aria-hidden="true" />
              {organizacion.estado === 'activo' ? 'Activa' : 'Inactiva'}
            </span>
            <div className="org-meta">
              <div className="org-meta-fila">
                <span>Ubicación</span>
                <b>
                  {organizacion.municipioNombre}, {organizacion.departamentoNombre}
                </b>
              </div>
              <div className="org-meta-fila">
                <span>Tipo</span>
                <b>{etiquetaTipo(organizacion.tipo)}</b>
              </div>
              <div className="org-meta-fila">
                <span>Sedes activas</span>
                <b>
                  {sedesActivas} de {sedes.length}
                </b>
              </div>
            </div>
            <div className="org-overview-barra">
              {organizacion.sectorEconomico || 'Sin sector económico registrado'}
            </div>
          </div>

          <div className="org-overview-lado org-overview-lado--detalle">
            <h3 className="org-overview-detalle-titulo">Datos de la organización</h3>
            <p className="org-overview-detalle-texto">
              Usa las sedes para organizar procesos y actividades del inventario de huella.
            </p>
            <div className="org-overview-chips">
              {organizacion.direccion ? (
                <span className="org-chip">
                  <MapPin size={14} aria-hidden="true" />
                  {organizacion.direccion}
                </span>
              ) : null}
              {organizacion.correo ? <span className="org-chip">{organizacion.correo}</span> : null}
              {organizacion.telefono ? <span className="org-chip">{organizacion.telefono}</span> : null}
              {organizacion.representanteNombre ? (
                <span className="org-chip">Representante: {organizacion.representanteNombre}</span>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {organizacion ? <PeriodosOrganizacion organizacionId={id} /> : null}

      <section className="org-seccion-bloque" aria-label="Sedes">
        <div className="org-seccion-cabeza">
          <div>
            <h2>Sedes</h2>
            <p>Cada sede concentra sus procesos operativos y actividades.</p>
          </div>
        </div>

        {cargando ? (
          <div className="gst-cargando" role="status">
            <span className="gst-spinner" aria-hidden="true" />
            Cargando sedes…
          </div>
        ) : sedes.length === 0 ? (
          <div className="org-vacio-suave vst-tarjeta">
            <h3>Aún no hay sedes</h3>
            <p>Crea la primera sede para empezar a registrar procesos y actividades.</p>
          </div>
        ) : (
          <div className="org-rejilla">
            {sedes.map((sede) => (
              <article
                key={sede.id}
                className={`org-tarjeta${sede.estado === 'inactivo' ? ' is-inactiva' : ''}`}
              >
                <div className="org-tarjeta-arriba">
                  <div className="org-tarjeta-identidad">
                    <span className="org-tarjeta-icono" aria-hidden="true">
                      <Warehouse size={18} />
                    </span>
                    <div>
                      <h3>{sede.nombre}</h3>
                      <p>{sede.codigo || sede.direccion || 'Sin código'}</p>
                    </div>
                  </div>
                  <span className={`org-badge${sede.estado === 'inactivo' ? ' org-badge--inactivo' : ''}`}>
                    <span className="org-badge-punto" aria-hidden="true" />
                    {sede.estado === 'activo' ? 'Activa' : 'Inactiva'}
                  </span>
                </div>

                <div className="org-tarjeta-cuerpo">
                  <div>
                    Responsable: <b>{sede.responsableNombre || 'Sin responsable'}</b>
                    {sede.responsableCargo ? ` · ${sede.responsableCargo}` : ''}
                  </div>
                  <div>
                    Procesos activos: <b>{sede.procesosActivos}</b>
                  </div>
                </div>

                <div className="org-tarjeta-pie">
                  {puedeVerProcesos ? (
                    <button
                      type="button"
                      className="org-btn-suave org-btn-suave--primario"
                      onClick={() => navigate(`/gestion/organizaciones/${id}/sedes/${sede.id}`)}
                    >
                      <ListTree size={14} />
                      Procesos
                    </button>
                  ) : null}
                  {puedeEditar ? (
                    <>
                      <button
                        type="button"
                        className="org-btn-suave"
                        onClick={() => {
                          setEdicion(sede)
                          setModalSede(true)
                        }}
                      >
                        <Pencil size={14} />
                        Editar
                      </button>
                      <button
                        type="button"
                        className={`org-btn-suave ${sede.estado === 'activo' ? 'org-btn-suave--peligro' : 'org-btn-suave--ok'}`}
                        onClick={() => void alternar(sede)}
                      >
                        <Power size={14} />
                        {sede.estado === 'activo' ? 'Desactivar' : 'Activar'}
                      </button>
                    </>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ModalSede
        abierto={modalSede}
        sede={edicion}
        onCerrar={() => setModalSede(false)}
        onGuardar={guardarSede}
      />
    </PlantillaVista>
  )
}
