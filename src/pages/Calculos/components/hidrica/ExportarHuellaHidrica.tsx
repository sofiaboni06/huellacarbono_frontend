import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BarChart3,
  Calculator,
  Check,
  FileDown,
  FileSpreadsheet,
  FileText,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react'
import Button from '../../../../components/common/Button'
import { useAviso } from '../../../../components/layout/PlantillaVista'
import { descargarArchivo } from '../../../../utils/generarPdf'
import { crearPdfHidrico } from '../../../../utils/pdfHidrico'
import { crearExcelHidrico } from '../../../../utils/excelHidrico'
import type { RegistroDatoHidrico } from '../../../../types/hidricos'
import type { CalculoHidrico } from '../../../../types/hidricosCalculo'
import {
  PRESETS_HIDRICOS,
  SECCIONES_HIDRICAS,
  alternarSeccionHidrica,
  aplicarPresetHidrico,
  construirInformeHidrico,
  crearOpcionesExportacion,
  nombreArchivoInformeHidrico,
  tieneSeccionesSeleccionadas,
  type FormatoExportacionHidrica,
  type SeccionHidricaId,
} from '../../informeHidrico'
import InformeHuellaHidrica from './InformeHuellaHidrica'
import './resultadosHidricos.css'

interface Props {
  resultado: CalculoHidrico
  registros: RegistroDatoHidrico[]
  organizacionNombre?: string
  sedeNombre?: string
  periodoNombre?: string
  actividadNombre?: string
  metodologiaNombre?: string
  numeroVersion?: string
}

const GRUPOS: { id: 'componentes' | 'indicadores' | 'detalle'; titulo: string }[] = [
  { id: 'componentes', titulo: 'Componentes de la huella' },
  { id: 'indicadores', titulo: 'Indicadores y consumos' },
  { id: 'detalle', titulo: 'Detalle técnico' },
]

