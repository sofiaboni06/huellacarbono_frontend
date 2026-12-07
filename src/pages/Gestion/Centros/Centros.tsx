import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Landmark, Pencil, Plus, Power } from 'lucide-react'
import PlantillaVista, { useAviso } from '../../../components/layout/PlantillaVista'
import PageHeader from '../../../components/common/PageHeader'
import Button from '../../../components/common/Button'
import Modal from '../../../components/common/Modal'
import { usePerfil } from '../../../context/PerfilContext'
import {
  actualizarCentro,
  actualizarRegional,
  crearCentro,
  crearRegional,
  listarCentros,
  listarRegionales,
} from '../../../services/centrosService'
import type { CentroFormacion, Regional } from '../../../services/centrosService'
import './Centros.css'

const POR_PAGINA = 10

function cortar<T>(filas: T[], pagina: number) {
  const totalPaginas = Math.max(1, Math.ceil(filas.length / POR_PAGINA))
  const segura = Math.min(Math.max(1, pagina), totalPaginas)
  const desde = filas.length === 0 ? 0 : (segura - 1) * POR_PAGINA + 1
  const hasta = Math.min(segura * POR_PAGINA, filas.length)
  return {
    totalPaginas,
    segura,
    desde,
    hasta,
    visibles: filas.slice(Math.max(0, desde - 1), hasta),
  }
}

