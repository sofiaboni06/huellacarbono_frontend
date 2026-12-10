import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { DatosAzul, RegistroAzul, UnidadVolumenHidrico } from '../../../../types/hidricos'
import CampoHidrico from './CampoHidrico'
import './hidrica.css'

interface Props {
  initialValue?: RegistroAzul
  /** Si no hay edición, rellena el campo Actividad con la del proceso. */
  actividadPorDefecto?: string
  onSubmit: (datos: DatosAzul) => void
  onCancel?: () => void
}

type Valores = {
  actividad: string
  origenAgua: string
  volumenCaptado: string
  unidadVolumen: UnidadVolumenHidrico | ''
  evaporacion: string
  cantidadIncorporada: string
  volumenRetornado: string
  cuencaOrigen: string
  lugarDescarga: string
  fecha: string
}
type ClaveValor = keyof Valores

const VACIO: Valores = {
  actividad: '', origenAgua: '', volumenCaptado: '', unidadVolumen: 'm³', evaporacion: '',
  cantidadIncorporada: '', volumenRetornado: '', cuencaOrigen: '', lugarDescarga: '', fecha: '',
}
const NUMERICOS: ClaveValor[] = ['volumenCaptado', 'evaporacion', 'cantidadIncorporada', 'volumenRetornado']

