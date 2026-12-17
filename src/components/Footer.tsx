import { Mail, Camera, Globe } from 'lucide-react'
import { store } from '../store'
import { NavLink, useLocation } from 'react-router-dom'
import Logo from '../components/Logo'

export default function Footer() {
  const location = useLocation()
  return (
    <footer className="site-footer">
      <div className="site-footer__brand">
        <Logo />
      </div>
      <p className="site-footer__description">Affordable fragrances. Confidence every day.</p>
      <nav className="site-footer__links" aria-label="Footer navigation">
        <NavLink to="/shop">Shop</NavLink>
        <NavLink to="/quiz">Scent Quiz</NavLink>
        <NavLink to="/history" state={{ from: location.pathname }}>
          Purchase History
        </NavLink>
        <NavLink to="/account">Account Center</NavLink>
        <NavLink to="/about">About</NavLink>
      </nav>
      <div className="contact">
        <NavLink to="/#help">Delivery &amp; payment</NavLink>
        {store.email && (
          <a href={'mailto:' + store.email}>
            <Mail />
            {store.email}
          </a>
        )}
        {store.instagram && (
          <a href={store.instagram} aria-label="Instagram">
            <Camera />
          </a>
        )}
        {store.facebook && (
          <a href={store.facebook} aria-label="Facebook">
            <Globe />
          </a>
        )}
      </div>
      <span className="site-footer__copyright">© 2026 [alt]</span>
    </footer>
  )
}
