import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { DatosGris, RegistroGris, UnidadVolumenHidrico, UnidadConcentracionHidrica } from '../../../../types/hidricos'
import type { ContaminanteHidrico, CriterioCalidadOpcion } from '../../../../types/hidricosCalculo'
import CampoHidrico from './CampoHidrico'
import './hidrica.css'

interface Props {
  initialValue?: RegistroGris
  actividadPorDefecto?: string
  /** Contaminantes activos del catálogo; sin ellos se ofrece la lista básica. */
  contaminantes?: ContaminanteHidrico[]
  /** Criterios de calidad vigentes del catálogo (Cmax/Cnat oficiales por receptor). */
  criterios?: CriterioCalidadOpcion[]
  onSubmit: (datos: DatosGris) => void
  onCancel?: () => void
}

const CONTAMINANTES_BASICOS = [
  'Demanda química de oxígeno',
  'Demanda bioquímica de oxígeno',
  'Sólidos suspendidos totales',
]

function unidadSoportada(simbolo: string | null): UnidadConcentracionHidrica | null {
  if (simbolo === 'mg/L') return 'mg/L'
  if (simbolo === 'µg/L' || simbolo === 'ug/L') return 'µg/L'
  return null
}

type Valores = {
  actividad: string
  cuerpoReceptor: string
  volumenVertimiento: string
  unidadVolumen: UnidadVolumenHidrico
  contaminante: string
  concentracion: string
  concentracionNatural: string
  criterioCalidadAmbiental: string
  unidadConcentracion: UnidadConcentracionHidrica
  fuenteDocumental: string
  soporteLaboratorio: File | null
  criterioCalidadId: string
}
type ClaveValor = keyof Valores

const VACIO: Valores = {
  actividad: '', cuerpoReceptor: '', volumenVertimiento: '', unidadVolumen: 'm³',
  contaminante: '', concentracion: '', concentracionNatural: '', criterioCalidadAmbiental: '',
  unidadConcentracion: 'mg/L', fuenteDocumental: '', soporteLaboratorio: null, criterioCalidadId: '',
}

