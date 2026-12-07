import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { FileUp } from 'lucide-react'
import Button from '../../../../components/common/Button'
import { useAviso } from '../../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../../context/PerfilContext'
import { importarLexicoCsv } from '../../../../services/asistenteLexicoService'
import type { ReporteImportacionLexico } from '../../../../services/asistenteLexicoService'
import { nombreFuenteLexico } from './etiquetas'

const EJEMPLO = 'termino,fuente,entidades,confianza\ntelevisor,electricidad,todas,alta\nvolqueta,vehiculos,empresa|proyecto,alta'
const MAX_BYTES = 450_000
const FILAS_VISIBLES = 100

const ETIQUETA_ACCION = {
  INSERTAR: 'Se agregará',
  DUPLICADO: 'Ya existe',
  RECHAZADO: 'Rechazada',
} as const

export default function ImportarLexico({ onAplicado }: { onAplicado: () => void }) {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeImportar = puede('asistente_lexico.crear')
  const entrada = useRef<HTMLInputElement>(null)
  const [csv, setCsv] = useState('')
  const [archivo, setArchivo] = useState('')
  const [reporte, setReporte] = useState<ReporteImportacionLexico | null>(null)
  const [trabajando, setTrabajando] = useState(false)

  async function elegirArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0]
    evento.target.value = ''
    if (!elegido) return
    if (elegido.size > MAX_BYTES) {
      avisar('El archivo es muy grande. Divídelo en partes de menos de 450 KB.', 'error')
      return
    }
    setCsv(await elegido.text())
    setArchivo(elegido.name)
    setReporte(null)
  }

  async function ejecutar(aplicar: boolean) {
    setTrabajando(true)
    try {
      const resultado = await importarLexicoCsv(csv, { aplicar, archivo: archivo || undefined })
      setReporte(resultado)
      if (aplicar) {
        avisar(`Se agregaron ${resultado.insertados} términos.`)
        onAplicado()
      }
    } catch (error) {
      setReporte(null)
      avisar(error instanceof Error ? error.message : 'No se pudo procesar el archivo.', 'error')
    } finally {
      setTrabajando(false)
    }
  }

  const problemas = reporte?.filas.filter((fila) => fila.accion !== 'INSERTAR') ?? []
  const yaGuardado = reporte?.aplicada === true

  return (
    <>
      <p className="cat-ayuda">
        Sube un CSV con las columnas <code>termino,fuente,entidades,confianza</code>. Primero se revisa fila por fila
        sin guardar nada; solo se agregan las filas válidas y nunca se modifican las palabras que ya existen.
      </p>
      <section className="vst-tarjeta lex-importar">
        <div className="lex-importar-acciones">
          <input ref={entrada} type="file" accept=".csv,text/csv" hidden onChange={(evento) => void elegirArchivo(evento)} />
          <Button variante="contorno" onClick={() => entrada.current?.click()} disabled={!puedeImportar || trabajando}>
            <FileUp size={16} />
            Elegir archivo CSV
          </Button>
          {archivo ? <span className="lex-archivo">{archivo}</span> : null}
        </div>
        <label className="vst-campo" htmlFor="lex-csv">
          <span>O pega el contenido aquí</span>
          <textarea
            id="lex-csv"
            className="vst-input lex-csv"
            rows={8}
            spellCheck={false}
            value={csv}
            placeholder={EJEMPLO}
            disabled={!puedeImportar}
            onChange={(evento) => {
              setCsv(evento.target.value)
              setReporte(null)
            }}
          />
        </label>
        <small className="lex-ayuda">
          Fuentes: electricidad, vehiculos, combustion_fija, refrigerantes, calor_vapor, procesos, transporte_contratado,
          compras, viajes, desplazamiento, residuos, asistentes, alimentacion, alojamiento. Entidades: <code>todas</code> o
          una lista con <code>|</code> (hogar, empresa, organizacion, proyecto). Confianza: alta o media.
        </small>
        <div className="lex-importar-acciones">
          <Button variante="contorno" onClick={() => void ejecutar(false)} disabled={!puedeImportar || trabajando || !csv.trim()}>
            Revisar archivo
          </Button>
          <Button
            onClick={() => void ejecutar(true)}
            disabled={!puedeImportar || trabajando || !reporte || yaGuardado || reporte.porInsertar === 0}
          >
            {reporte && !yaGuardado ? `Agregar ${reporte.porInsertar} términos` : 'Agregar términos'}
          </Button>
        </div>
      </section>

      {reporte ? (
        <section className="vst-tarjeta lex-reporte" aria-live="polite">
          <h3>{yaGuardado ? 'Importación aplicada' : 'Resultado de la revisión'}</h3>
          <ul className="lex-resumen">
            <li><b>{reporte.totalFilas}</b> filas leídas</li>
            <li><b>{yaGuardado ? reporte.insertados : reporte.porInsertar}</b> {yaGuardado ? 'agregadas' : 'por agregar'}</li>
            <li><b>{reporte.duplicados}</b> ya existían</li>
            <li><b>{reporte.rechazados}</b> rechazadas</li>
          </ul>
          {problemas.length > 0 ? (
            <div className="gst-tabla-envoltura">
              <table className="gst-tabla">
                <thead>
                  <tr>
                    <th scope="col">Línea</th>
                    <th scope="col">Palabra</th>
                    <th scope="col">Fuente</th>
                    <th scope="col">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {problemas.slice(0, FILAS_VISIBLES).map((fila) => (
                    <tr key={fila.linea}>
                      <td>{fila.linea}</td>
                      <td>{fila.termino || '—'}</td>
                      <td>{fila.fuente ? nombreFuenteLexico(fila.fuente) : '—'}</td>
                      <td>
                        <b>{ETIQUETA_ACCION[fila.accion]}</b>
                        {fila.mensaje ? <div className="gst-correo">{fila.mensaje}</div> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="cat-ayuda">Todas las filas son válidas.</p>
          )}
          {problemas.length > FILAS_VISIBLES ? (
            <p className="cat-ayuda">Se muestran las primeras {FILAS_VISIBLES} de {problemas.length} filas con observaciones.</p>
          ) : null}
        </section>
      ) : null}
    </>
  )
}
