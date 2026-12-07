import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Pencil, Plus, Power, Search, X } from 'lucide-react'
import Button from '../../../components/common/Button'
import Modal from '../../../components/common/Modal'
import { useAviso } from '../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../context/PerfilContext'
import {
  guardarActividadEmision,
  guardarFuenteEmision,
  guardarSubcategoriaEmision,
  listarActividadesEmision,
  listarCatalogo,
  listarFactoresDeFuente,
  listarFuentesEmision,
  listarSubcategoriasEmision,
} from '../../../services/catalogosService'
import type {
  ActividadEmisionCatalogo,
  CatalogoSimple,
  EstadoCatalogo,
  FactorEmision,
  FuenteEmisionCatalogo,
  SubcategoriaEmisionCatalogo,
} from '../../../services/catalogosService'

const POR_PAGINA = 10

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function paginaDe<T>(filas: T[], pagina: number) {
  const totalPaginas = Math.max(1, Math.ceil(filas.length / POR_PAGINA))
  const segura = Math.min(pagina, totalPaginas)
  const desde = filas.length === 0 ? 0 : (segura - 1) * POR_PAGINA + 1
  const hasta = Math.min(segura * POR_PAGINA, filas.length)
  return { totalPaginas, segura, desde, hasta, visibles: filas.slice(Math.max(0, desde - 1), hasta) }
}

function subir() {
  document.getElementById('cadena-emision')?.scrollIntoView({ block: 'start' })
}

function Paginacion({
  titulo,
  desde,
  hasta,
  total,
  pagina,
  paginas,
  onCambiar,
}: {
  titulo: string
  desde: number
  hasta: number
  total: number
  pagina: number
  paginas: number
  onCambiar: (pagina: number) => void
}) {
  if (total <= POR_PAGINA) return null
  return (
    <div className="gst-paginacion">
      <p className="gst-paginacion-info">
        Mostrando <b>{desde}–{hasta}</b> de <b>{total}</b>
      </p>
      <nav className="gst-paginacion-botones" aria-label={`Paginación de ${titulo}`}>
        <button type="button" className="gst-pagina" onClick={() => onCambiar(Math.max(1, pagina - 1))} disabled={pagina <= 1} aria-label="Página anterior">‹</button>
        <button type="button" className="gst-pagina" onClick={() => onCambiar(Math.min(paginas, pagina + 1))} disabled={pagina >= paginas} aria-label="Página siguiente">›</button>
      </nav>
    </div>
  )
}

type Paso = 'actividades' | 'fuentes' | 'factores'
type ModalAbierto = 'actividad' | 'subcategoria' | 'fuente' | null

const ACTIVIDAD_VACIA = { codigo: '', nombre: '', estado: 'activo' as EstadoCatalogo }
const SUB_VACIA = { codigo: '', nombre: '', estado: 'activo' as EstadoCatalogo }
const FUENTE_VACIA = { codigo: '', nombre: '', descripcion: '', subcategoriaId: '', estado: 'activo' as EstadoCatalogo }

