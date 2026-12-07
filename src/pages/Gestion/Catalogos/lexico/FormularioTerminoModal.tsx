import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../../../../components/common/Button'
import Modal from '../../../../components/common/Modal'
import type { FormularioTermino, OpcionesLexico } from '../../../../services/asistenteLexicoService'
import { ENTIDADES_LEXICO, etiquetaEntidad, nombreFuenteLexico } from './etiquetas'

interface Props {
  abierto: boolean
  titulo: string
  /** Nota que explica de dónde viene el término (p. ej. el texto original). */
  nota?: string
  inicial: FormularioTermino
  opciones: OpcionesLexico | null
  enviando: boolean
  onGuardar: (datos: FormularioTermino) => void
  onCerrar: () => void
}

function Formulario({ nota, inicial, opciones, enviando, onGuardar, onCerrar }: Omit<Props, 'abierto' | 'titulo'>) {
  const [datos, setDatos] = useState<FormularioTermino>(inicial)
  const fuentes = opciones?.fuentes ?? []

  function alternarEntidad(tipo: string) {
    setDatos((previo) => ({
      ...previo,
      entidades: previo.entidades.includes(tipo)
        ? previo.entidades.filter((item) => item !== tipo)
        : [...previo.entidades, tipo],
    }))
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    onGuardar(datos)
  }

  return (
    <form className="gst-modal" onSubmit={enviar}>
      {nota ? <p className="lex-nota">{nota}</p> : null}
      <div className="gst-rejilla">
        <div className="vst-campo gst-ancha">
          <label htmlFor="lex-termino">Palabra o frase *</label>
          <input
            id="lex-termino"
            className="vst-input"
            value={datos.termino}
            maxLength={80}
            placeholder="p. ej. televisor, aire acondicionado, volqueta"
            onChange={(evento) => setDatos((previo) => ({ ...previo, termino: evento.target.value }))}
            required
          />
          <small className="lex-ayuda">Sin tildes ni mayúsculas: se guarda normalizada. Máximo 80 caracteres.</small>
        </div>
        <div className="vst-campo gst-ancha">
          <label htmlFor="lex-fuente">Fuente que sugiere *</label>
          <select
            id="lex-fuente"
            className="vst-select"
            value={datos.fuente}
            onChange={(evento) => setDatos((previo) => ({ ...previo, fuente: evento.target.value }))}
            required
          >
            <option value="">Selecciona</option>
            {fuentes.map((id) => (
              <option key={id} value={id}>{nombreFuenteLexico(id)}</option>
            ))}
          </select>
        </div>
        <fieldset className="vst-campo gst-ancha lex-entidades">
          <legend>Aplica a</legend>
          <div className="lex-checks">
            {ENTIDADES_LEXICO.map((tipo) => (
              <label key={tipo} className="lex-check">
                <input
                  type="checkbox"
                  checked={datos.entidades.includes(tipo)}
                  onChange={() => alternarEntidad(tipo)}
                />
                {etiquetaEntidad(tipo)}
              </label>
            ))}
          </div>
          <small className="lex-ayuda">Si no marcas ninguno, aplica a todos los tipos.</small>
        </fieldset>
        <div className="vst-campo gst-ancha">
          <label htmlFor="lex-confianza">Qué tan claro es</label>
          <select
            id="lex-confianza"
            className="vst-select"
            value={datos.confianza}
            onChange={(evento) => setDatos((previo) => ({ ...previo, confianza: evento.target.value as FormularioTermino['confianza'] }))}
          >
            <option value="alta">Alta: casi siempre significa esa fuente</option>
            <option value="media">Media: puede significar otra cosa, la guía pedirá confirmar</option>
          </select>
        </div>
      </div>
      <div className="gst-modal-pie">
        <Button variante="contorno" onClick={onCerrar} disabled={enviando}>Cancelar</Button>
        <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </form>
  )
}

export default function FormularioTerminoModal({ abierto, titulo, ...resto }: Props) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={resto.onCerrar} ancho="560px">
      {abierto ? <Formulario {...resto} /> : null}
    </Modal>
  )
}