export default function ExportarHuellaHidrica({
  resultado,
  registros,
  organizacionNombre,
  sedeNombre,
  periodoNombre,
  actividadNombre,
  metodologiaNombre,
  numeroVersion,
}: Props) {
  const avisar = useAviso()
  const [abierto, setAbierto] = useState(false)
  const [fase, setFase] = useState<'inactivo' | 'generando' | 'listo'>('inactivo')
  const [opciones, setOpciones] = useState(() => crearOpcionesExportacion())
  const idBase = useId()
  const temporizador = useRef<number | null>(null)
  const faseRef = useRef(fase)

  useEffect(() => {
    faseRef.current = fase
  }, [fase])

  const generando = fase === 'generando'
  const listo = fase === 'listo'

  const modelo = useMemo(
    () =>
      construirInformeHidrico(
        resultado,
        registros,
        {
          organizacionNombre,
          sedeNombre,
          periodoNombre,
          actividadNombre,
          metodologiaNombre,
          numeroVersion,
        },
        opciones,
      ),
    [
      resultado,
      registros,
      organizacionNombre,
      sedeNombre,
      periodoNombre,
      actividadNombre,
      metodologiaNombre,
      numeroVersion,
      opciones,
    ],
  )

  useEffect(() => {
    if (!abierto) return
    const overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape' && faseRef.current !== 'generando') {
        setAbierto(false)
        setFase('inactivo')
      }
    }
    document.addEventListener('keydown', alPresionar)
    return () => {
      document.body.style.overflow = overflowPrevio
      document.removeEventListener('keydown', alPresionar)
      if (temporizador.current !== null) {
        window.clearTimeout(temporizador.current)
        temporizador.current = null
      }
    }
  }, [abierto])

  function abrir() {
    setFase('inactivo')
    setAbierto(true)
  }

  function cerrar() {
    if (temporizador.current !== null) {
      window.clearTimeout(temporizador.current)
      temporizador.current = null
    }
    setAbierto(false)
    setFase('inactivo')
  }

  const haySeleccion = tieneSeccionesSeleccionadas(opciones)

  async function descargar() {
    if (!haySeleccion) {
      avisar('Selecciona al menos una sección para exportar.', 'aviso')
      return
    }
    setFase('generando')
    try {
      if (opciones.formato === 'pdf') {
        const blob = await crearPdfHidrico(modelo)
        descargarArchivo(nombreArchivoInformeHidrico(modelo, 'pdf'), blob)
      } else {
        const blob = crearExcelHidrico(modelo)
        descargarArchivo(nombreArchivoInformeHidrico(modelo, 'xls'), blob)
      }
      avisar(
        opciones.formato === 'pdf'
          ? 'Informe de huella hídrica descargado en PDF.'
          : 'Informe de huella hídrica descargado en Excel.',
      )
      setFase('listo')
      temporizador.current = window.setTimeout(() => {
        temporizador.current = null
        setAbierto(false)
        setFase('inactivo')
      }, 1100)
    } catch {
      setFase('inactivo')
      avisar('No se pudo generar el informe de huella hídrica.', 'error')
    }
  }

  function cambiarFormato(formato: FormatoExportacionHidrica) {
    setOpciones((actual) => ({ ...actual, formato }))
  }

  function alternarSeccion(id: SeccionHidricaId) {
    setOpciones((actual) => alternarSeccionHidrica(actual, id))
  }

  return (
    <>
      <Button
        variante="contorno"
        className="hidrica-exportar-boton"
        onClick={abrir}
      >
        <FileDown size={15} strokeWidth={2.3} aria-hidden="true" />
        Exportar Huella Hídrica
      </Button>

      {abierto
        ? createPortal(
            <div
              className="hidrica-export-overlay"
              role="presentation"
              onMouseDown={(evento) => {
                if (evento.target === evento.currentTarget && !generando) cerrar()
              }}
            >
              <div
                className={`hidrica-export-modal${generando ? ' hidrica-export-modal--generando' : ''}${
                  listo ? ' hidrica-export-modal--listo' : ''
                }`}
                role="dialog"
                aria-modal="true"
                aria-busy={generando}
                aria-labelledby={`${idBase}-titulo`}
                onMouseDown={(evento) => evento.stopPropagation()}
              >
                <header className="hidrica-export-modal__cabecera">
                  <span className="hidrica-export-modal__icono" aria-hidden="true">
                    <FileDown size={20} strokeWidth={2.2} />
                  </span>
                  <div>
                    <p className="hidrica-kicker">Resultado del cálculo</p>
                    <h2 id={`${idBase}-titulo`}>Exportar Huella Hídrica</h2>
                    <p>
                      Elige qué quieres que aparezca en el documento y el formato de descarga. La vista
                      previa se actualiza con tu selección.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="hidrica-export-modal__cerrar"
                    onClick={cerrar}
                    disabled={generando}
                    aria-label="Cerrar exportación"
                  >
                    <X size={18} strokeWidth={2.3} />
                  </button>
                </header>

                <div className="hidrica-export-modal__cuerpo">
                  <div className="hidrica-export-modal__columna">
                    <section aria-labelledby={`${idBase}-presets`}>
                      <h3 id={`${idBase}-presets`} className="hidrica-export-modal__subtitulo">
                        <Sparkles size={15} strokeWidth={2.2} aria-hidden="true" />
                        Selecciones rápidas
                      </h3>
                      <div className="hidrica-export-presets">
                        {PRESETS_HIDRICOS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            className="hidrica-export-preset"
                            onClick={() =>
                              setOpciones((actual) => aplicarPresetHidrico(preset, actual))
                            }
                          >
                            <strong>{preset.etiqueta}</strong>
                            <span>{preset.descripcion}</span>
                          </button>
                        ))}
                      </div>
                    </section>

                    <section aria-labelledby={`${idBase}-secciones`}>
                      <h3 id={`${idBase}-secciones`} className="hidrica-export-modal__subtitulo">
                        <FileText size={15} strokeWidth={2.2} aria-hidden="true" />
                        Contenido del documento
                      </h3>
                      <div className="hidrica-export-grupos">
                        {GRUPOS.map((grupo) => (
                          <fieldset key={grupo.id} className="hidrica-export-grupo">
                            <legend>{grupo.titulo}</legend>
                            <div className="hidrica-export-grupo__items">
                              {SECCIONES_HIDRICAS.filter((seccion) => seccion.grupo === grupo.id).map(
                                (seccion) => (
                                  <label key={seccion.id} className="hidrica-export-check">
                                    <input
                                      type="checkbox"
                                      checked={opciones.secciones[seccion.id]}
                                      onChange={() => alternarSeccion(seccion.id)}
                                    />
                                    <span className="hidrica-export-check__marca" aria-hidden="true">
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                    <span className="hidrica-export-check__texto">
                                      <strong>{seccion.titulo}</strong>
                                      <small>{seccion.descripcion}</small>
                                    </span>
                                  </label>
                                ),
                              )}
                            </div>
                          </fieldset>
                        ))}
                      </div>
                    </section>

                    <section aria-labelledby={`${idBase}-opciones`}>
                      <h3 id={`${idBase}-opciones`} className="hidrica-export-modal__subtitulo">
                        <Calculator size={15} strokeWidth={2.2} aria-hidden="true" />
                        Opciones del informe
                      </h3>
                      <div className="hidrica-export-opciones">
                        <label className="hidrica-export-toggle">
                          <input
                            type="checkbox"
                            checked={opciones.incluirFormulas}
                            onChange={() =>
                              setOpciones((actual) => ({
                                ...actual,
                                incluirFormulas: !actual.incluirFormulas,
                              }))
                            }
                          />
                          <span className="hidrica-export-toggle__pista" aria-hidden="true" />
                          <span>
                            <strong>Mostrar fórmulas y trazabilidad</strong>
                            <small>Fórmula, cantidades, parámetro, factor, fuente y año.</small>
                          </span>
                        </label>
                        <label className="hidrica-export-toggle">
                          <input
                            type="checkbox"
                            checked={opciones.incluirGraficas}
                            onChange={() =>
                              setOpciones((actual) => ({
                                ...actual,
                                incluirGraficas: !actual.incluirGraficas,
                              }))
                            }
                          />
                          <span className="hidrica-export-toggle__pista" aria-hidden="true" />
                          <span>
                            <strong>Incluir gráficos</strong>
                            <small>Gráfico de barras y composición de la huella.</small>
                          </span>
                        </label>
                      </div>
                    </section>

                    <section aria-labelledby={`${idBase}-formato`}>
                      <h3 id={`${idBase}-formato`} className="hidrica-export-modal__subtitulo">
                        <BarChart3 size={15} strokeWidth={2.2} aria-hidden="true" />
                        Formato de descarga
                      </h3>
                      <div className="hidrica-export-formatos" role="radiogroup" aria-label="Formato">
                        <label
                          className={`hidrica-export-formato${opciones.formato === 'pdf' ? ' activo' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`${idBase}-formato`}
                            checked={opciones.formato === 'pdf'}
                            onChange={() => cambiarFormato('pdf')}
                          />
                          <FileText size={20} strokeWidth={2} aria-hidden="true" />
                          <strong>PDF</strong>
                          <small>Informe ilustrado con gráficos y tablas.</small>
                        </label>
                        <label
                          className={`hidrica-export-formato${opciones.formato === 'excel' ? ' activo' : ''}`}
                        >
                          <input
                            type="radio"
                            name={`${idBase}-formato`}
                            checked={opciones.formato === 'excel'}
                            onChange={() => cambiarFormato('excel')}
                          />
                          <FileSpreadsheet size={20} strokeWidth={2} aria-hidden="true" />
                          <strong>Excel</strong>
                          <small>Hojas organizadas con tablas y gráfico de barras.</small>
                        </label>
                      </div>
                    </section>
                  </div>

                  <div className="hidrica-export-modal__columna hidrica-export-modal__columna--previa">
                    <InformeHuellaHidrica modelo={modelo} />
                  </div>
                </div>

                <footer className="hidrica-export-modal__pie">
                  <p>
                    {haySeleccion
                      ? `${modelo.secciones.length} sección${modelo.secciones.length === 1 ? '' : 'es'} seleccionada${modelo.secciones.length === 1 ? '' : 's'}.`
                      : 'Selecciona al menos una sección para continuar.'}
                  </p>
                  <div className="hidrica-export-modal__acciones">
                    <Button variante="contorno" onClick={cerrar} disabled={generando}>
                      Cancelar
                    </Button>
                    <Button
                      variante="primario"
                      className={`hidrica-export-boton${listo ? ' hidrica-export-boton--listo' : ''}`}
                      onClick={() => void descargar()}
                      disabled={generando || listo || !haySeleccion}
                    >
                      {generando ? (
                        <Loader2 size={15} strokeWidth={2.3} className="cal-spin" aria-hidden="true" />
                      ) : listo ? (
                        <Check size={15} strokeWidth={3} aria-hidden="true" />
                      ) : (
                        <FileDown size={15} strokeWidth={2.3} aria-hidden="true" />
                      )}
                      {generando
                        ? 'Generando…'
                        : listo
                          ? 'Informe listo'
                          : `Descargar ${opciones.formato === 'pdf' ? 'PDF' : 'Excel'}`}
                    </Button>
                  </div>
                </footer>

                {generando ? (
                  <span className="hidrica-export-modal__progreso" aria-hidden="true" />
                ) : null}

                {listo ? (
                  <div className="hidrica-export-modal__exito" role="status">
                    <div className="hidrica-export-modal__exito-tarjeta">
                      <span className="hidrica-export-modal__exito-icono" aria-hidden="true">
                        <Check size={26} strokeWidth={3} />
                      </span>
                      <strong>Informe generado</strong>
                      <small>
                        Tu descarga en {opciones.formato === 'pdf' ? 'PDF' : 'Excel'} está lista.
                      </small>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
