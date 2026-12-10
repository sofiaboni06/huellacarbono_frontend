import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { DatosGris, RegistroGris, UnidadConcentracionHidrica, UnidadVolumenHidrico } from '../../../../types/hidricos'
import CampoHidrico from './CampoHidrico'
import './hidrica.css'

interface Props {
  initialValue?: RegistroGris
  /** Si no hay edición, rellena el campo Actividad con la del proceso. */
  actividadPorDefecto?: string
  onSubmit: (datos: DatosGris) => void
  onCancel?: () => void
}

type Valores = {
  actividad: string
  cuerpoReceptor: string
  volumenVertimiento: string
  unidadVolumen: UnidadVolumenHidrico | ''
  contaminante: string
  concentracion: string
  concentracionNatural: string
  criterioCalidadAmbiental: string
  unidadConcentracion: UnidadConcentracionHidrica | ''
  fuenteDocumental: string
}
type Clave = keyof Valores | 'soporteLaboratorio'

const VACIO: Valores = {
  actividad: '', cuerpoReceptor: '', volumenVertimiento: '', unidadVolumen: 'm³', contaminante: '',
  concentracion: '', concentracionNatural: '', criterioCalidadAmbiental: '',
  unidadConcentracion: 'mg/L', fuenteDocumental: '',
}
const ARCHIVOS_ACEPTADOS = ['application/pdf', 'image/jpeg', 'image/png']

