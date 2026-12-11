import type { SVGProps } from 'react'

/** Isotipo: una nervadura de hoja y una gota comparten la misma silueta. */
export default function EcoMarca(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false" {...props}>
      <path d="M4 23.5C4 13 13.8 7.7 25.8 6.4c-.5 8-3.1 16.8-11.2 20.8-3.6 1.8-7.9 1.5-10.6-.6v-3.1Z" fill="var(--eco-green, #16A34A)" />
      <path d="M6.4 30.1c3.5-5.8 8.3-11.6 14.8-17.5" stroke="var(--eco-forest, #14532D)" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M28 14.1c-2.2 4.1-7.6 10-7.6 14.1a7.6 7.6 0 0 0 15.2 0c0-4.1-5.4-10-7.6-14.1Z" fill="var(--eco-blue, #0284C7)" />
      <path d="M24.4 28.1a3.7 3.7 0 0 0 3.6 3.7" stroke="var(--eco-ice, #E0F2FE)" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
