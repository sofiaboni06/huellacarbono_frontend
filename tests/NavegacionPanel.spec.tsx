import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MarcoAplicacion } from '../src/components/layout/PlantillaVista'
import LandingNav from '../src/pages/Landing/components/LandingNav'
import { NotificacionesProvider } from '../src/context/NotificacionesContext'

const contexto = vi.hoisted(() => ({ rol: 'OPERADOR', permisos: [] as string[], hojasVisibles: false }))
vi.mock('../src/context/PerfilContext', () => ({
  usePerfil: () => ({
    ...contexto,
    perfil: { nombre: 'Alex', apellidos: 'Rojas' },
    puede: (codigo: string) => contexto.permisos.includes(codigo),
  }),
}))
vi.mock('../src/context/PreferenciasContext', () => ({
  usePreferencias: () => ({ tema: 'claro', hojasVisibles: contexto.hojasVisibles, animacionesActivas: false }),
}))

function mostrar(ruta = '/inicio', permisos = ['calculo_hidrico.ver', 'meta_hidrica.ver'], rol = 'OPERADOR') {
  contexto.rol = rol
  contexto.permisos = permisos
  return render(<MemoryRouter initialEntries={[ruta]}>
    <NotificacionesProvider><MarcoAplicacion /></NotificacionesProvider>
  </MemoryRouter>)
}

function abrirCajon() {
  fireEvent.click(screen.getByRole('button', { name: 'Abrir menú lateral' }))
  return within(screen.getByRole('dialog', { name: 'Menú lateral' }))
}

function simularEscritorio(inicial: boolean) {
  const media = Object.assign(new EventTarget(), { matches: inicial })
  vi.stubGlobal('matchMedia', () => media)
  return (ancho: boolean) => act(() => {
    media.matches = ancho
    media.dispatchEvent(new Event('change'))
  })
}

