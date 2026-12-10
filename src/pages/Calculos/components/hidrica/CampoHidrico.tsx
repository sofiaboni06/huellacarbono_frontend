import type { ReactNode } from 'react'

interface Props {
  id: string
  etiqueta: string
  ayuda?: string
  error?: string
  obligatorio?: boolean
  children: ReactNode
}

export default function CampoHidrico({ id, etiqueta, ayuda, error, obligatorio = true, children }: Props) {
  const idAyuda = ayuda ? `${id}-ayuda` : undefined
  const idError = error ? `${id}-error` : undefined
  return (
    <div className="hidrica-campo">
      <label htmlFor={id}>
        {etiqueta} {obligatorio ? <span aria-hidden="true">*</span> : null}
      </label>
      {children}
      {ayuda ? <small id={idAyuda}>{ayuda}</small> : null}
      {error ? <small id={idError} className="hidrica-error" role="alert">{error}</small> : null}
    </div>
  )
}