export default function PanelCadena() {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrear = puede('alcance_emision.crear')
  const puedeEditar = puede('alcance_emision.editar')
  const puedeFactor = puede('factor_emision.ver')

  const [alcances, setAlcances] = useState<CatalogoSimple[]>([])
  const [actividades, setActividades] = useState<ActividadEmisionCatalogo[]>([])
  const [subcategorias, setSubcategorias] = useState<SubcategoriaEmisionCatalogo[]>([])
  const [fuentes, setFuentes] = useState<FuenteEmisionCatalogo[]>([])
  const [factores, setFactores] = useState<FactorEmision[]>([])
  const [cargando, setCargando] = useState(true)
  const [cargandoFactores, setCargandoFactores] = useState(false)
  const [paso, setPaso] = useState<Paso>('actividades')
  const [alcanceId, setAlcanceId] = useState('')
  const [actividadId, setActividadId] = useState('')
  const [subcategoriaId, setSubcategoriaId] = useState('')
  const [fuenteId, setFuenteId] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [paginaActividades, setPaginaActividades] = useState(1)
  const [paginaFuentes, setPaginaFuentes] = useState(1)
  const [paginaFactores, setPaginaFactores] = useState(1)
  const [modal, setModal] = useState<ModalAbierto>(null)
  const [actividadForm, setActividadForm] = useState(ACTIVIDAD_VACIA)
  const [subForm, setSubForm] = useState(SUB_VACIA)
  const [fuenteForm, setFuenteForm] = useState(FUENTE_VACIA)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function recargar() {
    try {
      const [listaAlcances, listaActividades, listaSub, listaFuentes] = await Promise.all([
        listarCatalogo('alcances-emision'),
        listarActividadesEmision(),
        listarSubcategoriasEmision(),
        listarFuentesEmision(),
      ])
      setAlcances([...listaAlcances].sort((a, b) => a.codigo.localeCompare(b.codigo)))
      setActividades(listaActividades)
      setSubcategorias(listaSub)
      setFuentes(listaFuentes)
      setAlcanceId((actual) => actual || listaAlcances.find((item) => item.estado === 'activo')?.id || listaAlcances[0]?.id || '')
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar la cadena de emisión.', 'error')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    void recargar()
  }, [])

  const actividadesDelAlcance = useMemo(
    () => actividades.filter((item) => item.alcanceId === alcanceId),
    [actividades, alcanceId],
  )
  const actividad = actividades.find((item) => item.id === actividadId) ?? null
  const fuente = fuentes.find((item) => item.id === fuenteId) ?? null
  const alcance = alcances.find((item) => item.id === alcanceId) ?? null
  const subsDeActividad = useMemo(
    () => subcategorias.filter((item) => item.actividadEmisionId === actividadId),
    [subcategorias, actividadId],
  )
  const texto = normalizar(busqueda.trim())
  const fuentesDeActividad = useMemo(() => {
    return fuentes.filter((item) => {
      if (item.actividadId !== actividadId) return false
      if (subcategoriaId === 'general' && item.subcategoriaId) return false
      if (subcategoriaId && subcategoriaId !== 'general' && item.subcategoriaId !== subcategoriaId) return false
      if (!texto) return true
      return [item.codigo, item.nombre, item.subcategoriaNombre].some((valor) => normalizar(valor || '').includes(texto))
    })
  }, [fuentes, actividadId, subcategoriaId, texto])

  const pagActividades = paginaDe(actividadesDelAlcance, paginaActividades)
  const pagFuentes = paginaDe(fuentesDeActividad, paginaFuentes)
  const pagFactores = paginaDe(factores, paginaFactores)

  function elegirAlcance(id: string) {
    setAlcanceId(id)
    setActividadId('')
    setFuenteId('')
    setSubcategoriaId('')
    setBusqueda('')
    setPaginaActividades(1)
    setPaso('actividades')
    subir()
  }

  function verFuentes(fila: ActividadEmisionCatalogo) {
    setActividadId(fila.id)
    setFuenteId('')
    setSubcategoriaId('')
    setBusqueda('')
    setPaginaFuentes(1)
    setPaso('fuentes')
    subir()
  }

  async function verFactores(fila: FuenteEmisionCatalogo) {
    setFuenteId(fila.id)
    setPaginaFactores(1)
    setPaso('factores')
    setCargandoFactores(true)
    subir()
    try {
      setFactores(await listarFactoresDeFuente(fila.id))
    } catch (error) {
      setFactores([])
      avisar(error instanceof Error ? error.message : 'No fue posible cargar los factores.', 'error')
    } finally {
      setCargandoFactores(false)
    }
  }

  function volverActividades() {
    setPaso('actividades')
    setFuenteId('')
    subir()
  }

  function volverFuentes() {
    setPaso('fuentes')
    subir()
  }

  function abrirActividad(fila: ActividadEmisionCatalogo | null) {
    setEditandoId(fila?.id ?? null)
    setActividadForm(fila ? { codigo: fila.codigo, nombre: fila.nombre, estado: fila.estado } : ACTIVIDAD_VACIA)
    setModal('actividad')
  }

  function abrirSubcategoria(fila: SubcategoriaEmisionCatalogo | null) {
    setEditandoId(fila?.id ?? null)
    setSubForm(fila ? { codigo: fila.codigo, nombre: fila.nombre, estado: fila.estado } : SUB_VACIA)
    setModal('subcategoria')
  }

  function abrirFuente(fila: FuenteEmisionCatalogo | null) {
    setEditandoId(fila?.id ?? null)
    setFuenteForm(
      fila
        ? {
            codigo: fila.codigo,
            nombre: fila.nombre,
            descripcion: fila.descripcion,
            subcategoriaId: fila.subcategoriaId,
            estado: fila.estado,
          }
        : { ...FUENTE_VACIA, subcategoriaId: subcategoriaId && subcategoriaId !== 'general' ? subcategoriaId : '' },
    )
    setModal('fuente')
  }

  async function guardarActividad(evento: FormEvent) {
    evento.preventDefault()
    if (!alcanceId) return
    setEnviando(true)
    try {
      await guardarActividadEmision({ ...actividadForm, alcanceId }, editandoId ?? undefined)
      avisar(editandoId ? 'Actividad actualizada.' : 'Actividad creada.')
      setModal(null)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar la actividad.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  async function guardarSub(evento: FormEvent) {
    evento.preventDefault()
    if (!actividadId) return
    setEnviando(true)
    try {
      await guardarSubcategoriaEmision({ ...subForm, actividadEmisionId: actividadId }, editandoId ?? undefined)
      avisar(editandoId ? 'Subcategoría actualizada.' : 'Subcategoría creada.')
      setModal(null)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar la subcategoría.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  async function guardarFuente(evento: FormEvent) {
    evento.preventDefault()
    if (!actividadId) return
    setEnviando(true)
    try {
      await guardarFuenteEmision({ ...fuenteForm, actividadId }, editandoId ?? undefined)
      avisar(editandoId ? 'Fuente actualizada.' : 'Fuente creada.')
      setModal(null)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar la fuente.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  async function alternarActividad(fila: ActividadEmisionCatalogo) {
    try {
      await guardarActividadEmision(
        { alcanceId: fila.alcanceId, codigo: fila.codigo, nombre: fila.nombre, estado: fila.estado === 'activo' ? 'inactivo' : 'activo' },
        fila.id,
      )
      avisar(fila.estado === 'activo' ? 'Actividad desactivada.' : 'Actividad activada.')
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado.', 'error')
    }
  }

  async function alternarFuente(fila: FuenteEmisionCatalogo) {
    try {
      await guardarFuenteEmision(
        {
          actividadId: fila.actividadId,
          subcategoriaId: fila.subcategoriaId,
          codigo: fila.codigo,
          nombre: fila.nombre,
          descripcion: fila.descripcion,
          estado: fila.estado === 'activo' ? 'inactivo' : 'activo',
        },
        fila.id,
      )
      avisar(fila.estado === 'activo' ? 'Fuente desactivada.' : 'Fuente activada.')
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado.', 'error')
    }
  }

  if (cargando) return <div className="gst-cargando" role="status">Cargando…</div>

  const subcategoriaElegida = subsDeActividad.find((item) => item.id === subcategoriaId) ?? null

  return (
    <div id="cadena-emision">
      <p className="cat-ayuda">
        Elige el alcance, entra a la actividad y después a la fuente. Cada paso reemplaza la lista.
      </p>

      <nav className="gst-tabs" aria-label="Alcances 1, 2 y 3">
        {alcances.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`gst-tab ${alcanceId === item.id ? 'activo' : ''}`}
            aria-current={alcanceId === item.id ? 'page' : undefined}
            onClick={() => elegirAlcance(item.id)}
          >
            {item.nombre}
          </button>
        ))}
      </nav>

      {paso !== 'actividades' ? (
        <nav className="cat-camino" aria-label="Recorrido">
          <button type="button" onClick={volverActividades}>{alcance?.nombre ?? 'Alcance'}</button>
          <ChevronRight className="cat-camino-sep" size={14} aria-hidden="true" />
          {paso === 'fuentes' ? (
            <span className="cat-camino-actual">{actividad?.codigo} {actividad?.nombre}</span>
          ) : (
            <button type="button" onClick={volverFuentes}>{actividad?.codigo}</button>
          )}
          {paso === 'factores' && fuente ? (
            <>
              <ChevronRight className="cat-camino-sep" size={14} aria-hidden="true" />
              <span className="cat-camino-actual">{fuente.codigo}</span>
            </>
          ) : null}
        </nav>
      ) : null}

      {paso === 'actividades' ? (
        <section>
          <div className="cat-cabecera">
            <h2>Actividades de {alcance?.nombre ?? 'este alcance'}</h2>
            {puedeCrear && alcanceId ? (
              <Button onClick={() => abrirActividad(null)}>
                <Plus size={16} />
                Nueva actividad
              </Button>
            ) : null}
          </div>
          <section className="vst-tarjeta gst-tabla-tarjeta">
            {pagActividades.visibles.length === 0 ? (
              <div className="gst-vacio"><p>Este alcance todavía no tiene actividades.</p></div>
            ) : (
              <>
                <div className="gst-tabla-envoltura">
                  <table className="gst-tabla">
                    <caption className="gst-sr-only">Actividades del alcance</caption>
                    <thead>
                      <tr>
                        <th scope="col">Código</th>
                        <th scope="col">Actividad</th>
                        <th scope="col">Fuentes</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagActividades.visibles.map((fila) => {
                        const cantidad = fuentes.filter((item) => item.actividadId === fila.id && item.estado === 'activo').length
                        return (
                          <tr key={fila.id} className={fila.estado === 'inactivo' ? 'gst-fila--inactiva' : ''}>
                            <td><b>{fila.codigo}</b></td>
                            <td>
                              <button type="button" className="cat-entrar" onClick={() => verFuentes(fila)}>
                                {fila.nombre}
                                <ChevronRight size={16} aria-hidden="true" />
                              </button>
                            </td>
                            <td>{cantidad}</td>
                            <td>
                              <span className={`gst-estado gst-estado--${fila.estado}`}>
                                {fila.estado === 'activo' ? 'Activo' : 'Inactivo'}
                              </span>
                            </td>
                            <td>
                              {puedeEditar ? (
                                <span className="gst-acciones">
                                  <button type="button" className="gst-accion" aria-label={`Editar ${fila.nombre}`} onClick={() => abrirActividad(fila)}>
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    type="button"
                                    className={`gst-accion ${fila.estado === 'activo' ? 'gst-accion--apagar' : 'gst-accion--encender'}`}
                                    aria-label={fila.estado === 'activo' ? `Desactivar ${fila.nombre}` : `Activar ${fila.nombre}`}
                                    onClick={() => void alternarActividad(fila)}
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
                <Paginacion
                  titulo="actividades"
                  desde={pagActividades.desde}
                  hasta={pagActividades.hasta}
                  total={actividadesDelAlcance.length}
                  pagina={pagActividades.segura}
                  paginas={pagActividades.totalPaginas}
                  onCambiar={setPaginaActividades}
                />
              </>
            )}
          </section>
        </section>
      ) : null}

      {paso === 'fuentes' && actividad ? (
        <section>
          <div className="cat-cabecera">
            <h2>Fuentes de {actividad.codigo}</h2>
            <div className="cat-cabecera">
              {puedeCrear ? (
                <Button variante="contorno" onClick={() => abrirSubcategoria(null)}>
                  <Plus size={16} />
                  Subcategoría
                </Button>
              ) : null}
              {puedeEditar && subcategoriaElegida ? (
                <Button variante="contorno" onClick={() => abrirSubcategoria(subcategoriaElegida)}>
                  Editar subcategoría
                </Button>
              ) : null}
              {puedeCrear ? (
                <Button onClick={() => abrirFuente(null)}>
                  <Plus size={16} />
                  Nueva fuente
                </Button>
              ) : null}
            </div>
          </div>
          <section className="vst-tarjeta gst-barra" aria-label="Filtros de fuentes">
            <div className="gst-buscador">
              <Search size={17} aria-hidden="true" />
              <input
                className="vst-input"
                type="search"
                value={busqueda}
                placeholder="Buscar fuente por código o nombre…"
                aria-label="Buscar fuente"
                onChange={(evento) => { setBusqueda(evento.target.value); setPaginaFuentes(1) }}
              />
              {busqueda ? (
                <button type="button" className="gst-buscador-limpiar" onClick={() => setBusqueda('')} aria-label="Limpiar búsqueda">
                  <X size={14} />
                </button>
              ) : null}
            </div>
            <label className="gst-filtro">
              <span>Subcategoría</span>
              <select
                className="vst-select"
                value={subcategoriaId}
                onChange={(evento) => { setSubcategoriaId(evento.target.value); setPaginaFuentes(1) }}
              >
                <option value="">Todas</option>
                <option value="general">Sin subcategoría</option>
                {subsDeActividad.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre}</option>
                ))}
              </select>
            </label>
            <span className="gst-contador">{fuentesDeActividad.length}</span>
          </section>
          <section className="vst-tarjeta gst-tabla-tarjeta">
            {pagFuentes.visibles.length === 0 ? (
              <div className="gst-vacio"><p>Esta actividad no tiene fuentes con ese filtro.</p></div>
            ) : (
              <>
                <div className="gst-tabla-envoltura">
                  <table className="gst-tabla">
                    <caption className="gst-sr-only">Fuentes de la actividad</caption>
                    <thead>
                      <tr>
                        <th scope="col">Código</th>
                        <th scope="col">Fuente</th>
                        <th scope="col">Subcategoría</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagFuentes.visibles.map((fila) => (
                        <tr key={fila.id} className={fila.estado === 'inactivo' ? 'gst-fila--inactiva' : ''}>
                          <td><b>{fila.codigo}</b></td>
                          <td>
                            <button type="button" className="cat-entrar" onClick={() => void verFactores(fila)}>
                              {fila.nombre}
                              <ChevronRight size={16} aria-hidden="true" />
                            </button>
                          </td>
                          <td>{fila.subcategoriaNombre || '—'}</td>
                          <td>
                            <span className={`gst-estado gst-estado--${fila.estado}`}>
                              {fila.estado === 'activo' ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                          <td>
                            {puedeEditar ? (
                              <span className="gst-acciones">
                                <button type="button" className="gst-accion" aria-label={`Editar ${fila.nombre}`} onClick={() => abrirFuente(fila)}>
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className={`gst-accion ${fila.estado === 'activo' ? 'gst-accion--apagar' : 'gst-accion--encender'}`}
                                  aria-label={fila.estado === 'activo' ? `Desactivar ${fila.nombre}` : `Activar ${fila.nombre}`}
                                  onClick={() => void alternarFuente(fila)}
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
                <Paginacion
                  titulo="fuentes"
                  desde={pagFuentes.desde}
                  hasta={pagFuentes.hasta}
                  total={fuentesDeActividad.length}
                  pagina={pagFuentes.segura}
                  paginas={pagFuentes.totalPaginas}
                  onCambiar={setPaginaFuentes}
                />
              </>
            )}
          </section>
        </section>
      ) : null}

      {paso === 'factores' && fuente ? (
        <section>
          <div className="cat-cabecera">
            <h2>Factores de {fuente.codigo}</h2>
            {puedeFactor ? (
              <Link className="cat-ir" to={`/gestion/catalogos?seccion=factores&fuente=${fuente.id}`}>
                Administrar factores
              </Link>
            ) : null}
          </div>
          <section className="vst-tarjeta gst-tabla-tarjeta">
            {cargandoFactores ? (
              <div className="gst-cargando" role="status">Cargando…</div>
            ) : pagFactores.visibles.length === 0 ? (
              <div className="gst-vacio">
                <p>Esta fuente no tiene factor de emisión. La calculadora no puede usarla hasta que cargues uno.</p>
              </div>
            ) : (
              <>
                <div className="gst-tabla-envoltura">
                  <table className="gst-tabla">
                    <caption className="gst-sr-only">Factores de la fuente</caption>
                    <thead>
                      <tr>
                        <th scope="col">Factor</th>
                        <th scope="col">Valor</th>
                        <th scope="col">Vigencia</th>
                        <th scope="col">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagFactores.visibles.map((factor) => (
                        <tr key={factor.id} className={factor.estado === 'inactivo' ? 'gst-fila--inactiva' : ''}>
                          <td>
                            <b>{factor.nombre}</b>
                            <div className="gst-correo">{factor.codigo} · {factor.metodologiaNombre} {factor.numeroVersion}</div>
                          </td>
                          <td>{factor.valor} {factor.unidadSalidaSimbolo}/{factor.unidadEntradaSimbolo}</td>
                          <td>{factor.fechaInicioVigencia}{factor.fechaFinVigencia ? ` – ${factor.fechaFinVigencia}` : ''}</td>
                          <td>
                            <span className={`gst-estado gst-estado--${factor.estado}`}>
                              {factor.estado === 'activo' ? 'Activo' : 'Inactivo'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Paginacion
                  titulo="factores"
                  desde={pagFactores.desde}
                  hasta={pagFactores.hasta}
                  total={factores.length}
                  pagina={pagFactores.segura}
                  paginas={pagFactores.totalPaginas}
                  onCambiar={setPaginaFactores}
                />
              </>
            )}
          </section>
        </section>
      ) : null}

      <Modal abierto={modal === 'actividad'} titulo={editandoId ? 'Editar actividad' : 'Nueva actividad'} onCerrar={() => setModal(null)} ancho="560px">
        <form className="gst-modal" onSubmit={guardarActividad}>
          <div className="gst-rejilla">
            <div className="vst-campo">
              <label htmlFor="act-codigo">Código *</label>
              <input id="act-codigo" className="vst-input" value={actividadForm.codigo} onChange={(evento) => setActividadForm((previo) => ({ ...previo, codigo: evento.target.value.toUpperCase() }))} required />
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="act-nombre">Nombre *</label>
              <input id="act-nombre" className="vst-input" value={actividadForm.nombre} onChange={(evento) => setActividadForm((previo) => ({ ...previo, nombre: evento.target.value }))} required />
            </div>
            {editandoId ? (
              <div className="vst-campo">
                <label htmlFor="act-estado">Estado</label>
                <select id="act-estado" className="vst-select" value={actividadForm.estado} onChange={(evento) => setActividadForm((previo) => ({ ...previo, estado: evento.target.value as EstadoCatalogo }))}>
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            ) : null}
          </div>
          <div className="gst-modal-pie">
            <Button variante="contorno" onClick={() => setModal(null)} disabled={enviando}>Cancelar</Button>
            <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </form>
      </Modal>

      <Modal abierto={modal === 'subcategoria'} titulo={editandoId ? 'Editar subcategoría' : 'Nueva subcategoría'} onCerrar={() => setModal(null)} ancho="560px">
        <form className="gst-modal" onSubmit={guardarSub}>
          <div className="gst-rejilla">
            <div className="vst-campo">
              <label htmlFor="sub-codigo">Código *</label>
              <input id="sub-codigo" className="vst-input" value={subForm.codigo} onChange={(evento) => setSubForm((previo) => ({ ...previo, codigo: evento.target.value.toUpperCase() }))} required />
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="sub-nombre">Nombre *</label>
              <input id="sub-nombre" className="vst-input" value={subForm.nombre} onChange={(evento) => setSubForm((previo) => ({ ...previo, nombre: evento.target.value }))} required />
            </div>
            {editandoId ? (
              <div className="vst-campo">
                <label htmlFor="sub-estado">Estado</label>
                <select id="sub-estado" className="vst-select" value={subForm.estado} onChange={(evento) => setSubForm((previo) => ({ ...previo, estado: evento.target.value as EstadoCatalogo }))}>
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            ) : null}
          </div>
          <div className="gst-modal-pie">
            <Button variante="contorno" onClick={() => setModal(null)} disabled={enviando}>Cancelar</Button>
            <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </form>
      </Modal>

      <Modal abierto={modal === 'fuente'} titulo={editandoId ? 'Editar fuente' : 'Nueva fuente'} onCerrar={() => setModal(null)} ancho="640px">
        <form className="gst-modal" onSubmit={guardarFuente}>
          <div className="gst-rejilla">
            <div className="vst-campo">
              <label htmlFor="fue-codigo">Código *</label>
              <input id="fue-codigo" className="vst-input" value={fuenteForm.codigo} onChange={(evento) => setFuenteForm((previo) => ({ ...previo, codigo: evento.target.value.toUpperCase() }))} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="fue-sub">Subcategoría</label>
              <select id="fue-sub" className="vst-select" value={fuenteForm.subcategoriaId} onChange={(evento) => setFuenteForm((previo) => ({ ...previo, subcategoriaId: evento.target.value }))}>
                <option value="">Sin subcategoría</option>
                {subsDeActividad.filter((item) => item.estado === 'activo' || item.id === fuenteForm.subcategoriaId).map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre}</option>
                ))}
              </select>
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="fue-nombre">Nombre *</label>
              <input id="fue-nombre" className="vst-input" value={fuenteForm.nombre} onChange={(evento) => setFuenteForm((previo) => ({ ...previo, nombre: evento.target.value }))} required />
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="fue-desc">Descripción</label>
              <textarea id="fue-desc" className="vst-input" rows={3} value={fuenteForm.descripcion} onChange={(evento) => setFuenteForm((previo) => ({ ...previo, descripcion: evento.target.value }))} />
            </div>
            {editandoId ? (
              <div className="vst-campo">
                <label htmlFor="fue-estado">Estado</label>
                <select id="fue-estado" className="vst-select" value={fuenteForm.estado} onChange={(evento) => setFuenteForm((previo) => ({ ...previo, estado: evento.target.value as EstadoCatalogo }))}>
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            ) : null}
          </div>
          <div className="gst-modal-pie">
            <Button variante="contorno" onClick={() => setModal(null)} disabled={enviando}>Cancelar</Button>
            <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
