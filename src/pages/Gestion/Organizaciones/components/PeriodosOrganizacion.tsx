import { useCallback, useEffect, useState } from 'react'
import { CalendarRange, Pencil, Plus } from 'lucide-react'
import { useAviso } from '../../../../components/layout/PlantillaVista'
import Button from '../../../../components/common/Button'
import { usePerfil } from '../../../../context/PerfilContext'
import {
  actualizarPeriodo,
  crearPeriodo,
  etiquetaPeriodo,
  listarPeriodos,
} from '../../../../services/periodosService'
import type { Periodo, PeriodoFormulario } from '../../../../services/periodosService'
import ModalPeriodo from './ModalPeriodo'

function fechaLegible(iso: string) {
  const [anio, mes, dia] = iso.split('-')
  if (!anio || !mes || !dia) return iso
  return `${dia}/${mes}/${anio}`
}

function claseEstado(estado: Periodo['estado']) {
  if (estado === 'ABIERTO') return ''
  return ' org-badge--inactivo'
}

export default function PeriodosOrganizacion({
  organizacionId,
  embebido = false,
}: {
  organizacionId: string
  /** Si va dentro de una pestaña, no repite título ni tarjeta externa. */
  embebido?: boolean
}) {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeVer = puede('periodo.ver')
  const puedeCrear = puede('periodo.crear')
  const puedeEditar = puede('periodo.editar')
  const [periodos, setPeriodos] = useState<Periodo[]>([])
  const [cargando, setCargando] = useState(true)
  const [modal, setModal] = useState(false)
  const [edicion, setEdicion] = useState<Periodo | null>(null)

  const recargar = useCallback(async () => {
    if (!puedeVer) {
      setCargando(false)
      return
    }
    try {
      setPeriodos(await listarPeriodos(organizacionId))
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudieron cargar los periodos.')
    } finally {
      setCargando(false)
    }
  }, [avisar, organizacionId, puedeVer])

  useEffect(() => {
    void recargar()
  }, [recargar])

  async function guardar(datos: PeriodoFormulario) {
    try {
      if (edicion) {
        await actualizarPeriodo(edicion.id, datos)
        avisar('Periodo actualizado.')
      } else {
        await crearPeriodo(organizacionId, datos)
        avisar('Periodo creado.')
      }
      await recargar()
      return true
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar el periodo.')
      return false
    }
  }

  if (!puedeVer) return null

  const contenido = (
    <>
      {!embebido ? (
        <div className="org-seccion-cabeza">
          <div>
            <h2>Periodos de medición</h2>
            <p>Calendario propio de esta organización para registrar y calcular.</p>
          </div>
          {puedeCrear ? (
            <Button
              onClick={() => {
                setEdicion(null)
                setModal(true)
              }}
            >
              <Plus size={16} />
              Nuevo periodo
            </Button>
          ) : null}
        </div>
      ) : puedeCrear ? (
        <div className="org-seccion-cabeza">
          <div>
            <h2 className="org-sr-only">Periodos</h2>
            <p>Solo esta empresa usa estas fechas. Crea un periodo abierto antes de calcular.</p>
          </div>
          <Button
            onClick={() => {
              setEdicion(null)
              setModal(true)
            }}
          >
            <Plus size={16} />
            Nuevo periodo
          </Button>
        </div>
      ) : (
        <p className="org-ayuda">Solo esta empresa usa estas fechas de medición.</p>
      )}

      {cargando ? (
        <div className="gst-cargando" role="status">
          <span className="gst-spinner" aria-hidden="true" />
          Cargando periodos…
        </div>
      ) : periodos.length === 0 ? (
        <div className="org-vacio-suave">
          <CalendarRange size={26} aria-hidden="true" />
          <h3>Sin periodos</h3>
          <p>Crea el primero para poder registrar papeles y calcular la huella.</p>
        </div>
      ) : (
        <div className="org-rejilla">
          {periodos.map((periodo) => (
            <article key={periodo.id} className="org-tarjeta org-tarjeta--periodo">
              <div className="org-tarjeta-arriba">
                <div className="org-tarjeta-identidad">
                  <span className="org-tarjeta-icono" aria-hidden="true">
                    <CalendarRange size={18} />
                  </span>
                  <div>
                    <h3>{periodo.nombre}</h3>
                    <p>
                      {fechaLegible(periodo.fechaInicio)} — {fechaLegible(periodo.fechaFin)}
                    </p>
                  </div>
                </div>
                <span className={`org-badge${claseEstado(periodo.estado)}`}>
                  <span className="org-badge-punto" aria-hidden="true" />
                  {etiquetaPeriodo(periodo.estado)}
                </span>
              </div>

              <div className="org-tarjeta-cuerpo">
                <div>
                  Inicio: <b>{fechaLegible(periodo.fechaInicio)}</b>
                </div>
                <div>
                  Fin: <b>{fechaLegible(periodo.fechaFin)}</b>
                </div>
              </div>

              {puedeEditar ? (
                <div className="org-tarjeta-pie">
                  <button
                    type="button"
                    className="org-btn-suave"
                    onClick={() => {
                      setEdicion(periodo)
                      setModal(true)
                    }}
                  >
                    <Pencil size={14} />
                    Editar periodo
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <ModalPeriodo
        abierto={modal}
        periodo={edicion}
        onCerrar={() => setModal(false)}
        onGuardar={guardar}
      />
    </>
  )

  if (embebido) return <section aria-label="Periodos de medición">{contenido}</section>

  return <section className="org-seccion-bloque">{contenido}</section>
}
