import type { ReactNode } from 'react'
import { Info } from 'lucide-react'

interface Props {
  id: string
  etiqueta: string
  /** Texto breve que explica qué dato escribir. Se muestra al pasar el cursor o enfocar el icono. */
  pista?: string
  ayuda?: string
  error?: string
  obligatorio?: boolean
  children: ReactNode
}

export default function CampoHidrico({
  id,
  etiqueta,
  pista,
  ayuda,
  error,
  obligatorio = true,
  children,
}: Props) {
  const idAyuda = ayuda ? `${id}-ayuda` : undefined
  const idError = error ? `${id}-error` : undefined
  const mostrarPista = Boolean(pista && obligatorio)

  return (
    <div className="hidrica-campo">
      <div className="hidrica-campo__cabecera">
        <label htmlFor={id}>
          {etiqueta}{' '}
          {obligatorio ? (
            <span className="hidrica-campo__obligatorio" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {mostrarPista ? (
          <span className="hidrica-campo__pista">
            <button
              type="button"
              className="hidrica-campo__pista-boton"
              aria-label="Ver ayuda"
              aria-describedby={`${id}-pista`}
            >
              <Info size={13} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <span id={`${id}-pista`} className="hidrica-campo__pista-globo" role="tooltip">
              <strong>{etiqueta}</strong>
              {pista}
            </span>
          </span>
        ) : null}
      </div>
      {children}
      {ayuda ? <small id={idAyuda}>{ayuda}</small> : null}
      {error ? (
        <small id={idError} className="hidrica-error" role="alert">
          {error}
        </small>
      ) : null}
    </div>
  )
}
