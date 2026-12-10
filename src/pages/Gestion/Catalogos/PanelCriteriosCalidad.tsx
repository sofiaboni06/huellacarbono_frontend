import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Pencil, Plus, Power } from 'lucide-react'
import Button from '../../../components/common/Button'
import Modal from '../../../components/common/Modal'
import { useAviso } from '../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../context/PerfilContext'
import {
  guardarCriterioCalidad,
  listarCriteriosCalidad,
  opcionesCriteriosCalidad,
} from '../../../services/catalogosService'
import type {
  CriterioCalidadCatalogo,
  CriterioCalidadFormulario,
  OpcionReferencia,
} from '../../../services/catalogosService'

const VACIO: CriterioCalidadFormulario = {
  contaminanteId: '',
  unidadId: '',
  cuerpoReceptor: '',
  concentracionMaxima: '',
  concentracionNatural: '0',
  fuente: '',
  fechaCriterio: '',
  fechaInicioVigencia: '',
  fechaFinVigencia: '',
  estado: 'activo',
}

function validar(datos: CriterioCalidadFormulario): string | null {
  const maxima = Number(datos.concentracionMaxima.replace(',', '.'))
  const natural = Number((datos.concentracionNatural || '0').replace(',', '.'))
  if (!Number.isFinite(maxima) || maxima <= 0) return 'La concentración máxima debe ser un número mayor que cero.'
  if (!Number.isFinite(natural) || natural < 0) return 'La concentración natural debe ser un número mayor o igual a cero.'
  if (maxima <= natural) return 'La concentración máxima debe ser mayor que la natural; si no, el agua gris no se puede calcular.'
  if (datos.fechaFinVigencia && datos.fechaFinVigencia < datos.fechaInicioVigencia) {
    return 'El fin de vigencia no puede ser anterior al inicio.'
  }
  return null
}

