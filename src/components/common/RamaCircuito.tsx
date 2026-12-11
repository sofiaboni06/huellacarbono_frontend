import './RamaCircuito.css'

/** El tallo nace de una pista de circuito. El dibujo ocupa solo el espacio entre las marcas. */
export default function RamaCircuito({ hojas = true }: { hojas?: boolean }) {
  return (
    <svg className="sigeca-rama" viewBox="0 0 360 64" preserveAspectRatio="xMidYMid slice"
      fill="none" aria-hidden="true" focusable="false">
      <g stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 48h71l14-14h44l12 12h20m-106-22h47l10-10h27M105 54h33l8-8" />
        <path d="M223 37h30l13-13h66m-82 24h24l10-10h26" />
        <circle cx="9" cy="48" r="2.5" /><circle cx="64" cy="24" r="2.5" />
        <circle cx="154" cy="14" r="2.5" /><circle cx="335" cy="24" r="2.5" />
      </g>
      {hojas && <g stroke="#a9e3b2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M153 46c24 1 43-8 61-28" />
        <path fill="#90d5a5" fillOpacity=".42" d="M193 35c1-16 12-24 32-27-4 17-14 27-32 27Z" />
        <path fill="#90d5a5" fillOpacity=".28" d="M181 40c-13 0-22-9-25-23 15 1 24 8 25 23Z" />
        <path fill="#90d5a5" fillOpacity=".22" d="M186 39c12-5 24-2 34 8-15 5-27 2-34-8Z" />
        <path d="m193 35 23-19m-35 24-17-16m22 15 25 6" />
      </g>}
    </svg>
  )
}
