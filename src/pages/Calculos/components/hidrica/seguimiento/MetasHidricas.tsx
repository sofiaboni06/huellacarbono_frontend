import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Pencil, Plus, Power } from 'lucide-react'
import Button from '../../../../../components/common/Button'
import Modal from '../../../../../components/common/Modal'
import { useAviso } from '../../../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../../../context/PerfilContext'
import {
  ETIQUETA_ESTADO_META,
  actualizarMetaHidrica,
  crearMetaHidrica,
  listarMetasHidricas,
  obtenerSeguimientoHidrico,
} from '../../../../../services/seguimientoHidricoService'
import type {
  MetaHidrica,
  PuntoHistoricoHidrico,
  SeguimientoHidrico,
} from '../../../../../services/seguimientoHidricoService'
import AlertasHidricas from './AlertasHidricas'
import { FiltroAlcanceHidrico, useAlcanceHidrico } from './useAlcanceHidrico'
import { formatoM3 } from './formato'
import './seguimientoHidrico.css'

type Formulario = { sedeId: string; periodoId: string; porcentaje: string; observacion: string }

const VACIO: Formulario = { sedeId: '', periodoId: '', porcentaje: '', observacion: '' }

function validarPorcentaje(texto: string): number | null {
  const valor = Number(texto.replace(',', '.'))
  if (!Number.isFinite(valor) || valor <= 0 || valor > 100) return null
  return Math.round(valor * 100) / 100
}

