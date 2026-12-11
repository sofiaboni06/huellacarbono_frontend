import { useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Droplets, Leaf, BarChart3, ShieldCheck } from 'lucide-react'
import ReCAPTCHA from 'react-google-recaptcha'
import { Link } from 'react-router-dom'
import Modal from '../../components/common/Modal'
import RamaCircuito from '../../components/common/RamaCircuito'
import SellosInstitucionales from '../../components/common/SellosInstitucionales'
import { api } from '../../services/api'
import { guardarSesion } from '../../services/sesion'
import fondoLogin from '../../assets/images/login-fondo-geova.png'
import logoSigeca from '../../assets/images/logo-huella.png'
import circuito from '../../assets/images/circuito-claro.svg'
import '../../styles/variables.css'
import './Login.css'

interface ErroresLogin {
  usuario?: string
  password?: string
}

const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const CLAVE_USUARIO_RECORDADO = 'hv:usuario-recordado'

// Variables de entorno del captcha
const CAPTCHA_HABILITADO = import.meta.env.VITE_ENABLE_CAPTCHA === 'true'
const CAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || ''

const HUELLAS = [
  { Icono: Droplets, titulo: 'Huella hídrica', texto: 'Uso del agua en tus procesos.' },
  { Icono: Leaf, titulo: 'Huella de carbono', texto: 'Emisiones y oportunidades de mejora.' },
  { Icono: BarChart3, titulo: 'Reportes claros', texto: 'Resultados visuales y accionables.' },
]

