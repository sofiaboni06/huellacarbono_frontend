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
  unidadArea: UnidadAreaHidrica
  et0: string
  kc: string
  precipitacionEfectiva: string
  evapotranspiracionVerde: string
  cicloProductivo: string
  rendimiento: string
  unidadRendimiento: UnidadRendimientoHidrico
}
type ClaveValor = keyof Valores

const VACIO: Valores = {
  cultivo: '', areaCultivada: '', unidadArea: 'ha', et0: '', kc: '',
  precipitacionEfectiva: '', evapotranspiracionVerde: '', cicloProductivo: '', rendimiento: '', unidadRendimiento: 'kg/ha',
}

export default function FormularioVerde({ initialValue, onSubmit, onCancel }: Props) {
  const [valores, setValores] = useState<Valores>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<ClaveValor, string>>>({})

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
      rendimiento: String(initialValue.rendimiento || ''),
      unidadRendimiento: initialValue.unidadRendimiento || 'kg/ha',
    } : VACIO)
    setErrores({})
  }, [initialValue])

  function cambiar(campo: ClaveValor, valor: string) {
    setValores((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const fallos: Partial<Record<ClaveValor, string>> = {}
    
    for (const campo of ['cultivo', 'cicloProductivo'] as const) {
      if (!valores[campo].trim()) fallos[campo] = 'Completa este campo.'
    }
    for (const campo of ['areaCultivada', 'et0', 'kc', 'precipitacionEfectiva', 'evapotranspiracionVerde'] as const) {
      if (!valores[campo].trim()) fallos[campo] = 'Este campo es obligatorio.'
      else if (!Number.isFinite(Number(valores[campo])) || Number(valores[campo]) < 0) fallos[campo] = 'Ingresa un valor válido.'
    }

    setErrores(fallos)
    if (Object.keys(fallos).length) return

    onSubmit({
      tipo: 'verde',
      cultivo: valores.cultivo.trim(),
      areaCultivada: Number(valores.areaCultivada),
      unidadArea: valores.unidadArea,
      et0: Number(valores.et0),
      kc: Number(valores.kc),
      precipitacionEfectiva: Number(valores.precipitacionEfectiva),
      evapotranspiracionVerde: Number(valores.evapotranspiracionVerde),
      cicloProductivo: valores.cicloProductivo.trim(),
      rendimiento: valores.rendimiento ? Number(valores.rendimiento) : undefined,
      unidadRendimiento: valores.rendimiento ? valores.unidadRendimiento : undefined,
    })
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de agua verde" onSubmit={enviar} noValidate>
      <div className="hidrica-campos">
        <CampoHidrico id="verde-cultivo" etiqueta="Cultivo" pista="Nombre de la planta o producto agrícola. Ej: Café, maíz, arroz." ayuda="Nombre de la planta a cosechar (ej. Café)." error={errores.cultivo}>
          <input id="verde-cultivo" value={valores.cultivo} onChange={(e) => cambiar('cultivo', e.target.value)} aria-invalid={Boolean(errores.cultivo)} />
        </CampoHidrico>
        
        <CampoHidrico id="verde-area" etiqueta="Área cultivada" pista="Extensión de tierra sembrada." ayuda="Área declarada para este ciclo." error={errores.areaCultivada}>
          <div className="hidrica-input-unidad">
            <input id="verde-area" type="number" min="0" step="any" value={valores.areaCultivada} onChange={(e) => cambiar('areaCultivada', e.target.value)} aria-invalid={Boolean(errores.areaCultivada)} />
            <select aria-label="Unidad de área" value={valores.unidadArea} onChange={(e) => cambiar('unidadArea', e.target.value)}>
              <option value="ha">ha</option>
              <option value="m²">m²</option>
            </select>
          </div>
        </CampoHidrico>

        <CampoHidrico id="verde-et0" etiqueta="ET0" pista="Evapotranspiración de referencia del clima, en milímetros (mm)." ayuda="Evapotranspiración de referencia, en mm/ciclo." error={errores.et0}>
          <input id="verde-et0" type="number" min="0" step="any" value={valores.et0} onChange={(e) => cambiar('et0', e.target.value)} aria-invalid={Boolean(errores.et0)} />
        </CampoHidrico>

        <CampoHidrico id="verde-kc" etiqueta="Kc" pista="Coeficiente técnico del cultivo según su etapa de crecimiento." ayuda="Coeficiente del cultivo, no tiene unidad." error={errores.kc}>
          <input id="verde-kc" type="number" min="0" step="0.01" value={valores.kc} onChange={(e) => cambiar('kc', e.target.value)} aria-invalid={Boolean(errores.kc)} />
        </CampoHidrico>

        <CampoHidrico id="verde-precipitacion" etiqueta="Precipitación efectiva" pista="Lluvia que realmente queda en el suelo para la planta, en milímetros (mm)." ayuda="mm por ciclo productivo." error={errores.precipitacionEfectiva}>
          <input id="verde-precipitacion" type="number" min="0" step="any" value={valores.precipitacionEfectiva} onChange={(e) => cambiar('precipitacionEfectiva', e.target.value)} aria-invalid={Boolean(errores.precipitacionEfectiva)} />
        </CampoHidrico>

        <CampoHidrico id="verde-et-verde" etiqueta="Evapotranspiración verde" pista="Agua de lluvia que la planta consume y devuelve al aire, en milímetros (mm)." ayuda="mm por ciclo productivo." error={errores.evapotranspiracionVerde}>
          <input id="verde-et-verde" type="number" min="0" step="any" value={valores.evapotranspiracionVerde} onChange={(e) => cambiar('evapotranspiracionVerde', e.target.value)} aria-invalid={Boolean(errores.evapotranspiracionVerde)} />
        </CampoHidrico>

        <CampoHidrico id="verde-ciclo" etiqueta="Ciclo productivo" pista="Nombre o período del ciclo del cultivo. Ej: Anual 2026, Cosecha 1." ayuda="Por ejemplo, fecha o nombre del ciclo de cultivo." error={errores.cicloProductivo}>
          <input id="verde-ciclo" value={valores.cicloProductivo} onChange={(e) => cambiar('cicloProductivo', e.target.value)} aria-invalid={Boolean(errores.cicloProductivo)} />
        </CampoHidrico>

        <CampoHidrico id="verde-rendimiento" etiqueta="Rendimiento" obligatorio={false} pista="Cantidad de producto obtenida en ese ciclo. Selecciona la unidad." ayuda="Opcional; si lo indicas, selecciona su unidad." error={errores.rendimiento}>
          <div className="hidrica-input-unidad">
            <input id="verde-rendimiento" type="number" min="0" step="any" value={valores.rendimiento} onChange={(e) => cambiar('rendimiento', e.target.value)} />
            <select aria-label="Unidad de rendimiento" value={valores.unidadRendimiento} onChange={(e) => cambiar('unidadRendimiento', e.target.value)}>
              <option value="kg/ha">kg/ha</option>
              <option value="t/ha">t/ha</option>
            </select>
          </div>
        </CampoHidrico>
      </div>

      <div className="hidrica-acciones">
        {onCancel ? <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancel}>Cancelar edición</button> : null}
        <button type="submit" className="hidrica-boton hidrica-boton--primario">{initialValue ? 'Guardar cambios' : 'Agregar registro verde'}</button>
      </div>
    </form>
  )
}