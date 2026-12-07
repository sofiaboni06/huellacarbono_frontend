import { useCallback, useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { useAviso } from '../../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../../context/PerfilContext'
import {
  descartarNoReconocido,
  listarNoReconocidos,
  resolverNoReconocido,
} from '../../../../services/asistenteLexicoService'
import type {
  FormularioTermino,
  OpcionesLexico,
  TextoNoReconocido,
} from '../../../../services/asistenteLexicoService'
import FormularioTerminoModal from './FormularioTerminoModal'
import { etiquetaEntidad } from './etiquetas'

interface Props {
  opciones: OpcionesLexico | null
  /** Se llama al resolver o descartar, para que la pestaña muestre el conteo al día. */
  onCambio: () => void
}

function inicialDe(texto: TextoNoReconocido): FormularioTermino {
  return {
    termino: texto.texto.length <= 80 ? texto.texto : '',
    fuente: '',
    entidades: [texto.tipoEntidad],
    confianza: 'alta',
  }
}

export default function PendientesLexico({ opciones, onCambio }: Props) {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeResolver = puede('asistente_lexico.crear')
  const puedeDescartar = puede('asistente_lexico.editar')
  const [pagina, setPagina] = useState(1)
  const [textos, setTextos] = useState<TextoNoReconocido[]>([])
  const [ultimaPagina, setUltimaPagina] = useState(1)
  const [total, setTotal] = useState(0)
  const [cargando, setCargando] = useState(true)
  const [elegido, setElegido] = useState<TextoNoReconocido | null>(null)
  const [enviando, setEnviando] = useState(false)

  const recargar = useCallback(async () => {
    try {
      const resultado = await listarNoReconocidos(pagina)
      setTextos(resultado.items)
      setUltimaPagina(resultado.ultimaPagina)
      setTotal(resultado.total)
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar los textos.', 'error')
    } finally {
      setCargando(false)
    }
  }, [pagina, avisar])

  useEffect(() => {
    void recargar()
  }, [recargar])

  async function agregar(datos: FormularioTermino) {
    if (!elegido) return
    setEnviando(true)
    try {
      await resolverNoReconocido(elegido.id, datos)
      avisar('Término agregado al léxico.')
      setElegido(null)
      await recargar()
      onCambio()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo agregar el término.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  async function descartar(texto: TextoNoReconocido) {
    try {
      await descartarNoReconocido(texto.id)
      avisar('Texto descartado.')
      await recargar()
      onCambio()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo descartar el texto.', 'error')
    }
  }

  return (
    <>
      <p className="cat-ayuda">
        Son descripciones que la guía no supo interpretar. Elige la palabra clave que la persona usó y
        asígnala a una fuente: desde ese momento la guía la entiende. Si el texto no sirve, descártalo.
      </p>
      <section className="vst-tarjeta gst-tabla-tarjeta">
        {cargando ? (
          <div className="gst-cargando" role="status">Cargando…</div>
        ) : textos.length === 0 ? (
          <div className="gst-vacio"><p>No hay textos por resolver. La guía entendió todo lo reciente.</p></div>
        ) : (
          <div className="gst-tabla-envoltura">
            <table className="gst-tabla">
              <thead>
                <tr>
                  <th scope="col">Lo que escribieron</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Veces</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {textos.map((texto) => (
                  <tr key={texto.id}>
                    <td className="lex-texto">{texto.texto}</td>
                    <td>{etiquetaEntidad(texto.tipoEntidad)}</td>
                    <td>{texto.veces}</td>
                    <td>
                      <span className="gst-acciones">
                        {puedeResolver ? (
                          <button
                            type="button"
                            className="gst-accion gst-accion--encender"
                            aria-label="Agregar al léxico"
                            title="Agregar al léxico"
                            onClick={() => setElegido(texto)}
                          >
                            <Check size={15} />
                          </button>
                        ) : null}
                        {puedeDescartar ? (
                          <button
                            type="button"
                            className="gst-accion gst-accion--apagar"
                            aria-label="Descartar texto"
                            title="Descartar"
                            onClick={() => void descartar(texto)}
                          >
                            <X size={15} />
                          </button>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {ultimaPagina > 1 ? (
        <div className="lex-paginacion">
          <button type="button" className="gst-tab" disabled={pagina <= 1} onClick={() => setPagina((p) => p - 1)}>Anterior</button>
          <span>Página {pagina} de {ultimaPagina} · {total} textos</span>
          <button type="button" className="gst-tab" disabled={pagina >= ultimaPagina} onClick={() => setPagina((p) => p + 1)}>Siguiente</button>
        </div>
      ) : null}

      <FormularioTerminoModal
        abierto={elegido !== null}
        titulo="Agregar al léxico"
        nota={elegido ? `Texto original: «${elegido.texto}»` : undefined}
        inicial={elegido ? inicialDe(elegido) : { termino: '', fuente: '', entidades: [], confianza: 'alta' }}
        opciones={opciones}
        enviando={enviando}
        onGuardar={(datos) => void agregar(datos)}
        onCerrar={() => setElegido(null)}
      />
    </>
  )
}