export default function Login() {
  const navigate = useNavigate()

  const [usuario, setUsuario] = useState<string>(() => {
    try {
      return localStorage.getItem(CLAVE_USUARIO_RECORDADO) ?? ''
    } catch {
      return ''
    }
  })
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [recordarme, setRecordarme] = useState(true)

  const [errores, setErrores] = useState<ErroresLogin>({})
  const [aviso, setAviso] = useState('')

  // Estados del captcha
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [errorCaptcha, setErrorCaptcha] = useState('')
  const captchaRef = useRef<ReCAPTCHA>(null)

  const [enviando, setEnviando] = useState(false)

  const [modalRecuperacion, setModalRecuperacion] = useState(false)
  const [correo, setCorreo] = useState('')
  const [errorCorreo, setErrorCorreo] = useState('')
  const [solicitudEnviada, setSolicitudEnviada] = useState(false)

  const enviarLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const nuevos: ErroresLogin = {}
    const correoIngresado = usuario.trim()
    if (!correoIngresado) {
      nuevos.usuario = 'Ingresa tu correo electrónico.'
    } else if (!CORREO_RE.test(correoIngresado)) {
      nuevos.usuario = 'Ingresa el correo con el que está registrada la cuenta.'
    }
    if (!password) {
      nuevos.password = 'Ingresa tu contraseña.'
    }

    // Validación del captcha
    if (CAPTCHA_HABILITADO && !captchaToken) {
      setErrorCaptcha('Por favor, completa el captcha para continuar.')
    } else {
      setErrorCaptcha('')
    }

    setErrores(nuevos)
    const hayErrorFormulario = Object.keys(nuevos).length > 0
    const hayErrorCaptcha = CAPTCHA_HABILITADO && !captchaToken

    if (hayErrorFormulario || hayErrorCaptcha) {
      setAviso('')
      return
    }

    try {
      if (recordarme) localStorage.setItem(CLAVE_USUARIO_RECORDADO, correoIngresado)
      else localStorage.removeItem(CLAVE_USUARIO_RECORDADO)
    } catch {
      /* almacenamiento no disponible */
    }

    setEnviando(true)
    setAviso('')

    try {
      const respuesta = await api<{
        data: {
          token: string
          user: {
            id: number
            nombres: string
            apellidos: string
            email: string
            roles: { name: string }[]
            permissions?: string[]
            lastAccessAt: string | null
          }
        }
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: correoIngresado,
          password,
          recaptchaToken: captchaToken || '', // Si es null, envía string vacío
        }),
      })

      const cuenta = respuesta.data.user
      guardarSesion(respuesta.data.token, {
        id: String(cuenta.id),
        nombres: cuenta.nombres,
        apellidos: cuenta.apellidos,
        correo: cuenta.email,
        rol: cuenta.roles[0]?.name ?? '',
        ultimoAcceso: cuenta.lastAccessAt ?? '',
        permisos: cuenta.permissions ?? [],
      })
      navigate('/inicio')
    } catch (error) {
      setAviso(error instanceof Error ? error.message : 'No se pudo iniciar sesión.')
      // El token de reCAPTCHA es de un solo uso: se pide uno nuevo tras un intento fallido.
      if (CAPTCHA_HABILITADO) {
        captchaRef.current?.reset()
        setCaptchaToken(null)
      }
    } finally {
      setEnviando(false)
    }
  }

  const abrirRecuperacion = () => {
    setCorreo('')
    setErrorCorreo('')
    setSolicitudEnviada(false)
    setModalRecuperacion(true)
  }

  const cerrarRecuperacion = () => setModalRecuperacion(false)

  const enviarRecuperacion = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const valor = correo.trim()

    if (!valor) {
      setErrorCorreo('Escribe el correo de recuperación.')
      return
    }
    if (!CORREO_RE.test(valor)) {
      setErrorCorreo('El correo no tiene un formato válido.')
      return
    }

    setErrorCorreo('')
    setSolicitudEnviada(true)
  }

  return (
    <div className="ge-login">
      <section className="ge-marca" aria-label="Información de SIGECA">
        <img className="ge-marca__fondo" src={fondoLogin} alt="" />
        <div className="ge-marca__barra">
          <Link className="ge-marca__logo" to="/" aria-label="SIGECA, volver al inicio">
            <img className="ge-marca__isotipo" src={logoSigeca} alt="" />
            <span>
              <b>SIGECA</b>
              <small>Gestión ambiental</small>
            </span>
          </Link>
          <SellosInstitucionales />
        </div>

        <div className="ge-marca__cuerpo">
          <RamaCircuito />
          <h1 className="ge-marca__titular">
            Gestión ambiental
            <span>con enfoque sostenible.</span>
          </h1>
          <p className="ge-marca__texto">
            Calcula y visualiza tu huella de carbono y agua para tomar decisiones con impacto real.
          </p>
          <ul className="ge-marca__huellas">
            {HUELLAS.map(({ Icono, titulo, texto }) => (
              <li key={titulo}>
                <span className="ge-marca__icono" aria-hidden="true"><Icono size={18} strokeWidth={2.1} /></span>
                <span>
                  <strong>{titulo}</strong>
                  <small>{texto}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <main className="ge-acceso">
        <img className="ge-acceso__circuito" src={circuito} alt="" />
        <img className="ge-acceso__circuito ge-acceso__circuito--sur" src={circuito} alt="" />
        <Link className="ge-acceso__volver" to="/">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver al inicio</span>
        </Link>

        <section className="ge-card" aria-labelledby="ge-titulo">
          <h2 className="ge-card__title" id="ge-titulo">Inicia sesión</h2>
          <p className="ge-card__subtitle">Accede a tu plataforma de gestión ambiental.</p>

          <form className="ge-form" onSubmit={enviarLogin} noValidate>
            <Campo
              label="Correo electrónico"
              error={errores.usuario}
              icono={<Mail className="ge-input__lead" size={18} aria-hidden="true" />}
            >
              {(id, descripcion) => (
                <input
                  id={id}
                  type="email"
                  name="usuario"
                  autoComplete="username"
                  placeholder="nombre@empresa.com"
                  aria-invalid={Boolean(errores.usuario)}
                  aria-describedby={descripcion}
                  value={usuario}
                  onChange={(e) => {
                    setUsuario(e.target.value)
                    if (errores.usuario) setErrores((prev) => ({ ...prev, usuario: undefined }))
                  }}
                />
              )}
            </Campo>

            <Campo
              label="Contraseña"
              error={errores.password}
              icono={<Lock className="ge-input__lead" size={18} aria-hidden="true" />}
              extra={
                <button
                  type="button"
                  className="ge-input__eye"
                  onClick={() => setVerPassword((v) => !v)}
                  aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={verPassword}
                >
                  {verPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              }
            >
              {(id, descripcion) => (
                <input
                  id={id}
                  type={verPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  aria-invalid={Boolean(errores.password)}
                  aria-describedby={descripcion}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (errores.password) setErrores((prev) => ({ ...prev, password: undefined }))
                  }}
                />
              )}
            </Campo>

            <div className="ge-form__row">
              <label className="ge-check">
                <input
                  type="checkbox"
                  checked={recordarme}
                  onChange={(e) => setRecordarme(e.target.checked)}
                />
                <span>Recordarme</span>
              </label>
              <button type="button" className="ge-link" onClick={abrirRecuperacion}>
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            {CAPTCHA_HABILITADO && (
              <div className="hv-captcha-container">
                <ReCAPTCHA
                  ref={captchaRef}
                  sitekey={CAPTCHA_SITE_KEY}
                  onChange={(token) => {
                    setCaptchaToken(token)
                    if (token) setErrorCaptcha('')
                  }}
                  onExpired={() => setCaptchaToken(null)}
                />
                {errorCaptcha && (
                  <p className="ge-field-error" role="alert">
                    {errorCaptcha}
                  </p>
                )}
              </div>
            )}

            <button type="submit" className="ge-btn ge-btn--primary" disabled={enviando} aria-busy={enviando}>
              <span>{enviando ? 'Ingresando…' : 'Iniciar sesión'}</span>
              <ArrowRight className="ge-btn__arrow" size={18} aria-hidden="true" />
            </button>

            {aviso && (
              <p className="ge-alert" role="alert">
                {aviso}
              </p>
            )}
          </form>
        </section>

        <p className="ge-acceso__nota">
          <ShieldCheck size={15} aria-hidden="true" />
          Protegido. Usa tus credenciales corporativas o de acceso asignadas.
        </p>
      </main>

      <Modal
        abierto={modalRecuperacion}
        titulo="Recuperar contraseña"
        onCerrar={cerrarRecuperacion}
        ancho="430px"
      >
        {solicitudEnviada ? (
          <div className="ge-recovery__done">
            <span className="ge-recovery__done-icon" aria-hidden="true">
              <Mail size={20} />
            </span>
            <p className="ge-recovery__done-title">Solicitud registrada</p>
            <p className="ge-recovery__text">
              Entorno de demostración: no hay backend conectado, por lo que no se envió ningún
              correo a <strong>{correo.trim()}</strong>. Cuando el servicio esté disponible,
              recibirás el enlace para restablecer tu contraseña.
            </p>
            <button type="button" className="ge-btn ge-btn--secondary" onClick={cerrarRecuperacion}>
              Entendido
            </button>
          </div>
        ) : (
          <form className="ge-recovery" onSubmit={enviarRecuperacion} noValidate>
            <p className="ge-recovery__text">
              Escribe el correo con el que te registraste y te mostraremos los pasos para
              restablecer tu contraseña.
            </p>
            <div className={`ge-input${errorCorreo ? ' ge-input--error' : ''}`}>
              <Mail className="ge-input__lead" size={17} aria-hidden="true" />
              <input
                type="email"
                name="correo"
                autoComplete="email"
                placeholder="tucorreo@ejemplo.com"
                aria-label="Correo electrónico de recuperación"
                aria-invalid={Boolean(errorCorreo)}
                value={correo}
                onChange={(e) => {
                  setCorreo(e.target.value)
                  if (errorCorreo) setErrorCorreo('')
                }}
              />
            </div>
            {errorCorreo && (
              <p className="ge-field-error" role="alert">
                {errorCorreo}
              </p>
            )}
            <button type="submit" className="ge-btn ge-btn--primary">
              <span>Solicitar recuperación</span>
            </button>
            <p className="ge-recovery__note">
              <strong>Nota:</strong> demostración sin backend, no se envían correos reales.
            </p>
          </form>
        )}
      </Modal>
    </div>
  )
}

function Campo({
  label,
  error,
  icono,
  extra,
  children,
}: {
  label: string
  error?: string
  icono: ReactNode
  extra?: ReactNode
  children: (id: string, descripcion: string | undefined) => ReactNode
}) {
  const id = useId()
  const idError = `${id}-error`
  return (
    <div className="ge-field">
      <label className="ge-field__label" htmlFor={id}>{label}</label>
      <div className={`ge-input${error ? ' ge-input--error' : ''}`}>
        {icono}
        {children(id, error ? idError : undefined)}
        {extra}
      </div>
      {error && (
        <p className="ge-field-error" id={idError} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