export default function MetasHidricas() {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrear = puede('meta_hidrica.crear')
  const puedeEditar = puede('meta_hidrica.editar')
  const alcance = useAlcanceHidrico()
  const [metas, setMetas] = useState<MetaHidrica[]>([])
  const [seguimiento, setSeguimiento] = useState<SeguimientoHidrico | null>(null)
  const [cargando, setCargando] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const [edicion, setEdicion] = useState<MetaHidrica | null>(null)
  const [datos, setDatos] = useState<Formulario>(VACIO)
  const [enviando, setEnviando] = useState(false)

  const recargar = useCallback(async () => {
    if (!alcance.organizacionId) {
      setMetas([])
      setSeguimiento(null)
      return
    }
    setCargando(true)
    try {
      const sede = alcance.sedeId || undefined
      const [lista, estado] = await Promise.all([
        listarMetasHidricas(alcance.organizacionId, sede),
        obtenerSeguimientoHidrico(alcance.organizacionId, sede),
      ])
      setMetas(lista)
      setSeguimiento(estado)
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar las metas.', 'error')
    } finally {
      setCargando(false)
    }
  }, [alcance.organizacionId, alcance.sedeId, avisar])

  useEffect(() => {
    void recargar()
  }, [recargar])

  const evaluacionPorMeta = useMemo(() => {
    const mapa = new Map<number, NonNullable<PuntoHistoricoHidrico['meta']>>()
    for (const serie of seguimiento?.series ?? []) {
      for (const punto of serie.puntos) if (punto.meta) mapa.set(punto.meta.id, punto.meta)
    }
    return mapa
  }, [seguimiento])

  function abrir(meta: MetaHidrica | null) {
    setEdicion(meta)
    setDatos(
      meta
        ? {
            sedeId: String(meta.sedeId),
            periodoId: String(meta.periodoId),
            porcentaje: String(meta.porcentajeReduccion),
            observacion: meta.observacion ?? '',
          }
        : { ...VACIO, sedeId: alcance.sedeId },
    )
    setAbierto(true)
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const porcentaje = validarPorcentaje(datos.porcentaje)
    if (porcentaje === null) {
      avisar('El porcentaje de reducción debe estar entre 0,01 y 100.', 'error')
      return
    }
    setEnviando(true)
    try {
      if (edicion) {
        await actualizarMetaHidrica(edicion.id, {
          porcentajeReduccion: porcentaje,
          observacion: datos.observacion.trim() || null,
        })
      } else {
        await crearMetaHidrica({
          sedeId: datos.sedeId,
          periodoId: datos.periodoId,
          porcentajeReduccion: porcentaje,
          observacion: datos.observacion,
        })
      }
      avisar(edicion ? 'Meta actualizada.' : 'Meta creada.')
      setAbierto(false)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar la meta.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  function alternar(meta: MetaHidrica) {
    void actualizarMetaHidrica(meta.id, { active: !meta.active })
      .then(async () => {
        avisar(meta.active ? 'Meta desactivada.' : 'Meta activada.')
        await recargar()
      })
      .catch((error: unknown) => avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado.', 'error'))
  }

  return (
    <div className="shg">
      <section className="vst-tarjeta shg-tarjeta">
        <FiltroAlcanceHidrico alcance={alcance} prefijo="shg-metas" />
        <p className="shg-ayuda">
          La meta dice cuánto debe bajar la huella de una sede en un periodo frente al último periodo calculado
          (línea base). Cuando el periodo termina, el sistema compara el último cálculo con el objetivo y avisa si se cumplió.
        </p>
      </section>

      {!alcance.organizacionId ? (
        <p className="shg-vacio">Elige una organización para gestionar sus metas.</p>
      ) : (
        <>
          {seguimiento ? <AlertasHidricas alertas={seguimiento.alertas} /> : null}

          <section className="vst-tarjeta shg-tarjeta" aria-labelledby="shg-metas-titulo">
            <div className="shg-cabecera">
              <h2 id="shg-metas-titulo" className="shg-titulo">Metas de reducción</h2>
              {puedeCrear ? (
                <Button onClick={() => abrir(null)} disabled={alcance.sedes.length === 0}>
                  <Plus size={16} />
                  Nueva meta
                </Button>
              ) : null}
            </div>
            {cargando ? (
              <div className="gst-cargando" role="status">Cargando…</div>
            ) : metas.length === 0 ? (
              <p className="shg-vacio">No hay metas. Crea una para empezar a medir el avance de cada sede.</p>
            ) : (
              <div className="gst-tabla-envoltura">
                <table className="gst-tabla">
                  <thead>
                    <tr>
                      <th scope="col">Sede y periodo</th>
                      <th scope="col">Reducción</th>
                      <th scope="col">Línea base → objetivo</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metas.map((meta) => {
                      const evaluacion = evaluacionPorMeta.get(meta.id)
                      return (
                        <tr key={meta.id} className={meta.active ? '' : 'gst-fila--inactiva'}>
                          <td>
                            <b>{meta.sedeNombre}</b>
                            <div className="gst-correo">{meta.periodoNombre}{meta.periodoFin ? ` · termina ${meta.periodoFin}` : ''}</div>
                          </td>
                          <td>
                            Bajar {meta.porcentajeReduccion}%
                            {meta.observacion ? <div className="gst-correo">{meta.observacion}</div> : null}
                          </td>
                          <td>
                            {evaluacion?.lineaBase != null && evaluacion.objetivo != null
                              ? `${formatoM3(evaluacion.lineaBase)} → ${formatoM3(evaluacion.objetivo)}`
                              : <span className="shg-tenue">Sin línea base</span>}
                          </td>
                          <td>
                            {!meta.active ? (
                              <span className="gst-estado gst-estado--inactivo">Inactiva</span>
                            ) : evaluacion ? (
                              <span className={`shg-estado shg-estado--${evaluacion.estado.toLowerCase()}`}>
                                {ETIQUETA_ESTADO_META[evaluacion.estado]}
                              </span>
                            ) : (
                              <span className="shg-tenue">—</span>
                            )}
                          </td>
                          <td>
                            {puedeEditar ? (
                              <span className="gst-acciones">
                                <button type="button" className="gst-accion" aria-label={`Editar meta de ${meta.sedeNombre} ${meta.periodoNombre}`} onClick={() => abrir(meta)}>
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className={`gst-accion ${meta.active ? 'gst-accion--apagar' : 'gst-accion--encender'}`}
                                  aria-label={meta.active ? 'Desactivar meta' : 'Activar meta'}
                                  onClick={() => alternar(meta)}
                                >
                                  <Power size={15} />
                                </button>
                              </span>
                            ) : null}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <Modal abierto={abierto} titulo={edicion ? 'Editar meta' : 'Nueva meta de reducción'} onCerrar={() => setAbierto(false)} ancho="560px">
        <form className="gst-modal" onSubmit={guardar}>
          <div className="gst-rejilla">
            <div className="vst-campo">
              <label htmlFor="meta-sede">Sede *</label>
              <select id="meta-sede" className="vst-select" value={datos.sedeId} disabled={Boolean(edicion)} onChange={(e) => setDatos((d) => ({ ...d, sedeId: e.target.value }))} required>
                <option value="">Selecciona</option>
                {alcance.sedes.map((s) => (
                  <option key={s.id} value={s.id}>{s.nombre}</option>
                ))}
                {edicion && !alcance.sedes.some((s) => s.id === datos.sedeId) ? (
                  <option value={datos.sedeId}>{edicion.sedeNombre}</option>
                ) : null}
              </select>
            </div>
            <div className="vst-campo">
              <label htmlFor="meta-periodo">Periodo *</label>
              <select id="meta-periodo" className="vst-select" value={datos.periodoId} disabled={Boolean(edicion)} onChange={(e) => setDatos((d) => ({ ...d, periodoId: e.target.value }))} required>
                <option value="">Selecciona</option>
                {alcance.periodos.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
                {edicion && !alcance.periodos.some((p) => p.id === datos.periodoId) ? (
                  <option value={datos.periodoId}>{edicion.periodoNombre}</option>
                ) : null}
              </select>
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="meta-porcentaje">¿Cuánto debe bajar la huella? (%) *</label>
              <input id="meta-porcentaje" className="vst-input" inputMode="decimal" placeholder="10" value={datos.porcentaje} onChange={(e) => setDatos((d) => ({ ...d, porcentaje: e.target.value }))} required />
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="meta-observacion">Observación</label>
              <input id="meta-observacion" className="vst-input" maxLength={500} placeholder="Ej.: recirculación de agua en el lavado" value={datos.observacion} onChange={(e) => setDatos((d) => ({ ...d, observacion: e.target.value }))} />
            </div>
          </div>
          <div className="gst-modal-pie">
            <Button variante="contorno" onClick={() => setAbierto(false)} disabled={enviando}>Cancelar</Button>
            <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