beforeEach(() => { contexto.hojasVisibles = false; simularEscritorio(true) })

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Navegación del panel', () => {
  it.each([true, false])('mantiene el circuito decorativo y respeta hojas visibles = %s', (visibles) => {
    contexto.hojasVisibles = visibles
    mostrar()
    const rama = screen.getByRole('banner').querySelector('.sigeca-rama')
    expect(rama?.getAttribute('aria-hidden')).toBe('true')
    expect(rama?.querySelectorAll('g').length).toBe(visibles ? 2 : 1)
  })

  it('en escritorio todos los destinos quedan en el lateral y la cabecera identifica a ambas instituciones', () => {
    mostrar('/inicio', ['calculo_carbono.ver', 'calculo_hidrico.ver', 'organizacion.ver'])
    const lateral = within(screen.getByRole('complementary', { name: 'Menú lateral' }))
    const cabecera = within(screen.getByRole('banner'))
    expect(cabecera.queryByText('SIGECA')).toBeNull()
    expect(cabecera.getByRole('group', { name: 'Ubicación actual' }).textContent).toBe('Mi espacioInicio')
    expect(lateral.getByRole('link', { name: 'SIGECA, ir al inicio' })).toBeTruthy()
    expect(cabecera.getByRole('img', { name: 'SENA' })).toBeTruthy()
    expect(cabecera.getByRole('img', { name: 'Fábrica de Software CTPI' })).toBeTruthy()
    expect(cabecera.queryByRole('navigation')).toBeNull()
    expect(cabecera.getByRole('combobox', { name: 'Buscar sección…' })).toBeTruthy()
    expect(cabecera.getByRole('button', { name: 'Menú de perfil de Alex Rojas' })).toBeTruthy()
    expect(lateral.queryByRole('combobox')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Abrir menú lateral' })).toBeNull()
    expect(lateral.getByRole('link', { name: 'Inicio' }).getAttribute('aria-current')).toBe('page')
    fireEvent.click(lateral.getByRole('button', { name: 'Calculadora' }))
    expect(lateral.getByRole('button', { name: 'Huella de carbono' })).toBeTruthy()
    expect(lateral.getByRole('button', { name: 'Huella hídrica' })).toBeTruthy()
    fireEvent.click(lateral.getByRole('button', { name: 'Gestión' }))
    expect(lateral.getByRole('link', { name: 'Empresas' }).getAttribute('href')).toBe('/gestion/organizaciones')
    const nav = within(lateral.getByRole('navigation', { name: 'Accesos rápidos' }))
    fireEvent.click(nav.getByRole('button', { name: 'Reportes' }))
    expect(nav.getByRole('link', { name: 'Reportes de carbono' }).getAttribute('href')).toBe('/reportes')
    fireEvent.click(nav.getByRole('link', { name: 'Reportes hídricos' }))
    expect(nav.queryByRole('group', { name: 'Reportes' })).toBeNull()
    fireEvent.click(nav.getByRole('button', { name: 'Accesos rápidos' }))
    fireEvent.click(nav.getByRole('button', { name: 'Reportes' }))
    expect(nav.getByRole('link', { name: 'Reportes hídricos' }).getAttribute('aria-current')).toBe('page')
  })

  it('elige entre procedimientos con dos permisos y cierra el selector con Escape', () => {
    mostrar('/inicio', ['calculo_carbono.crear', 'calculo_hidrico.crear'])
    const cta = screen.getByRole('button', { name: 'Calcular Huella' })
    fireEvent.click(cta)
    const opciones = within(screen.getByRole('group', { name: 'Calcular Huella' }))
    expect(opciones.getByRole('link', { name: 'Huella Hídrica' }).getAttribute('href')).toBe('/calculos?tipo=hidrica')
    const carbono = opciones.getByRole('link', { name: 'Huella de Carbono' })
    carbono.focus()
    fireEvent.keyDown(carbono, { key: 'Escape' })
    expect(document.activeElement).toBe(cta)
    expect(cta.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('link', { name: 'Reportes' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Reportes' })).toBeNull()
  })

  it.each([
    ['calculo_carbono.ver', '/calculos?tipo=carbono', '/reportes'],
    ['calculo_hidrico.ver', '/calculos?tipo=hidrica', '/calculos?tipo=hidrica-reportes'],
  ])('con solo %s enlaza a su calculadora y a sus reportes directamente', (permiso, ruta, reporte) => {
    mostrar('/inicio', [permiso])
    expect(screen.getByRole('link', { name: 'Calcular Huella' }).getAttribute('href')).toBe(ruta)
    expect(screen.getByRole('link', { name: 'Reportes' }).getAttribute('href')).toBe(reporte)
    expect(screen.queryByRole('link', { name: 'Empresas' })).toBeNull()
  })

  it('muestra una familia a la vez sin mezclar los reportes de agua y carbono', () => {
    mostrar('/calculos?tipo=hidrica', ['calculo_carbono.ver', 'calculo_hidrico.ver'])
    const nav = within(screen.getByRole('navigation', { name: 'Módulos' }))
    expect(nav.getByRole('link', { name: 'Reportes' }).getAttribute('href')).toBe('/calculos?tipo=hidrica-reportes')
    fireEvent.click(nav.getByRole('button', { name: 'Huella de carbono' }))
    expect(nav.getByRole('link', { name: 'Reportes' }).getAttribute('href')).toBe('/reportes')
    expect(nav.getByRole('button', { name: 'Huella hídrica' }).getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(nav.getByRole('link', { name: 'Reportes' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('group', { name: 'Ubicación actual' }).textContent).toBe('Huella de carbonoReportes')
  })

  it('abre la rama hídrica al entrar por enlace directo y conserva la selección al navegar', () => {
    simularEscritorio(false)
    mostrar('/calculos?tipo=hidrica-historico')
    abrirCajon()
    const nav = within(screen.getByRole('navigation', { name: 'Módulos' }))
    expect(nav.getByRole('button', { name: 'Calculadora' }).getAttribute('aria-expanded')).toBe('true')
    expect(nav.getByRole('button', { name: 'Huella hídrica' }).getAttribute('aria-expanded')).toBe('true')
    expect(nav.queryByRole('button', { name: 'Huella de carbono' })).toBeNull()
    expect(nav.getByRole('link', { name: 'Histórico' }).getAttribute('aria-current')).toBe('page')
    fireEvent.click(nav.getByRole('link', { name: 'Metas y alertas' }))
    expect(abrirCajon().getByRole('link', { name: 'Metas y alertas' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('group', { name: 'Ubicación actual' }).textContent).toBe('Huella hídricaMetas y alertas')
  })

  it('permite buscar sin tildes y abrir el resultado seleccionado con el teclado', () => {
    mostrar()
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const campo = screen.getByRole('combobox')
    expect(document.activeElement).toBe(campo)
    fireEvent.change(campo, { target: { value: 'hidric' } })
    expect(screen.getByRole('option', { selected: true }).textContent).toBe('Calculadora hídrica')
    fireEvent.keyDown(campo, { key: 'ArrowDown' })
    expect(screen.getByRole('option', { selected: true }).textContent).toBe('Histórico hídrico')
    fireEvent.keyDown(campo, { key: 'Enter' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('link', { name: 'Histórico' }).getAttribute('aria-current')).toBe('page')
  })

  it('mantiene los catálogos y oculta los destinos operativos al administrador', () => {
    mostrar('/inicio', ['calculo_hidrico.ver', 'meta_hidrica.ver', 'parametro_hidrico.ver', 'usuario.ver'], 'ADMINISTRADOR')
    expect(screen.queryByRole('link', { name: 'Calcular Huella' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Huella Hídrica' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Calculadora' })).toBeNull()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'histórico' } })
    expect(screen.queryByRole('option', { name: 'Histórico hídrico' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Catálogos' }))
    expect(screen.getByRole('link', { name: 'Criterios de agua gris' }).getAttribute('href'))
      .toBe('/gestion/catalogos?seccion=criterios-calidad')
    fireEvent.click(screen.getByRole('button', { name: 'Gestión' }))
    expect(screen.getByRole('link', { name: 'Usuarios' }).getAttribute('href')).toBe('/gestion/usuarios')
  })

  it('mantiene Tab dentro del cajón y al cerrar devuelve el foco al disparador', () => {
    simularEscritorio(false)
    mostrar()
    const boton = screen.getByRole('button', { name: 'Abrir menú lateral' })
    const cabecera = within(screen.getByRole('banner'))
    expect(cabecera.getByRole('img', { name: 'SENA' })).toBeTruthy()
    expect(cabecera.getByRole('img', { name: 'Fábrica de Software CTPI' })).toBeTruthy()
    fireEvent.click(boton)
    const cajon = screen.getByRole('dialog', { name: 'Menú lateral' })
    expect(document.activeElement).toBe(within(cajon).getByRole('button', { name: 'Cerrar menú lateral' }))
    expect(boton.closest('[inert]')).not.toBeNull()
    const primero = within(cajon).getByRole('link', { name: /^SIGECA/ })
    expect(cabecera.getByRole('group', { name: 'Cuenta y notificaciones' })).toBeTruthy()
    const ultimo = within(cajon).getByRole('link', { name: 'Ayuda' })
    ultimo.focus()
    fireEvent.keyDown(ultimo, { key: 'Tab' })
    expect(document.activeElement).toBe(primero)
    fireEvent.keyDown(primero, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(ultimo)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(boton)
  })

  it('mantiene separados los menús de notificaciones y de perfil', () => {
    simularEscritorio(false)
    mostrar()
    fireEvent.click(screen.getByRole('button', { name: /^Notificaciones/ }))
    expect(screen.getByRole('menu', { name: 'Notificaciones' })).toBeTruthy()
    const perfil = screen.getByRole('button', { name: 'Menú de perfil de Alex Rojas' })
    fireEvent.click(perfil)
    expect(screen.queryByRole('menu', { name: 'Notificaciones' })).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'Mi perfil' })).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Mi perfil' }), { key: 'Escape' })
    expect(document.activeElement).toBe(perfil)
    expect(screen.queryByRole('menu', { name: 'Menú de perfil' })).toBeNull()
  })

  it('cierra el menú de perfil de escritorio al seleccionar un destino', () => {
    mostrar()
    fireEvent.click(screen.getByRole('button', { name: 'Menú de perfil de Alex Rojas' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Mi perfil' }))
    expect(screen.queryByRole('menu', { name: 'Menú de perfil' })).toBeNull()
    expect(screen.getByRole('group', { name: 'Ubicación actual' }).textContent).toContain('Mi perfil')
  })

  it('el primer Escape cierra los resultados y el segundo devuelve el foco al origen de Ctrl+K', () => {
    simularEscritorio(false)
    mostrar()
    const origen = screen.getByRole('button', { name: 'Abrir menú lateral' })
    origen.focus()
    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    const campo = screen.getByRole('combobox')
    fireEvent.change(campo, { target: { value: 'hidrica' } })
    fireEvent.keyDown(campo, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(document.activeElement).toBe(campo)
    fireEvent.keyDown(campo, { key: 'Escape' })
    expect(document.activeElement).toBe(origen)
  })

  it('al ampliar la pantalla el cajón deja de ser modal sin bloquear el contenido ni reabrirse al estrechar', () => {
    const redimensionar = simularEscritorio(false)
    mostrar()
    expect(screen.queryByRole('navigation', { name: 'Módulos' })).toBeNull()
    abrirCajon()
    expect(document.body.style.overflow).toBe('hidden')
    redimensionar(true)
    expect(screen.getByRole('complementary', { name: 'Menú lateral' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.querySelector('[inert]')).toBeNull()
    expect(document.body.style.overflow).not.toBe('hidden')
    redimensionar(false)
    expect(screen.queryByRole('navigation', { name: 'Módulos' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Abrir menú lateral' }).getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelector('.hv-circuito')).toBeTruthy()
    expect(document.querySelector('.ini-ambiente')).toBeTruthy()
    expect(document.querySelector<HTMLElement>('.ini-zona')?.style.getPropertyValue('--ini-header')).toContain('url(')
  })
})

it('presenta SIGECA y los dos logos en la cabecera pública, fuera del menú desplegable', () => {
  render(<MemoryRouter><LandingNav activa="inicio" fija={false} /></MemoryRouter>)
  const cabecera = within(screen.getByRole('banner'))
  expect(cabecera.getByRole('link', { name: 'SIGECA, ir al inicio' }).textContent).toBe('SIGECA')
  const sellos = cabecera.getByRole('group', { name: 'Identidad institucional' })
  expect(sellos.closest('nav')).toBeNull()
  expect(within(sellos).getByRole('img', { name: 'SENA' })).toBeTruthy()
  expect(within(sellos).getByRole('img', { name: 'Fábrica de Software CTPI' })).toBeTruthy()
})
