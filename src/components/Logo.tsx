import { NavLink } from 'react-router-dom'

export default function Logo({ tagline = true }: { tagline?: boolean }) {
  return (
    <NavLink className="brand" to="/" aria-label="alt home">
      <span className="brand-name">[alt]</span>
      {tagline && <span className="brand-tagline">FIND YOUR SCENT</span>}
    </NavLink>
  )
}