export default function FormularioGris({ initialValue, actividadPorDefecto = '', onSubmit, onCancel }: Props) {
  const [valores, setValores] = useState<Valores>(VACIO)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [errores, setErrores] = useState<Partial<Record<Clave, string>>>({})

  useEffect(() => {
    setValores(initialValue ? {
      actividad: initialValue.actividad, cuerpoReceptor: initialValue.cuerpoReceptor,
      volumenVertimiento: String(initialValue.volumenVertimiento), unidadVolumen: initialValue.unidadVolumen,
      contaminante: initialValue.contaminante, concentracion: String(initialValue.concentracion),
      concentracionNatural: String(initialValue.concentracionNatural),
      criterioCalidadAmbiental: String(initialValue.criterioCalidadAmbiental),
      unidadConcentracion: initialValue.unidadConcentracion, fuenteDocumental: initialValue.fuenteDocumental,
    } : { ...VACIO, actividad: actividadPorDefecto })
    setArchivo(initialValue?.soporteLaboratorio ?? null)
    setErrores({})
  }, [initialValue, actividadPorDefecto])

  function cambiar(campo: keyof Valores, valor: string) {
    setValores((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const fallos: Partial<Record<Clave, string>> = {}
    for (const campo of ['actividad', 'cuerpoReceptor', 'contaminante', 'fuenteDocumental'] as const) {
      if (!valores[campo].trim()) fallos[campo] = 'Completa este campo.'
    }
    const numericos = ['volumenVertimiento', 'concentracion', 'concentracionNatural', 'criterioCalidadAmbiental'] as const
    for (const campo of numericos) {
      const texto = valores[campo]
      if (!texto.trim()) fallos[campo] = 'Este campo es obligatorio.'
      else if (!Number.isFinite(Number(texto))) fallos[campo] = 'Ingresa un valor numérico válido.'
      else if (Number(texto) < 0) fallos[campo] = 'El valor no puede ser negativo.'
    }
    if (valores.unidadVolumen !== 'm³' && valores.unidadVolumen !== 'L') fallos.unidadVolumen = 'Selecciona una unidad válida.'
    if (valores.unidadConcentracion !== 'mg/L' && valores.unidadConcentracion !== 'µg/L') fallos.unidadConcentracion = 'Selecciona una unidad válida.'
    if (archivo && !ARCHIVOS_ACEPTADOS.includes(archivo.type)) fallos.soporteLaboratorio = 'Adjunta un PDF o una imagen PNG/JPG.'

    setErrores(fallos)
    if (Object.keys(fallos).length) return
    onSubmit({
      tipo: 'gris', actividad: valores.actividad.trim(), cuerpoReceptor: valores.cuerpoReceptor.trim(),
      volumenVertimiento: Number(valores.volumenVertimiento), unidadVolumen: valores.unidadVolumen as UnidadVolumenHidrico,
      contaminante: valores.contaminante.trim(), concentracion: Number(valores.concentracion),
      concentracionNatural: Number(valores.concentracionNatural),
      criterioCalidadAmbiental: Number(valores.criterioCalidadAmbiental),
      unidadConcentracion: valores.unidadConcentracion as UnidadConcentracionHidrica,
      fuenteDocumental: valores.fuenteDocumental.trim(), soporteLaboratorio: archivo,
    })
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de agua gris" onSubmit={enviar} noValidate>
      <p className="hidrica-ayuda-general">El volumen, las concentraciones, el criterio y la fuente documental son obligatorios. El soporte de laboratorio completa la evidencia; si no está disponible, el registro queda pendiente.</p>
      <fieldset className="hidrica-seccion">
        <legend>Vertimiento y receptor</legend>
        <div className="hidrica-campos">
          <CampoHidrico id="gris-actividad" etiqueta="Actividad" ayuda="Debe coincidir con la actividad del proceso elegida arriba (ej. Cultivo de cafe)." error={errores.actividad}>
            <input id="gris-actividad" value={valores.actividad} onChange={(e) => cambiar('actividad', e.target.value)} aria-invalid={Boolean(errores.actividad)} />
          </CampoHidrico>
          <CampoHidrico id="gris-receptor" etiqueta="Cuerpo receptor" error={errores.cuerpoReceptor}>
            <input id="gris-receptor" value={valores.cuerpoReceptor} onChange={(e) => cambiar('cuerpoReceptor', e.target.value)} aria-invalid={Boolean(errores.cuerpoReceptor)} />
          </CampoHidrico>
          <CampoHidrico id="gris-volumen" etiqueta="Volumen de vertimiento" error={errores.volumenVertimiento}>
            <div className="hidrica-input-unidad">
              <input id="gris-volumen" type="number" min="0" step="any" inputMode="decimal" value={valores.volumenVertimiento} onChange={(e) => cambiar('volumenVertimiento', e.target.value)} aria-invalid={Boolean(errores.volumenVertimiento)} />
              <select aria-label="Unidad del volumen" value={valores.unidadVolumen} onChange={(e) => cambiar('unidadVolumen', e.target.value)}>
                <option value="m³">m³</option><option value="L">L</option>
              </select>
            </div>
          </CampoHidrico>
          <CampoHidrico id="gris-contaminante" etiqueta="Contaminante" error={errores.contaminante}>
            <input id="gris-contaminante" value={valores.contaminante} onChange={(e) => cambiar('contaminante', e.target.value)} aria-invalid={Boolean(errores.contaminante)} />
          </CampoHidrico>
        </div>
      </fieldset>
      <fieldset className="hidrica-seccion">
        <legend>Calidad del agua y evidencia</legend>
        <div className="hidrica-campos">
          <CampoHidrico id="gris-concentracion" etiqueta="Concentración" error={errores.concentracion}>
            <input id="gris-concentracion" type="number" min="0" step="any" inputMode="decimal" value={valores.concentracion} onChange={(e) => cambiar('concentracion', e.target.value)} aria-invalid={Boolean(errores.concentracion)} />
          </CampoHidrico>
          <CampoHidrico id="gris-concentracion-natural" etiqueta="Concentración natural" error={errores.concentracionNatural}>
            <input id="gris-concentracion-natural" type="number" min="0" step="any" inputMode="decimal" value={valores.concentracionNatural} onChange={(e) => cambiar('concentracionNatural', e.target.value)} aria-invalid={Boolean(errores.concentracionNatural)} />
          </CampoHidrico>
          <CampoHidrico id="gris-criterio" etiqueta="Criterio de calidad ambiental" error={errores.criterioCalidadAmbiental}>
            <input id="gris-criterio" type="number" min="0" step="any" inputMode="decimal" value={valores.criterioCalidadAmbiental} onChange={(e) => cambiar('criterioCalidadAmbiental', e.target.value)} aria-invalid={Boolean(errores.criterioCalidadAmbiental)} />
          </CampoHidrico>
          <CampoHidrico id="gris-unidad-concentracion" etiqueta="Unidad de concentración" error={errores.unidadConcentracion}>
            <select id="gris-unidad-concentracion" value={valores.unidadConcentracion} onChange={(e) => cambiar('unidadConcentracion', e.target.value)} aria-invalid={Boolean(errores.unidadConcentracion)}>
              <option value="mg/L">mg/L</option><option value="µg/L">µg/L</option>
            </select>
          </CampoHidrico>
          <CampoHidrico id="gris-fuente" etiqueta="Fuente documental" ayuda="Referencia, título o URL de la fuente consultada." error={errores.fuenteDocumental}>
            <input id="gris-fuente" value={valores.fuenteDocumental} onChange={(e) => cambiar('fuenteDocumental', e.target.value)} aria-invalid={Boolean(errores.fuenteDocumental)} />
          </CampoHidrico>
          <CampoHidrico id="gris-soporte" etiqueta="Soporte de laboratorio" obligatorio={false} ayuda="Opcional para guardar como pendiente; adjunta PDF, PNG o JPG para dejar evidencia." error={errores.soporteLaboratorio}>
            <input id="gris-soporte" type="file" accept="application/pdf,image/png,image/jpeg" onChange={(e) => {
              const seleccionado = e.target.files?.[0] ?? null
              setArchivo(seleccionado)
              setErrores((actual) => ({ ...actual, soporteLaboratorio: undefined }))
            }} aria-invalid={Boolean(errores.soporteLaboratorio)} />
            {archivo ? <small className="hidrica-archivo">Archivo seleccionado: {archivo.name}</small> : null}
          </CampoHidrico>
        </div>
      </fieldset>
      <div className="hidrica-acciones">
        {onCancel ? <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancel}>Cancelar edición</button> : null}
        <button type="submit" className="hidrica-boton hidrica-boton--primario">{initialValue ? 'Guardar cambios' : 'Agregar registro gris'}</button>
      </div>
    </form>
  )
}