export default function PanelCriteriosCalidad() {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrear = puede('parametro_hidrico.crear')
  const puedeEditar = puede('parametro_hidrico.editar')
  const [criterios, setCriterios] = useState<CriterioCalidadCatalogo[]>([])
  const [contaminantes, setContaminantes] = useState<{ id: string; nombre: string }[]>([])
  const [unidades, setUnidades] = useState<OpcionReferencia[]>([])
  const [filtroContaminante, setFiltroContaminante] = useState('')
  const [cargando, setCargando] = useState(true)
  const [abierto, setAbierto] = useState(false)
  const [edicion, setEdicion] = useState<CriterioCalidadCatalogo | null>(null)
  const [datos, setDatos] = useState<CriterioCalidadFormulario>(VACIO)
  const [enviando, setEnviando] = useState(false)

  async function recargar() {
    try {
      const [lista, opciones] = await Promise.all([listarCriteriosCalidad(), opcionesCriteriosCalidad()])
      setCriterios(lista)
      setContaminantes(opciones.contaminantes)
      setUnidades(opciones.unidades)
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar los criterios.', 'error')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void recargar()
  }, [])

  const visibles = useMemo(
    () => criterios.filter((item) => !filtroContaminante || item.contaminanteId === filtroContaminante),
    [criterios, filtroContaminante],
  )

  function abrir(criterio: CriterioCalidadCatalogo | null) {
    setEdicion(criterio)
    setDatos(
      criterio
        ? {
            contaminanteId: criterio.contaminanteId,
            unidadId: criterio.unidadId,
            cuerpoReceptor: criterio.cuerpoReceptor,
            concentracionMaxima: criterio.concentracionMaxima,
            concentracionNatural: criterio.concentracionNatural,
            fuente: criterio.fuente,
            fechaCriterio: criterio.fechaCriterio,
            fechaInicioVigencia: criterio.fechaInicioVigencia,
            fechaFinVigencia: criterio.fechaFinVigencia,
            estado: criterio.estado,
          }
        : { ...VACIO, unidadId: unidades.find((u) => u.simbolo === 'mg/L')?.id ?? '' },
    )
    setAbierto(true)
  }

  function campo<K extends keyof CriterioCalidadFormulario>(clave: K, valor: CriterioCalidadFormulario[K]) {
    setDatos((previo) => ({ ...previo, [clave]: valor }))
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    const fallo = validar(datos)
    if (fallo) {
      avisar(fallo, 'error')
      return
    }
    setEnviando(true)
    try {
      await guardarCriterioCalidad(datos, edicion?.id)
      avisar(edicion ? 'Criterio actualizado.' : 'Criterio creado.')
      setAbierto(false)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar el criterio.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  function alternarEstado(item: CriterioCalidadCatalogo) {
    void guardarCriterioCalidad({ ...item, estado: item.estado === 'activo' ? 'inactivo' : 'activo' }, item.id)
      .then(async () => {
        avisar('Criterio actualizado.')
        await recargar()
      })
      .catch((error: unknown) => avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado.', 'error'))
  }

  return (
    <>
      <p className="cat-ayuda">
        Límite de calidad del cuerpo receptor (Cmax) y concentración natural (Cnat) por contaminante. Se cargan una vez;
        en el agua gris el usuario elige el criterio y el cálculo guarda cuál y de qué fuente salió. No uses límites de vertimiento.
      </p>
      <div className="cat-cabecera">
        <label className="gst-filtro">
          <span>Contaminante</span>
          <select className="vst-select" value={filtroContaminante} onChange={(evento) => setFiltroContaminante(evento.target.value)}>
            <option value="">Todos</option>
            {contaminantes.map((item) => (
              <option key={item.id} value={item.id}>{item.nombre}</option>
            ))}
          </select>
        </label>
        {puedeCrear ? (
          <Button onClick={() => abrir(null)}>
            <Plus size={16} />
            Nuevo criterio
          </Button>
        ) : null}
      </div>
      <section className="vst-tarjeta gst-tabla-tarjeta">
        {cargando ? (
          <div className="gst-cargando" role="status">Cargando…</div>
        ) : visibles.length === 0 ? (
          <div className="gst-vacio"><p>No hay criterios de calidad. Sin ellos, cada usuario escribe Cmax a mano.</p></div>
        ) : (
          <div className="gst-tabla-envoltura">
            <table className="gst-tabla">
              <thead>
                <tr>
                  <th scope="col">Receptor y contaminante</th>
                  <th scope="col">Cmax / Cnat</th>
                  <th scope="col">Fuente</th>
                  <th scope="col">Vigencia</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((item) => (
                  <tr key={item.id} className={item.estado === 'inactivo' ? 'gst-fila--inactiva' : ''}>
                    <td>
                      <b>{item.cuerpoReceptor}</b>
                      <div className="gst-correo">{item.contaminanteNombre}</div>
                    </td>
                    <td>{item.concentracionMaxima} / {item.concentracionNatural} {item.unidadSimbolo}</td>
                    <td>
                      {item.fuente}
                      <div className="gst-correo">{item.fechaCriterio}</div>
                    </td>
                    <td>{item.fechaInicioVigencia}{item.fechaFinVigencia ? ` – ${item.fechaFinVigencia}` : ''}</td>
                    <td>
                      <span className={`gst-estado gst-estado--${item.estado}`}>
                        {item.estado === 'activo' ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      {puedeEditar ? (
                        <span className="gst-acciones">
                          <button type="button" className="gst-accion" aria-label={`Editar criterio ${item.cuerpoReceptor}`} onClick={() => abrir(item)}>
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className={`gst-accion ${item.estado === 'activo' ? 'gst-accion--apagar' : 'gst-accion--encender'}`}
                            aria-label={item.estado === 'activo' ? 'Desactivar criterio' : 'Activar criterio'}
                            onClick={() => alternarEstado(item)}
                          >
                            <Power size={15} />
                          </button>
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal abierto={abierto} titulo={edicion ? 'Editar criterio de calidad' : 'Nuevo criterio de calidad'} onCerrar={() => setAbierto(false)} ancho="680px">
        <form className="gst-modal" onSubmit={guardar}>
          <div className="gst-rejilla">
            <div className="vst-campo">
              <label htmlFor="crit-contaminante">Contaminante *</label>
              <select id="crit-contaminante" className="vst-select" value={datos.contaminanteId} onChange={(evento) => campo('contaminanteId', evento.target.value)} required>
                <option value="">Selecciona</option>
                {contaminantes.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre}</option>
                ))}
              </select>
            </div>
            <div className="vst-campo">
              <label htmlFor="crit-unidad">Unidad *</label>
              <select id="crit-unidad" className="vst-select" value={datos.unidadId} onChange={(evento) => campo('unidadId', evento.target.value)} required>
                <option value="">Selecciona</option>
                {unidades.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre} ({item.simbolo})</option>
                ))}
              </select>
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="crit-receptor">Cuerpo receptor *</label>
              <input id="crit-receptor" className="vst-input" value={datos.cuerpoReceptor} placeholder="Río Bogotá, tramo medio" onChange={(evento) => campo('cuerpoReceptor', evento.target.value)} required minLength={2} maxLength={150} />
            </div>
            <div className="vst-campo">
              <label htmlFor="crit-max">Concentración máxima (Cmax) *</label>
              <input id="crit-max" className="vst-input" inputMode="decimal" value={datos.concentracionMaxima} onChange={(evento) => campo('concentracionMaxima', evento.target.value)} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="crit-nat">Concentración natural (Cnat)</label>
              <input id="crit-nat" className="vst-input" inputMode="decimal" value={datos.concentracionNatural} onChange={(evento) => campo('concentracionNatural', evento.target.value)} />
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="crit-fuente">Fuente *</label>
              <input id="crit-fuente" className="vst-input" value={datos.fuente} placeholder="Objetivo de calidad de la autoridad ambiental" onChange={(evento) => campo('fuente', evento.target.value)} required minLength={2} maxLength={255} />
            </div>
            <div className="vst-campo">
              <label htmlFor="crit-fecha">Fecha del criterio *</label>
              <input id="crit-fecha" className="vst-input" type="date" value={datos.fechaCriterio} onChange={(evento) => campo('fechaCriterio', evento.target.value)} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="crit-inicio">Inicio de vigencia *</label>
              <input id="crit-inicio" className="vst-input" type="date" value={datos.fechaInicioVigencia} onChange={(evento) => campo('fechaInicioVigencia', evento.target.value)} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="crit-fin">Fin de vigencia</label>
              <input id="crit-fin" className="vst-input" type="date" value={datos.fechaFinVigencia} onChange={(evento) => campo('fechaFinVigencia', evento.target.value)} />
            </div>
            {edicion ? (
              <div className="vst-campo">
                <label htmlFor="crit-estado">Estado</label>
                <select id="crit-estado" className="vst-select" value={datos.estado} onChange={(evento) => campo('estado', evento.target.value as CriterioCalidadFormulario['estado'])}>
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            ) : null}
          </div>
          <div className="gst-modal-pie">
            <Button variante="contorno" onClick={() => setAbierto(false)} disabled={enviando}>Cancelar</Button>
            <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
