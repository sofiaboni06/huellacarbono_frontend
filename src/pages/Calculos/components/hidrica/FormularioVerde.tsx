import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { DatosVerde, RegistroVerde, UnidadAreaHidrica, UnidadRendimientoHidrico } from '../../../../types/hidricos'
import CampoHidrico from './CampoHidrico'
import './hidrica.css'

interface Props {
  initialValue?: RegistroVerde
  onSubmit: (datos: DatosVerde) => void
  onCancel?: () => void
}

type Valores = {
  cultivo: string
  areaCultivada: string
  unidadArea: UnidadAreaHidrica | ''
  et0: string
  kc: string
  precipitacionEfectiva: string
  evapotranspiracionVerde: string
  cicloProductivo: string
  rendimiento: string
  unidadRendimiento: UnidadRendimientoHidrico | ''
}

const VACIO: Valores = {
  cultivo: '', areaCultivada: '', unidadArea: 'ha', et0: '', kc: '',
  precipitacionEfectiva: '', evapotranspiracionVerde: '', cicloProductivo: '',
  rendimiento: '', unidadRendimiento: '',
}

const NUMERICOS: (keyof Pick<Valores, 'areaCultivada' | 'et0' | 'kc' | 'precipitacionEfectiva' | 'evapotranspiracionVerde' | 'rendimiento'>)[] = [
  'areaCultivada', 'et0', 'kc', 'precipitacionEfectiva', 'evapotranspiracionVerde',
]

