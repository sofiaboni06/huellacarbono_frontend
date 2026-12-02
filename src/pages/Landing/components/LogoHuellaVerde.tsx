import logoGeova from '../../../assets/images/logo-huella.png'

interface Props {
  claro?: boolean
  onClick?: () => void
}

export default function LogoHuellaVerde({ claro = false, onClick }: Props) {
  return (
    <a
      className={claro ? 'ld-logo ld-logo--claro' : 'ld-logo'}
      href="#inicio"
      onClick={onClick}
      aria-label="GEOVA, ir al inicio"
    >
      <img className="ld-logo__marca" src={logoGeova} alt="" aria-hidden="true" />
      <span>
        GEO<span className="ld-logo__verde">VA</span>
      </span>
    </a>
  )
}
