import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { codigoDeRuta, destinoGestion, puedeEntrar } from './services/acceso'
import { leerToken } from './services/sesion'
import { AvisoProvider, MarcoAplicacion } from './components/layout/PlantillaVista'
import { NotificacionesProvider } from './context/NotificacionesContext'
import { PerfilProvider, usePerfil } from './context/PerfilContext'
import { PreferenciasProvider } from './context/PreferenciasContext'
import { ProyectoProvider } from './context/ProyectoContext'
import Login from './pages/Login/Login'
import Landing from './pages/Landing/Landing'
import Inicio from './pages/Inicio/Inicio'
import Calculos from './pages/Calculos/Calculos'
import Reportes from './pages/Reportes/Reportes'
import Configuracion from './pages/Configuracion/Configuracion'
import Ayuda from './pages/Ayuda/Ayuda'
import Guias from './pages/Guias/Guias'
import Perfil from './pages/Perfil/Perfil'
import SeccionPerfil from './pages/Perfil/SeccionPerfil'
import SeccionNotificaciones from './pages/Perfil/SeccionNotificaciones'
import SeccionSeguridad from './pages/Perfil/SeccionSeguridad'
import SeccionPreferencias from './pages/Perfil/SeccionPreferencias'
import Usuarios from './pages/Gestion/Usuarios/Usuarios'
import Perfiles from './pages/Gestion/Perfiles/Perfiles'
import RolesPermisos from './pages/Gestion/RolesPermisos/RolesPermisos'
import UnidadesMedida from './pages/Gestion/UnidadesMedida/UnidadesMedida'
import DatosActividad from './pages/DatosActividad/DatosActividad'

/**
 * Rutas de la aplicación.
 *
 *  /login                    → pantalla de acceso
 *  /inicio                   → panel de bienvenida del usuario
 *  /calculos                 → asistente de cálculo de huella (hídrica / carbono)
 *  /reportes                 → reportes y analítica
 *  /configuracion            → preferencias de la plataforma
 *  /ayuda                    → centro de ayuda
 *  /guias                    → guías del cálculo y cruce con el proceso
 *  /perfil                   → información personal
 *  /perfil/notificaciones    → historial de notificaciones
 *  /perfil/seguridad         → seguridad de la cuenta
 *  /perfil/preferencias      → preferencias del usuario
 *  /gestion                  → primera vista de gestión permitida
 *  /gestion/usuarios         → gestión de usuarios
 *  /gestion/perfiles         → gestión de perfiles
 *  /gestion/roles-permisos   → roles y permisos
 *  /gestion/organizaciones   → organizaciones, municipios y sedes
 *  /gestion/catalogos        → catálogos de cálculo
 *  /gestion/unidades-medida  → unidades de medida
 *  /datos-actividad          → registro de datos de actividad
 *
 * Los proveedores globales (perfil, notificaciones, preferencias visuales y
 * proyecto seleccionado) viven aquí para que el estado esté compartido en
 * todas las vistas.
 */
function RutaPrivada({ children }: { children: ReactNode }) {
  if (!leerToken()) return <Navigate to="/login" replace />
  return children
}

/** Bloquea una vista de gestión si el rol no tiene el permiso de consulta. */
function RutaConPermiso({ children }: { children: ReactNode }) {
  const { permisos, permisosListos } = usePerfil()
  const { pathname } = useLocation()
  const codigo = codigoDeRuta(pathname)
  if (!leerToken()) return <Navigate to="/login" replace />
  if (!permisosListos) return null
  if (!puedeEntrar(permisos, codigo)) return <Navigate to="/inicio" replace />
  return children
}

function EntradaGestion() {
  const { permisos, permisosListos } = usePerfil()
  if (!leerToken()) return <Navigate to="/login" replace />
  if (!permisosListos) return null
  return <Navigate to={destinoGestion(permisos)} replace />
}

function App() {
  return (
    <BrowserRouter>
      <PreferenciasProvider>
        <PerfilProvider>
          <NotificacionesProvider>
            <AvisoProvider>
              <ProyectoProvider>
                <Routes>
                <Route path="/login" element={<Login />} />
                <Route element={<RutaPrivada><MarcoAplicacion /></RutaPrivada>}>
                  <Route path="/inicio" element={<Inicio />} />
                  <Route path="/calculos" element={<Calculos />} />
                  <Route path="/reportes" element={<Reportes />} />
                  <Route path="/configuracion" element={<Configuracion />} />
                  <Route path="/ayuda" element={<Ayuda />} />
                  <Route path="/guias" element={<Guias />} />

                  <Route path="/perfil" element={<Perfil />}>
                    <Route index element={<SeccionPerfil />} />
                    <Route path="notificaciones" element={<SeccionNotificaciones />} />
                    <Route path="seguridad" element={<SeccionSeguridad />} />
                    <Route path="preferencias" element={<SeccionPreferencias />} />
                  </Route>

                <Route path="/gestion" element={<Navigate to="/gestion/usuarios" replace />} />
                <Route path="/gestion/usuarios" element={<Usuarios />} />
                <Route path="/gestion/perfiles" element={<Perfiles />} />
                <Route path="/gestion/roles-permisos" element={<RolesPermisos />} />
                <Route path="/gestion/unidades-medida" element={<UnidadesMedida />} />
                <Route path="/datos-actividad" element={<DatosActividad />} />

                <Route path="/" element={<Landing />} />
                <Route path="/equipo" element={<Equipo />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
              </ProyectoProvider>
            </AvisoProvider>
          </NotificacionesProvider>
        </PerfilProvider>
      </PreferenciasProvider>
    </BrowserRouter>
  )
}

export default App