export default function Centros() {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrearRegional = puede('regional.crear')
  const puedeEditarRegional = puede('regional.editar')
  const puedeCrearCentro = puede('centro.crear')
  const puedeEditarCentro = puede('centro.editar')

  const [regionales, setRegionales] = useState<Regional[]>([])
  const [centros, setCentros] = useState<CentroFormacion[]>([])
  const [cargando, setCargando] = useState(true)
  const [regionalModal, setRegionalModal] = useState<Regional | null | undefined>(undefined)
  const [centroModal, setCentroModal] = useState<CentroFormacion | null | undefined>(undefined)
  const [regionalFiltro, setRegionalFiltro] = useState('')
  const [paginaRegional, setPaginaRegional] = useState(1)
  const [paginaCentro, setPaginaCentro] = useState(1)

  const recargar = useCallback(async () => {
    try {
      const [listaRegionales, listaCentros] = await Promise.all([
        listarRegionales(true),
        listarCentros(true),
      ])
      setRegionales(listaRegionales)
      setCentros(listaCentros)
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar los centros.', 'error')
    } finally {
      setCargando(false)
    }
  }, [avisar])

  useEffect(() => {
    void recargar()
  }, [recargar])

  async function guardarRegional(datos: { codigo: string; nombre: string }) {
    try {
      if (regionalModal) {
        await actualizarRegional(regionalModal.id, datos)
        avisar('Regional actualizada.')
      } else {
        await crearRegional(datos)
        avisar('Regional creada.')
      }
      await recargar()
      return true
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar la regional.', 'error')
      return false
    }
  }

  async function guardarCentro(datos: { regionalId: string; codigo: string; nombre: string }) {
    try {
      if (centroModal) {
        await actualizarCentro(centroModal.id, datos)
        avisar('Centro de formación actualizado.')
      } else {
        await crearCentro(datos)
        avisar('Centro de formación creado.')
      }
      await recargar()
      return true
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar el centro.', 'error')
      return false
    }
  }

  async function alternarRegional(regional: Regional) {
    try {
      await actualizarRegional(regional.id, { activo: !regional.activo })
      avisar(regional.activo ? 'Regional desactivada.' : 'Regional activada.')
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado de la regional.', 'error')
    }
  }

  async function alternarCentro(centro: CentroFormacion) {
    try {
      await actualizarCentro(centro.id, { activo: !centro.activo })
      avisar(centro.activo ? 'Centro desactivado.' : 'Centro activado.')
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado del centro.', 'error')
    }
  }

  const regionalesOrdenadas = useMemo(
    () => [...regionales].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    [regionales],
  )
  const centrosDeRegional = useMemo(() => {
    if (!regionalFiltro) return []
    return centros
      .filter((centro) => centro.regionalId === regionalFiltro)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  }, [centros, regionalFiltro])
  const regionalElegida = regionalesOrdenadas.find((regional) => regional.id === regionalFiltro) ?? null
  const paginaDeRegionales = cortar(regionalesOrdenadas, paginaRegional)
  const paginaDeCentros = cortar(centrosDeRegional, paginaCentro)

  function elegirRegional(id: string) {
    setRegionalFiltro(id)
    setPaginaCentro(1)
    if (window.matchMedia('(max-width: 960px)').matches) {
      document.getElementById('centros-de-regional')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <PlantillaVista titulo="Centros de formación" className="gst gst-centros">
      <PageHeader
        titulo="Centros de formación"
        subtitulo="Elige una regional y sus centros aparecen al lado. Cada lista muestra 10 registros por página."
      />

      <div className="gst-centros-paneles">
      <section className="vst-tarjeta gst-tabla-tarjeta" aria-labelledby="titulo-regionales">
        <div className="gst-centros-encabezado">
          <h2 id="titulo-regionales" className="gst-centros-titulo">
            Regionales
            <small>Elige una para ver sus centros</small>
          </h2>
          {puedeCrearRegional ? (
            <Button onClick={() => setRegionalModal(null)}>
              <Plus size={16} />
              Nueva regional
            </Button>
          ) : null}
        </div>
        {cargando ? (
          <div className="gst-cargando" role="status">
            <span className="gst-spinner" aria-hidden="true" />
            Cargando…
          </div>
        ) : regionalesOrdenadas.length === 0 ? (
          <div className="gst-vacio">
            <Landmark size={28} />
            <p>Todavía no hay regionales.</p>
          </div>
        ) : (
          <>
            <TablaSimple
              columnas={['Código', 'Regional', 'Estado', 'Acciones']}
              filas={paginaDeRegionales.visibles.map((regional) => ({
                id: regional.id,
                inactiva: !regional.activo,
                elegida: regional.id === regionalFiltro,
                onElegir: () => elegirRegional(regional.id),
                celdas: [
                  regional.codigo,
                  regional.nombre,
                  regional.activo ? 'Activa' : 'Inactiva',
                ],
                acciones: puedeEditarRegional ? (
                  <Acciones
                    nombre={regional.nombre}
                    activo={regional.activo}
                    onEditar={() => setRegionalModal(regional)}
                    onAlternar={() => void alternarRegional(regional)}
                  />
                ) : null,
              }))}
            />
            <Paginacion
              etiqueta="regionales"
              desde={paginaDeRegionales.desde}
              hasta={paginaDeRegionales.hasta}
              total={regionalesOrdenadas.length}
              pagina={paginaDeRegionales.segura}
              paginas={paginaDeRegionales.totalPaginas}
              onCambiar={setPaginaRegional}
            />
          </>
        )}
      </section>

      <section id="centros-de-regional" className="vst-tarjeta gst-tabla-tarjeta" aria-labelledby="titulo-centros">
        <div className="gst-centros-encabezado">
          <h2 id="titulo-centros" className="gst-centros-titulo">
            Centros
            <small>{regionalElegida ? regionalElegida.nombre : 'Ninguna regional elegida'}</small>
          </h2>
          {puedeCrearCentro ? (
            <Button onClick={() => setCentroModal(null)} disabled={regionales.every((item) => !item.activo)}>
              <Plus size={16} />
              Nuevo centro
            </Button>
          ) : null}
        </div>
        {cargando ? null : !regionalFiltro ? (
          <div className="gst-vacio">
            <p>Elige una regional para ver sus centros de formación.</p>
          </div>
        ) : centrosDeRegional.length === 0 ? (
          <div className="gst-vacio">
            <p>Esta regional no tiene centros de formación.</p>
          </div>
        ) : (
          <>
            <TablaSimple
              columnas={['Código', 'Centro', 'Estado', 'Acciones']}
              filas={paginaDeCentros.visibles.map((centro) => ({
                id: centro.id,
                inactiva: !centro.activo,
                celdas: [
                  centro.codigo,
                  centro.nombre,
                  centro.activo ? 'Activo' : 'Inactivo',
                ],
                acciones: puedeEditarCentro ? (
                  <Acciones
                    nombre={centro.nombre}
                    activo={centro.activo}
                    onEditar={() => setCentroModal(centro)}
                    onAlternar={() => void alternarCentro(centro)}
                  />
                ) : null,
              }))}
            />
            <Paginacion
              etiqueta="centros"
              desde={paginaDeCentros.desde}
              hasta={paginaDeCentros.hasta}
              total={centrosDeRegional.length}
              pagina={paginaDeCentros.segura}
              paginas={paginaDeCentros.totalPaginas}
              onCambiar={setPaginaCentro}
            />
          </>
        )}
      </section>
      </div>

      <ModalCatalogo
        abierto={regionalModal !== undefined}
        titulo={regionalModal ? 'Editar regional' : 'Nueva regional'}
        codigo={regionalModal?.codigo ?? ''}
        nombre={regionalModal?.nombre ?? ''}
        onCerrar={() => setRegionalModal(undefined)}
        onGuardar={guardarRegional}
      />
      <ModalCentro
        abierto={centroModal !== undefined}
        centro={centroModal ?? null}
        regionalInicial={regionalFiltro}
        regionales={regionales.filter((item) => item.activo || item.id === centroModal?.regionalId)}
        onCerrar={() => setCentroModal(undefined)}
        onGuardar={guardarCentro}
      />
    </PlantillaVista>
  )
}

function Acciones({
  nombre,
  activo,
  onEditar,
  onAlternar,
}: {
  nombre: string
  activo: boolean
  onEditar: () => void
  onAlternar: () => void
}) {
  return (
    <span className="gst-acciones" onClick={(evento) => evento.stopPropagation()}>
      <button type="button" className="gst-accion" title={`Editar ${nombre}`} aria-label={`Editar ${nombre}`} onClick={onEditar}>
        <Pencil size={15} />
      </button>
      <button
        type="button"
        className="gst-accion"
        title={activo ? `Desactivar ${nombre}` : `Activar ${nombre}`}
        aria-label={activo ? `Desactivar ${nombre}` : `Activar ${nombre}`}
        onClick={onAlternar}
      >
        <Power size={15} />
      </button>
    </span>
  )
}

function Paginacion({
  etiqueta,
  desde,
  hasta,
  total,
  pagina,
  paginas,
  onCambiar,
}: {
  etiqueta: string
  desde: number
  hasta: number
  total: number
  pagina: number
  paginas: number
  onCambiar: (pagina: number) => void
}) {
  if (total === 0) return null
  return (
    <div className="gst-paginacion">
      <p className="gst-paginacion-info">
        Mostrando <b>{desde}–{hasta}</b> de <b>{total}</b>
      </p>
      {paginas > 1 ? (
        <nav className="gst-paginacion-botones" aria-label={`Paginación de ${etiqueta}`}>
          <button type="button" className="gst-pagina" onClick={() => onCambiar(Math.max(1, pagina - 1))} disabled={pagina <= 1} aria-label="Página anterior">‹</button>
          {Array.from({ length: paginas }, (_, indice) => indice + 1).map((numero) => (
            <button
              key={numero}
              type="button"
              className={`gst-pagina ${numero === pagina ? 'gst-pagina--activo' : ''}`}
              onClick={() => onCambiar(numero)}
              aria-current={numero === pagina ? 'page' : undefined}
            >
              {numero}
            </button>
          ))}
          <button type="button" className="gst-pagina" onClick={() => onCambiar(Math.min(paginas, pagina + 1))} disabled={pagina >= paginas} aria-label="Página siguiente">›</button>
        </nav>
      ) : null}
    </div>
  )
}

function TablaSimple({
  columnas,
  filas,
}: {
  columnas: string[]
  filas: {
    id: string
    inactiva: boolean
    elegida?: boolean
    onElegir?: () => void
    celdas: string[]
    acciones: ReactNode
  }[]
}) {
  return (
    <div className="gst-tabla-envoltura">
      <table className="gst-tabla">
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th key={columna} scope="col">{columna}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr
              key={fila.id}
              className={[
                fila.inactiva ? 'gst-fila--inactiva' : '',
                fila.onElegir ? 'gst-fila--elegible' : '',
                fila.elegida ? 'gst-fila--elegida' : '',
              ].filter(Boolean).join(' ')}
              onClick={fila.onElegir}
              onKeyDown={
                fila.onElegir
                  ? (evento) => {
                      if (evento.key === 'Enter' || evento.key === ' ') {
                        evento.preventDefault()
                        fila.onElegir?.()
                      }
                    }
                  : undefined
              }
              tabIndex={fila.onElegir ? 0 : undefined}
              aria-pressed={fila.onElegir ? Boolean(fila.elegida) : undefined}
            >
              {fila.celdas.map((celda, indice) => (
                <td key={`${fila.id}-${indice}`}>{celda}</td>
              ))}
              <td>{fila.acciones}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ModalCatalogo({
  abierto,
  titulo,
  codigo,
  nombre,
  onCerrar,
  onGuardar,
}: {
  abierto: boolean
  titulo: string
  codigo: string
  nombre: string
  onCerrar: () => void
  onGuardar: (datos: { codigo: string; nombre: string }) => Promise<boolean>
}) {
  const [datos, setDatos] = useState({ codigo, nombre })
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    setDatos({ codigo, nombre })
    setEnviando(false)
  }, [abierto, codigo, nombre])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!datos.codigo.trim() || !datos.nombre.trim()) return
    setEnviando(true)
    const ok = await onGuardar({ codigo: datos.codigo.trim(), nombre: datos.nombre.trim() })
    setEnviando(false)
    if (ok) onCerrar()
  }

  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCerrar} ancho="520px">
      <form className="gst-modal" onSubmit={enviar}>
        <div className="vst-campo">
          <label htmlFor="reg-codigo">Código *</label>
          <input id="reg-codigo" className="vst-input" value={datos.codigo} onChange={(evento) => setDatos((prev) => ({ ...prev, codigo: evento.target.value }))} />
        </div>
        <div className="vst-campo">
          <label htmlFor="reg-nombre">Nombre *</label>
          <input id="reg-nombre" className="vst-input" value={datos.nombre} onChange={(evento) => setDatos((prev) => ({ ...prev, nombre: evento.target.value }))} />
        </div>
        <div className="gst-modal-pie">
          <Button variante="contorno" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
          <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
        </div>
      </form>
    </Modal>
  )
}