export default function FormularioGris({
  initialValue, actividadPorDefecto = '', contaminantes = [], criterios = [], onSubmit, onCancel,
}: Props) {
  const [valores, setValores] = useState<Valores>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<ClaveValor, string>>>({})

  const nombresContaminantes = contaminantes.length
    ? contaminantes.map((c) => c.nombre)
    : CONTAMINANTES_BASICOS
  const criteriosDelContaminante = useMemo(() => {
    const contaminante = contaminantes.find((c) => c.nombre === valores.contaminante)
    if (!contaminante) return []
    return criterios.filter(
      (c) => c.contaminanteId === contaminante.id && unidadSoportada(c.unidadSimbolo),
    )
  }, [contaminantes, criterios, valores.contaminante])
  const desdeCatalogo = Boolean(valores.criterioCalidadId)

  useEffect(() => {
    setValores(initialValue ? {
      actividad: initialValue.actividad, cuerpoReceptor: initialValue.cuerpoReceptor,
      volumenVertimiento: String(initialValue.volumenVertimiento), unidadVolumen: initialValue.unidadVolumen,
      contaminante: initialValue.contaminante, concentracion: String(initialValue.concentracion),
      concentracionNatural: String(initialValue.concentracionNatural), criterioCalidadAmbiental: String(initialValue.criterioCalidadAmbiental),
      unidadConcentracion: initialValue.unidadConcentracion, fuenteDocumental: initialValue.fuenteDocumental,
      soporteLaboratorio: initialValue.soporteLaboratorio, criterioCalidadId: initialValue.criterioCalidadId ?? '',
    } : { ...VACIO, actividad: actividadPorDefecto })
    setErrores({})
  }, [initialValue, actividadPorDefecto])

  function cambiar(campo: ClaveValor, valor: any) {
    setValores((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  function cambiarContaminante(nombre: string) {
    setValores((actual) => ({ ...actual, contaminante: nombre, criterioCalidadId: '' }))
    setErrores((actual) => ({ ...actual, contaminante: undefined }))
  }

  function elegirCriterio(id: string) {
    const criterio = criteriosDelContaminante.find((c) => c.id === id)
    if (!criterio) {
      cambiar('criterioCalidadId', '')
      return
    }
    setValores((actual) => ({
      ...actual,
      criterioCalidadId: criterio.id,
      criterioCalidadAmbiental: String(criterio.concentracionMaxima),
      concentracionNatural: String(criterio.concentracionNatural),
      unidadConcentracion: unidadSoportada(criterio.unidadSimbolo) ?? actual.unidadConcentracion,
      fuenteDocumental: criterio.fuente,
      cuerpoReceptor: actual.cuerpoReceptor.trim() ? actual.cuerpoReceptor : criterio.cuerpoReceptor,
    }))
    setErrores((actual) => ({
      ...actual,
      criterioCalidadAmbiental: undefined,
      concentracionNatural: undefined,
      fuenteDocumental: undefined,
      cuerpoReceptor: undefined,
    }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const fallos: Partial<Record<ClaveValor, string>> = {}
    
    for (const campo of ['actividad', 'cuerpoReceptor', 'contaminante', 'fuenteDocumental'] as const) {
      if (!valores[campo].trim()) fallos[campo] = 'Completa este campo.'
    }
    for (const campo of ['volumenVertimiento', 'concentracion', 'concentracionNatural', 'criterioCalidadAmbiental'] as const) {
      if (!valores[campo].trim()) fallos[campo] = 'Este campo es obligatorio.'
      else if (!Number.isFinite(Number(valores[campo])) || Number(valores[campo]) < 0) fallos[campo] = 'Ingresa un valor válido.'
    }

    setErrores(fallos)
    if (Object.keys(fallos).length) return

    onSubmit({
      tipo: 'gris', actividad: valores.actividad.trim(), cuerpoReceptor: valores.cuerpoReceptor.trim(),
      volumenVertimiento: Number(valores.volumenVertimiento), unidadVolumen: valores.unidadVolumen,
      contaminante: valores.contaminante, concentracion: Number(valores.concentracion),
      concentracionNatural: Number(valores.concentracionNatural), criterioCalidadAmbiental: Number(valores.criterioCalidadAmbiental),
      unidadConcentracion: valores.unidadConcentracion, fuenteDocumental: valores.fuenteDocumental.trim(),
      soporteLaboratorio: valores.soporteLaboratorio, criterioCalidadId: valores.criterioCalidadId || null,
    })
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de agua gris" onSubmit={enviar} noValidate>
      <fieldset className="hidrica-seccion">
        <legend>Vertimiento y receptor</legend>
        <div className="hidrica-campos">
          <CampoHidrico id="gris-actividad" etiqueta="Actividad" pista="Proceso que genera el agua contaminada. Ej: Beneficio de café." ayuda="Debe coincidir con la actividad del proceso." error={errores.actividad}>
            <input id="gris-actividad" value={valores.actividad} onChange={(e) => cambiar('actividad', e.target.value)} aria-invalid={Boolean(errores.actividad)} />
          </CampoHidrico>
          
          <CampoHidrico id="gris-receptor" etiqueta="Cuerpo receptor" pista="Río, quebrada o cuerpo de agua que recibe el vertimiento." error={errores.cuerpoReceptor}>
            <input id="gris-receptor" value={valores.cuerpoReceptor} onChange={(e) => cambiar('cuerpoReceptor', e.target.value)} aria-invalid={Boolean(errores.cuerpoReceptor)} />
          </CampoHidrico>

          <CampoHidrico id="gris-volumen" etiqueta="Volumen de vertimiento" pista="Cantidad total de agua residual descargada." error={errores.volumenVertimiento}>
            <div className="hidrica-input-unidad">
              <input id="gris-volumen" type="number" min="0" step="any" value={valores.volumenVertimiento} onChange={(e) => cambiar('volumenVertimiento', e.target.value)} aria-invalid={Boolean(errores.volumenVertimiento)} />
              <select aria-label="Unidad de volumen" value={valores.unidadVolumen} onChange={(e) => cambiar('unidadVolumen', e.target.value)}>
                <option value="m³">m³</option>
                <option value="L">L</option>
              </select>
            </div>
          </CampoHidrico>

          <CampoHidrico id="gris-contaminante" etiqueta="Contaminante" pista="Sustancia presente en el agua sucia. Selecciónala del catálogo." error={errores.contaminante}>
            <select id="gris-contaminante" value={valores.contaminante} onChange={(e) => cambiarContaminante(e.target.value)} aria-invalid={Boolean(errores.contaminante)}>
              <option value="" disabled>Seleccione un contaminante</option>
              {nombresContaminantes.map((nombre) => (
                <option key={nombre} value={nombre}>{nombre}</option>
              ))}
            </select>
          </CampoHidrico>
        </div>
      </fieldset>

      <fieldset className="hidrica-seccion">
        <legend>Calidad del agua y evidencia</legend>
        <div className="hidrica-campos">
          {criteriosDelContaminante.length ? (
            <CampoHidrico id="gris-criterio-catalogo" etiqueta="Criterio oficial del receptor" obligatorio={false} pista="Límite cargado por el administrador en Catálogos. Al elegirlo se llenan Cmax, Cnat, unidad y fuente." ayuda="Elige «Ingresar manualmente» si tu receptor no aparece.">
              <select id="gris-criterio-catalogo" value={valores.criterioCalidadId} onChange={(e) => elegirCriterio(e.target.value)}>
                <option value="">Ingresar manualmente</option>
                {criteriosDelContaminante.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.cuerpoReceptor} · Cmax {c.concentracionMaxima} {c.unidadSimbolo} · {c.fuente}
                  </option>
                ))}
              </select>
            </CampoHidrico>
          ) : null}

          <CampoHidrico id="gris-concentracion" etiqueta="Concentración" pista="Nivel del contaminante en el agua que sale de tu proceso." error={errores.concentracion}>
            <input id="gris-concentracion" type="number" min="0" step="any" value={valores.concentracion} onChange={(e) => cambiar('concentracion', e.target.value)} aria-invalid={Boolean(errores.concentracion)} />
          </CampoHidrico>

          <CampoHidrico id="gris-concentracion-natural" etiqueta="Concentración natural" pista="Nivel del contaminante que ya tenía el cuerpo receptor antes de recibir tu agua." error={errores.concentracionNatural}>
            <input id="gris-concentracion-natural" type="number" min="0" step="any" value={valores.concentracionNatural} readOnly={desdeCatalogo} onChange={(e) => cambiar('concentracionNatural', e.target.value)} aria-invalid={Boolean(errores.concentracionNatural)} />
          </CampoHidrico>

          <CampoHidrico id="gris-criterio" etiqueta="Criterio de calidad ambiental" pista="Límite máximo permitido por la ley para ese cuerpo de agua." error={errores.criterioCalidadAmbiental}>
            <input id="gris-criterio" type="number" min="0" step="any" value={valores.criterioCalidadAmbiental} readOnly={desdeCatalogo} onChange={(e) => cambiar('criterioCalidadAmbiental', e.target.value)} aria-invalid={Boolean(errores.criterioCalidadAmbiental)} />
          </CampoHidrico>

          <CampoHidrico id="gris-unidad" etiqueta="Unidad de concentración" pista="Unidad de medida de las concentraciones. Usualmente mg/L.">
            <select id="gris-unidad" value={valores.unidadConcentracion} disabled={desdeCatalogo} onChange={(e) => cambiar('unidadConcentracion', e.target.value)}>
              <option value="mg/L">mg/L</option>
              <option value="µg/L">µg/L</option>
            </select>
          </CampoHidrico>

          <CampoHidrico id="gris-fuente" etiqueta="Fuente documental" pista="Norma, ley o estudio que respalda el criterio usado." error={errores.fuenteDocumental}>
            <input id="gris-fuente" value={valores.fuenteDocumental} readOnly={desdeCatalogo} onChange={(e) => cambiar('fuenteDocumental', e.target.value)} aria-invalid={Boolean(errores.fuenteDocumental)} />
          </CampoHidrico>

          <CampoHidrico id="gris-soporte" etiqueta="Soporte de laboratorio" obligatorio={false} pista="Archivo PDF o imagen con los resultados del análisis (opcional)." ayuda="Opcional para guardar como pendiente; adjunta PDF, PNG o JPG para dejar evidencia.">
            <input type="file" id="gris-soporte" accept=".pdf,image/png,image/jpeg" onChange={(e) => cambiar('soporteLaboratorio', e.target.files?.[0] || null)} />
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