export default function FormularioAzul({ initialValue, actividadPorDefecto = '', onSubmit, onCancel }: Props) {
  const [valores, setValores] = useState<Valores>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<ClaveValor, string>>>({})

  useEffect(() => {
    setValores(initialValue ? {
      actividad: initialValue.actividad, origenAgua: initialValue.origenAgua,
      volumenCaptado: String(initialValue.volumenCaptado), unidadVolumen: initialValue.unidadVolumen,
      evaporacion: String(initialValue.evaporacion), cantidadIncorporada: String(initialValue.cantidadIncorporada),
      volumenRetornado: String(initialValue.volumenRetornado), cuencaOrigen: initialValue.cuencaOrigen,
      lugarDescarga: initialValue.lugarDescarga, fecha: initialValue.fecha,
    } : { ...VACIO, actividad: actividadPorDefecto })
    setErrores({})
  }, [initialValue, actividadPorDefecto])

  function cambiar(campo: ClaveValor, valor: string) {
    setValores((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const fallos: Partial<Record<ClaveValor, string>> = {}
    for (const campo of ['actividad', 'origenAgua', 'cuencaOrigen', 'lugarDescarga'] as const) {
      if (!valores[campo].trim()) fallos[campo] = 'Completa este campo.'
    }
    if (!valores.fecha || Number.isNaN(Date.parse(valores.fecha))) fallos.fecha = 'Selecciona una fecha válida.'
    if (valores.unidadVolumen !== 'm³' && valores.unidadVolumen !== 'L') fallos.unidadVolumen = 'Selecciona una unidad válida.'
    for (const campo of NUMERICOS) {
      const texto = valores[campo]
      if (!texto.trim()) fallos[campo] = 'Este campo es obligatorio.'
      else if (!Number.isFinite(Number(texto))) fallos[campo] = 'Ingresa un valor numérico válido.'
      else if (Number(texto) < 0) fallos[campo] = 'El valor no puede ser negativo.'
    }
    setErrores(fallos)
    if (Object.keys(fallos).length) return
    onSubmit({
      tipo: 'azul', actividad: valores.actividad.trim(), origenAgua: valores.origenAgua.trim(),
      volumenCaptado: Number(valores.volumenCaptado), unidadVolumen: valores.unidadVolumen as UnidadVolumenHidrico,
      evaporacion: Number(valores.evaporacion), cantidadIncorporada: Number(valores.cantidadIncorporada),
      volumenRetornado: Number(valores.volumenRetornado), cuencaOrigen: valores.cuencaOrigen.trim(),
      lugarDescarga: valores.lugarDescarga.trim(), fecha: valores.fecha,
    })
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de agua azul" onSubmit={enviar} noValidate>
      <fieldset className="hidrica-seccion">
        <legend>Actividad y captación</legend>
        <div className="hidrica-campos">
          <CampoHidrico id="azul-actividad" etiqueta="Actividad" pista="Proceso donde se usa el agua. Ej.: Cultivo de café." ayuda="Debe coincidir con la actividad del proceso elegida arriba (ej. Cultivo de cafe)." error={errores.actividad}>
            <input id="azul-actividad" value={valores.actividad} onChange={(e) => cambiar('actividad', e.target.value)} aria-invalid={Boolean(errores.actividad)} />
          </CampoHidrico>
          <CampoHidrico id="azul-origen" etiqueta="Origen del agua" pista="Fuente de donde se capta. Ej.: Río, quebrada o pozo." ayuda="Fuente de donde se capta el agua." error={errores.origenAgua}>
            <input id="azul-origen" value={valores.origenAgua} onChange={(e) => cambiar('origenAgua', e.target.value)} aria-invalid={Boolean(errores.origenAgua)} />
          </CampoHidrico>
          <CampoHidrico id="azul-captado" etiqueta="Volumen captado" pista="Agua retirada de la fuente. Ej.: 650 m³." error={errores.volumenCaptado ?? errores.unidadVolumen}>
            <div className="hidrica-input-unidad">
              <input id="azul-captado" type="number" min="0" step="any" inputMode="decimal" value={valores.volumenCaptado} onChange={(e) => cambiar('volumenCaptado', e.target.value)} aria-invalid={Boolean(errores.volumenCaptado)} />
              <select aria-label="Unidad de volumen" value={valores.unidadVolumen} onChange={(e) => cambiar('unidadVolumen', e.target.value)} aria-invalid={Boolean(errores.unidadVolumen)}>
                <option value="m³">m³</option><option value="L">L</option>
              </select>
            </div>
          </CampoHidrico>
          <CampoHidrico id="azul-cuenca" etiqueta="Cuenca de origen" pista="Zona hidrográfica de la fuente. Ej.: Cuenca del Río Cauca." error={errores.cuencaOrigen}>
            <input id="azul-cuenca" value={valores.cuencaOrigen} onChange={(e) => cambiar('cuencaOrigen', e.target.value)} aria-invalid={Boolean(errores.cuencaOrigen)} />
          </CampoHidrico>
        </div>
      </fieldset>

      <fieldset className="hidrica-seccion">
        <legend>Destino y balance medido</legend>
        <p className="hidrica-ayuda-general">La unidad elegida para el volumen captado aplica también a evaporación, incorporación y retorno. Registra cada magnitud por separado; el formulario no calcula ni infiere el consumo.</p>
        <div className="hidrica-campos">
          <CampoHidrico id="azul-evaporacion" etiqueta="Evaporación" pista="Agua que se perdió en el aire. Ej.: 180 m³." error={errores.evaporacion}>
            <input id="azul-evaporacion" type="number" min="0" step="any" inputMode="decimal" value={valores.evaporacion} onChange={(e) => cambiar('evaporacion', e.target.value)} aria-invalid={Boolean(errores.evaporacion)} />
          </CampoHidrico>
          <CampoHidrico id="azul-incorporada" etiqueta="Cantidad incorporada al producto" pista="Agua que quedó dentro del producto. Ej.: 20 m³." error={errores.cantidadIncorporada}>
            <input id="azul-incorporada" type="number" min="0" step="any" inputMode="decimal" value={valores.cantidadIncorporada} onChange={(e) => cambiar('cantidadIncorporada', e.target.value)} aria-invalid={Boolean(errores.cantidadIncorporada)} />
          </CampoHidrico>
          <CampoHidrico id="azul-retornado" etiqueta="Volumen retornado" pista="Agua devuelta a la fuente. Ej.: 450 m³." error={errores.volumenRetornado}>
            <input id="azul-retornado" type="number" min="0" step="any" inputMode="decimal" value={valores.volumenRetornado} onChange={(e) => cambiar('volumenRetornado', e.target.value)} aria-invalid={Boolean(errores.volumenRetornado)} />
          </CampoHidrico>
          <CampoHidrico id="azul-descarga" etiqueta="Lugar de descarga" pista="Sitio donde retorna el agua. Ej.: Drenaje natural." error={errores.lugarDescarga}>
            <input id="azul-descarga" value={valores.lugarDescarga} onChange={(e) => cambiar('lugarDescarga', e.target.value)} aria-invalid={Boolean(errores.lugarDescarga)} />
          </CampoHidrico>
          <CampoHidrico id="azul-fecha" etiqueta="Fecha" pista="Día del registro. Ej.: 2026-12-01." error={errores.fecha}>
            <input id="azul-fecha" type="date" value={valores.fecha} onChange={(e) => cambiar('fecha', e.target.value)} aria-invalid={Boolean(errores.fecha)} />
          </CampoHidrico>
        </div>
      </fieldset>
      <div className="hidrica-acciones">
        {onCancel ? <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancel}>Cancelar edición</button> : null}
        <button type="submit" className="hidrica-boton hidrica-boton--primario">{initialValue ? 'Guardar cambios' : 'Agregar registro azul'}</button>
      </div>
    </form>
  )
}