function ModalCentro({
  abierto,
  centro,
  regionalInicial,
  regionales,
  onCerrar,
  onGuardar,
}: {
  abierto: boolean
  centro: CentroFormacion | null
  regionalInicial: string
  regionales: Regional[]
  onCerrar: () => void
  onGuardar: (datos: { regionalId: string; codigo: string; nombre: string }) => Promise<boolean>
}) {
  const [datos, setDatos] = useState({
    regionalId: centro?.regionalId ?? '',
    codigo: centro?.codigo ?? '',
    nombre: centro?.nombre ?? '',
  })
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    setDatos({
      regionalId: centro?.regionalId || regionalInicial || '',
      codigo: centro?.codigo ?? '',
      nombre: centro?.nombre ?? '',
    })
    setEnviando(false)
  }, [abierto, centro, regionalInicial])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!datos.regionalId || !datos.codigo.trim() || !datos.nombre.trim()) return
    setEnviando(true)
    const ok = await onGuardar({
      regionalId: datos.regionalId,
      codigo: datos.codigo.trim(),
      nombre: datos.nombre.trim(),
    })
    setEnviando(false)
    if (ok) onCerrar()
  }

  return (
    <Modal abierto={abierto} titulo={centro ? 'Editar centro' : 'Nuevo centro'} onCerrar={onCerrar} ancho="560px">
      <form className="gst-modal" onSubmit={enviar}>
        <div className="vst-campo">
          <label htmlFor="cen-regional">Regional *</label>
          <select id="cen-regional" className="vst-select" value={datos.regionalId} onChange={(evento) => setDatos((prev) => ({ ...prev, regionalId: evento.target.value }))}>
            <option value="">Selecciona una regional…</option>
            {regionales.map((regional) => (
              <option key={regional.id} value={regional.id}>{regional.nombre}</option>
            ))}
          </select>
        </div>
        <div className="vst-campo">
          <label htmlFor="cen-codigo">Código *</label>
          <input id="cen-codigo" className="vst-input" value={datos.codigo} onChange={(evento) => setDatos((prev) => ({ ...prev, codigo: evento.target.value }))} />
        </div>
        <div className="vst-campo">
          <label htmlFor="cen-nombre">Nombre *</label>
          <input id="cen-nombre" className="vst-input" value={datos.nombre} onChange={(evento) => setDatos((prev) => ({ ...prev, nombre: evento.target.value }))} />
        </div>
        <div className="gst-modal-pie">
          <Button variante="contorno" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
          <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
        </div>
      </form>
    </Modal>
  )
}
