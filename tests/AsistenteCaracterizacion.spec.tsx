import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import Bienvenida from '../src/pages/Asistente/components/Bienvenida'
import Conversacion from '../src/pages/Asistente/components/Conversacion'
import Diagnostico from '../src/pages/Asistente/components/Diagnostico'
import { useAsistente } from '../src/pages/Asistente/useAsistente'

/**
 * Recorrido real del asistente en jsdom: elegir entidad → describir con texto
 * libre → diagnóstico → confirmar. Usa el motor y el repositorio de verdad.
 */
function Recorrido() {
  const estado = useAsistente()
  if (!estado.actual) {
    return (
      <Bienvenida
        borradores={estado.borradores}
        onElegir={estado.iniciar}
        onContinuar={estado.continuar}
        onEliminar={estado.eliminar}
      />
    )
  }
  return estado.actual.paso === 'conversacion' ? <Conversacion estado={estado} /> : <Diagnostico estado={estado} />
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal(
    'matchMedia',
    (consulta: string) => ({
      matches: true,
      media: consulta,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Asistente de caracterización', () => {
  it('lleva de la bienvenida al diagnóstico y permite confirmar las fuentes', async () => {
    render(<Recorrido />)

    fireEvent.click(screen.getByRole('radio', { name: /Mi empresa/ }))
    const descripcion = await screen.findByLabelText('Descripción libre de la actividad')

    fireEvent.change(descripcion, {
      target: { value: 'Fabricamos muebles con maquinaria eléctrica y camiones propios para repartir.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Interpretar mi descripción/ }))

    await screen.findByRole('radiogroup')
    expect(screen.getByText('Lo que entiendo hasta ahora')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Terminar y ver diagnóstico/ }))
    await screen.findByText('Este es el panorama de tu empresa')

    const aceptar = screen.getByRole('button', { name: /Aceptar y preparar inventario/ }) as HTMLButtonElement
    expect(aceptar.disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Confirmar todas las sugeridas/ }))
    await waitFor(() => expect(aceptar.disabled).toBe(false))
    expect(screen.getByText(/Confirmadas por ti/)).toBeTruthy()
  })

  it('guarda la caracterización y ofrece continuarla', async () => {
    const primera = render(<Recorrido />)
    fireEvent.click(screen.getByRole('radio', { name: /Mi hogar/ }))
    await screen.findByLabelText('Descripción libre de la actividad')
    primera.unmount()

    render(<Recorrido />)
    expect(await screen.findByText('Continúa donde lo dejaste')).toBeTruthy()
  })
})
