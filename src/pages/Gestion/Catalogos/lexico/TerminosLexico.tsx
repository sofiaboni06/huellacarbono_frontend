import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Power } from 'lucide-react'
import Button from '../../../../components/common/Button'
import { useAviso } from '../../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../../context/PerfilContext'
import {
  actualizarTermino,
  cambiarEstadoTermino,
  crearTermino,
  listarTerminos,
} from '../../../../services/asistenteLexicoService'
import type {
  FormularioTermino,
  OpcionesLexico,
  TerminoAdmin,
} from '../../../../services/asistenteLexicoService'
import FormularioTerminoModal from './FormularioTerminoModal'
import { nombreFuenteLexico, resumenEntidades } from './etiquetas'

const POR_PAGINA = 50
const VACIO: FormularioTermino = { termino: '', fuente: '', entidades: [], confianza: 'alta' }
const ETIQUETA_ORIGEN: Record<TerminoAdmin['origen'], string> = {
  SEMILLA: 'Inicial',
  IMPORTACION: 'CSV',
  MANUAL: 'Manual',
}

export default function TerminosLexico({ opciones }: { opciones: OpcionesLexico | null }) {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrear = puede('asistente_lexico.crear')
  const puedeEditar = puede('asistente_lexico.editar')
  const [pagina, setPagina] = useState(1)
  const [fuente, setFuente] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [incluirInactivos, setIncluirInactivos] = useState(false)
  const [terminos, setTerminos] = useState<TerminoAdmin[]>([])
  const [total, setTotal] = useState(0)
  const [ultimaPagina, setUltimaPagina] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [abierto, setAbierto] = useState(false)
  const [edicion, setEdicion] = useState<TerminoAdmin | null>(null)
  const [enviando, setEnviando] = useState(false)

  const recargar = useCallback(async () => {
    try {
      const resultado = await listarTerminos({
        pagina,
        porPagina: POR_PAGINA,
        fuente: fuente || undefined,
        busqueda,
        incluirInactivos,
      })
      setTerminos(resultado.items)
      setTotal(resultado.total)
      setUltimaPagina(resultado.ultimaPagina)
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar los términos.', 'error')
    } finally {
      setCargando(false)
    }
  }, [pagina, fuente, busqueda, incluirInactivos, avisar])

  useEffect(() => {
    // Espera un instante al escribir para no consultar en cada tecla.
    const espera = window.setTimeout(() => void recargar(), busqueda ? 300 : 0)
    return () => window.clearTimeout(espera)
  }, [recargar, busqueda])

  function abrir(termino: TerminoAdmin | null) {
    setEdicion(termino)
    setAbierto(true)
  }

  async function guardar(datos: FormularioTermino) {
    setEnviando(true)
    try {
      if (edicion) await actualizarTermino(edicion.id, datos)
      else await crearTermino(datos)
      avisar(edicion ? 'Término actualizado.' : 'Término creado.')
      setAbierto(false)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar el término.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  async function alternar(termino: TerminoAdmin) {
    try {
      await cambiarEstadoTermino(termino.id, !termino.activo)
      avisar(termino.activo ? 'Término desactivado.' : 'Término activado.')
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado.', 'error')
    }
  }

  const inicial: FormularioTermino = edicion
    ? {
        termino: edicion.termino,
        fuente: edicion.fuente,
        entidades: edicion.entidades ?? [],
        confianza: edicion.confianza,
      }
    : VACIO

  return (
    <>
      <p className="cat-ayuda">
        Estas son las palabras que la guía reconoce. Un término desactivado deja de usarse, pero queda registrado.
      </p>
      <div className="cat-cabecera">
        <div className="lex-filtros">
          <label className="gst-filtro">
            <span>Fuente</span>
            <select
              className="vst-select"
              value={fuente}
              onChange={(evento) => {
                setFuente(evento.target.value)
                setPagina(1)
              }}
            >
              <option value="">Todas</option>
              {(opciones?.fuentes ?? []).map((id) => (
                <option key={id} value={id}>{nombreFuenteLexico(id)}</option>
              ))}
            </select>
          </label>
          <label className="gst-filtro">
            <span>Buscar</span>
            <input
              className="vst-input"
              value={busqueda}
              placeholder="p. ej. nevera"
              onChange={(evento) => {
                setBusqueda(evento.target.value)
                setPagina(1)
              }}
            />
          </label>
          <label className="lex-check lex-check--filtro">
            <input
              type="checkbox"
              checked={incluirInactivos}
              onChange={(evento) => {
                setIncluirInactivos(evento.target.checked)
                setPagina(1)
              }}
            />
            Ver desactivados
          </label>
        </div>
        {puedeCrear ? (
          <Button onClick={() => abrir(null)} disabled={!opciones}>
            <Plus size={16} />
            Nuevo término
          </Button>
        ) : null}
      </div>
      <section className="vst-tarjeta gst-tabla-tarjeta">
        {cargando ? (
          <div className="gst-cargando" role="status">Cargando…</div>
        ) : terminos.length === 0 ? (
          <div className="gst-vacio"><p>No hay términos con ese filtro.</p></div>
        ) : (
          <div className="gst-tabla-envoltura">
            <table className="gst-tabla">
              <thead>
                <tr>
                  <th scope="col">Palabra o frase</th>
                  <th scope="col">Fuente</th>
                  <th scope="col">Aplica a</th>
                  <th scope="col">Origen</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {terminos.map((termino) => (
                  <tr key={termino.id} className={termino.activo ? '' : 'gst-fila--inactiva'}>
                    <td>
                      <b>{termino.termino}</b>
                      {termino.confianza === 'media' ? <div className="gst-correo">Confianza media</div> : null}
                    </td>
                    <td>{nombreFuenteLexico(termino.fuente)}</td>
                    <td>{resumenEntidades(termino.entidades)}</td>
                    <td>{ETIQUETA_ORIGEN[termino.origen] ?? termino.origen}</td>
                    <td>
                      <span className={`gst-estado gst-estado--${termino.activo ? 'activo' : 'inactivo'}`}>
                        {termino.activo ? 'Activo' : 'Desactivado'}
                      </span>
                    </td>
                    <td>
                      {puedeEditar ? (
                        <span className="gst-acciones">
                          <button type="button" className="gst-accion" aria-label={`Editar ${termino.termino}`} onClick={() => abrir(termino)}>
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className={`gst-accion ${termino.activo ? 'gst-accion--apagar' : 'gst-accion--encender'}`}
                            aria-label={termino.activo ? `Desactivar ${termino.termino}` : `Activar ${termino.termino}`}
                            onClick={() => void alternar(termino)}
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
      <div className="lex-paginacion">
        <button type="button" className="gst-tab" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
        <span>Página {pagina} de {ultimaPagina} · {total} términos</span>
        <button type="button" className="gst-tab" disabled={pagina >= ultimaPagina} onClick={() => setPagina((p) => p + 1)}>Siguiente</button>
      </div>

      <FormularioTerminoModal
        abierto={abierto}
        titulo={edicion ? 'Editar término' : 'Nuevo término'}
        inicial={inicial}
        opciones={opciones}
        enviando={enviando}
        onGuardar={(datos) => void guardar(datos)}
        onCerrar={() => setAbierto(false)}
      />
    </>
  )
}