export default function FormularioVerde({ initialValue, onSubmit, onCancel }: Props) {
  const [valores, setValores] = useState<Valores>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<keyof Valores, string>>>({})

  useEffect(() => {
    setValores(initialValue ? {
      cultivo: initialValue.cultivo,
      areaCultivada: String(initialValue.areaCultivada),
      unidadArea: initialValue.unidadArea,
      et0: String(initialValue.et0),
      kc: String(initialValue.kc),
      precipitacionEfectiva: String(initialValue.precipitacionEfectiva),
      evapotranspiracionVerde: String(initialValue.evapotranspiracionVerde),
      cicloProductivo: initialValue.cicloProductivo,
      rendimiento: initialValue.rendimiento === undefined ? '' : String(initialValue.rendimiento),
      unidadRendimiento: initialValue.unidadRendimiento ?? '',
    } : VACIO)
    setErrores({})
  }, [initialValue])

  function cambiar(campo: keyof Valores, valor: string) {
    setValores((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const fallos: Partial<Record<keyof Valores, string>> = {}
    if (!valores.cultivo.trim()) fallos.cultivo = 'Indica el cultivo.'
    if (!valores.cicloProductivo.trim()) fallos.cicloProductivo = 'Indica el ciclo productivo.'
    if (valores.unidadArea !== 'ha' && valores.unidadArea !== 'm²') fallos.unidadArea = 'Selecciona una unidad de área válida.'
    for (const campo of NUMERICOS) {
      const texto = valores[campo]
      if (!texto.trim()) fallos[campo] = 'Este campo es obligatorio.'
      else if (!Number.isFinite(Number(texto))) fallos[campo] = 'Ingresa un valor numérico válido.'
      else if (Number(texto) < 0) fallos[campo] = 'El valor no puede ser negativo.'
    }
    if (valores.rendimiento.trim()) {
      if (!Number.isFinite(Number(valores.rendimiento))) fallos.rendimiento = 'Ingresa un valor numérico válido.'
      else if (Number(valores.rendimiento) < 0) fallos.rendimiento = 'El valor no puede ser negativo.'
      if (valores.unidadRendimiento !== 'kg/ha' && valores.unidadRendimiento !== 't/ha') {
        fallos.unidadRendimiento = 'Selecciona la unidad del rendimiento.'
      }
    }
    setErrores(fallos)
    if (Object.keys(fallos).length) return

    onSubmit({
      tipo: 'verde', cultivo: valores.cultivo.trim(), areaCultivada: Number(valores.areaCultivada),
      unidadArea: valores.unidadArea as UnidadAreaHidrica, et0: Number(valores.et0), kc: Number(valores.kc),
      precipitacionEfectiva: Number(valores.precipitacionEfectiva),
      evapotranspiracionVerde: Number(valores.evapotranspiracionVerde),
      cicloProductivo: valores.cicloProductivo.trim(),
      ...(valores.rendimiento.trim() ? {
        rendimiento: Number(valores.rendimiento),
        unidadRendimiento: valores.unidadRendimiento as UnidadRendimientoHidrico,
      } : {}),
    })
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de agua verde" onSubmit={enviar} noValidate>
      <p className="hidrica-ayuda-general">Los valores de precipitación y evapotranspiración se registran en milímetros por ciclo productivo. No se calcula la huella en este formulario.</p>
      <div className="hidrica-campos">
        <CampoHidrico id="verde-cultivo" etiqueta="Cultivo" ayuda="Nombre de la planta o cosecha (ej. Café). Es distinto de la actividad del proceso de arriba." error={errores.cultivo}>
          <input id="verde-cultivo" value={valores.cultivo} onChange={(e) => cambiar('cultivo', e.target.value)} aria-invalid={Boolean(errores.cultivo)} placeholder="Cafe" />
        </CampoHidrico>
        <CampoHidrico id="verde-area" etiqueta="Área cultivada" ayuda="Área declarada para este ciclo." error={errores.areaCultivada}>
          <div className="hidrica-input-unidad">
            <input id="verde-area" type="number" min="0" step="any" inputMode="decimal" value={valores.areaCultivada} onChange={(e) => cambiar('areaCultivada', e.target.value)} aria-invalid={Boolean(errores.areaCultivada)} />
            <select aria-label="Unidad del área" value={valores.unidadArea} onChange={(e) => cambiar('unidadArea', e.target.value)}>
              <option value="ha">ha</option><option value="m²">m²</option>
            </select>
          </div>
        </CampoHidrico>
        <CampoHidrico id="verde-et0" etiqueta="ET0" ayuda="Evapotranspiración de referencia, en mm/ciclo." error={errores.et0}>
          <input id="verde-et0" type="number" min="0" step="any" inputMode="decimal" value={valores.et0} onChange={(e) => cambiar('et0', e.target.value)} aria-invalid={Boolean(errores.et0)} />
        </CampoHidrico>
        <CampoHidrico id="verde-kc" etiqueta="Kc" ayuda="Coeficiente del cultivo; no tiene unidad." error={errores.kc}>
          <input id="verde-kc" type="number" min="0" step="any" inputMode="decimal" value={valores.kc} onChange={(e) => cambiar('kc', e.target.value)} aria-invalid={Boolean(errores.kc)} />
        </CampoHidrico>
        <CampoHidrico id="verde-precipitacion" etiqueta="Precipitación efectiva" ayuda="mm por ciclo productivo." error={errores.precipitacionEfectiva}>
          <input id="verde-precipitacion" type="number" min="0" step="any" inputMode="decimal" value={valores.precipitacionEfectiva} onChange={(e) => cambiar('precipitacionEfectiva', e.target.value)} aria-invalid={Boolean(errores.precipitacionEfectiva)} />
        </CampoHidrico>
        <CampoHidrico id="verde-evapotranspiracion" etiqueta="Evapotranspiración verde" ayuda="mm por ciclo productivo." error={errores.evapotranspiracionVerde}>
          <input id="verde-evapotranspiracion" type="number" min="0" step="any" inputMode="decimal" value={valores.evapotranspiracionVerde} onChange={(e) => cambiar('evapotranspiracionVerde', e.target.value)} aria-invalid={Boolean(errores.evapotranspiracionVerde)} />
        </CampoHidrico>
        <CampoHidrico id="verde-ciclo" etiqueta="Ciclo productivo" ayuda="Por ejemplo, fecha o nombre del ciclo de cultivo." error={errores.cicloProductivo}>
          <input id="verde-ciclo" value={valores.cicloProductivo} onChange={(e) => cambiar('cicloProductivo', e.target.value)} aria-invalid={Boolean(errores.cicloProductivo)} />
        </CampoHidrico>
        <CampoHidrico id="verde-rendimiento" etiqueta="Rendimiento" obligatorio={false} ayuda="Opcional; si lo indicas, selecciona su unidad." error={errores.rendimiento}>
          <div className="hidrica-input-unidad">
            <input id="verde-rendimiento" type="number" min="0" step="any" inputMode="decimal" value={valores.rendimiento} onChange={(e) => cambiar('rendimiento', e.target.value)} aria-invalid={Boolean(errores.rendimiento)} />
            <select aria-label="Unidad del rendimiento" value={valores.unidadRendimiento} onChange={(e) => cambiar('unidadRendimiento', e.target.value)}>
              <option value="">Unidad</option><option value="kg/ha">kg/ha</option><option value="t/ha">t/ha</option>
            </select>
          </div>
          {errores.unidadRendimiento ? <small className="hidrica-error" role="alert">{errores.unidadRendimiento}</small> : null}
        </CampoHidrico>
      </div>
      <div className="hidrica-acciones">
        {onCancel ? <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancel}>Cancelar edición</button> : null}
        <button type="submit" className="hidrica-boton hidrica-boton--primario">{initialValue ? 'Guardar cambios' : 'Agregar registro verde'}</button>
      </div>
    </form>
  )
}
