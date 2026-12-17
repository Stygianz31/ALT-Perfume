import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useAdminAccess } from '../hooks/useAdminAccess'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import Logo from '../components/Logo'

export default function Navbar() {
  const { count } = useCart()
  const { user, authLoading, authError, logout, retrySession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const isAdmin = useAdminAccess(user?.id) === 'granted'
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const accountTriggerRef = useRef<HTMLButtonElement>(null)

  const links = [['/', 'Home'], ['/shop', 'Shop'], ['/quiz', 'Scent Quiz'], ['/about', 'About']]

  useEffect(() => {
    if (!accountMenuOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (accountMenuRef.current && event.target instanceof Node && !accountMenuRef.current.contains(event.target)) {
        setAccountMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false)
        accountTriggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [accountMenuOpen])

  const closeAccountMenu = () => setAccountMenuOpen(false)

  const handleLogout = async () => {
    closeAccountMenu()
    setOpen(false)
    if (await logout()) navigate('/')
  }

  return (
    <header className="navbar">
      <div className="nav-inner">
        <Logo tagline={false} />

        <button
          className="mobile-menu icon-button"
          onClick={() => {
            setOpen(!open)
            closeAccountMenu()
          }}
          aria-label="Toggle menu"
        >
          {open ? <X /> : <Menu />}
        </button>

        <nav className={open ? 'nav-links open' : 'nav-links'}>
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => {
                setOpen(false)
                closeAccountMenu()
              }}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <NavLink className="icon-button" to="/shop" aria-label="Search">
            <Search />
          </NavLink>

          <div
            className="account-menu"
            ref={accountMenuRef}
            onBlur={(event) => {
              if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                closeAccountMenu()
              }
            }}
          >
            <button
              ref={accountTriggerRef}
              className="icon-button account-menu-trigger"
              type="button"
              aria-label={user ? `Account menu for ${user.name}` : 'Account menu'}
              aria-expanded={accountMenuOpen}
              aria-controls="account-dropdown"
              onClick={() => {
                setAccountMenuOpen(!accountMenuOpen)
                setOpen(false)
              }}
            >
              {user?.avatarUrl ? (
                <img
                  className="account-avatar"
                  src={user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                />
              ) : user ? (
                <span className="account-avatar-fallback" aria-hidden="true">
                  {user.name
                    .trim()
                    .split(/\s+/)
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase() || <UserRound />}
                </span>
              ) : (
                <UserRound />
              )}
            </button>

            <div className="account-dropdown" id="account-dropdown" hidden={!accountMenuOpen}>
              {authLoading ? (
                <p role="status">Checking your session...</p>
              ) : authError ? (
                <>
                  <p className="form-error" role="alert">{authError}</p>
                  <button type="button" onClick={retrySession}>Retry session</button>
                </>
              ) : user ? (
                <>
                  {isAdmin && (
                    <span className="account-admin-badge">Administrator</span>
                  )}

                  <NavLink to="/account" onClick={closeAccountMenu}>
                    My Account
                  </NavLink>

                  <NavLink
                    to="/history"
                    state={{ from: location.pathname }}
                    onClick={closeAccountMenu}
                  >
                    Purchase History
                  </NavLink>

                  <NavLink to="/account" onClick={closeAccountMenu}>
                    Account Settings
                  </NavLink>

                  {isAdmin && (
                    <NavLink to="/admin" onClick={closeAccountMenu}>
                      Admin Dashboard
                    </NavLink>
                  )}

                  <button
                    className="account-dropdown__logout"
                    type="button"
                    onClick={handleLogout}
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" onClick={closeAccountMenu}>
                    Log In
                  </NavLink>

                  <NavLink
                    to="/login"
                    state={{ mode: 'register' }}
                    onClick={closeAccountMenu}
                  >
                    Sign Up
                  </NavLink>
                </>
              )}
            </div>
          </div>

          <NavLink className="icon-button cart-icon" to="/cart" aria-label="Shopping cart">
            <ShoppingBag />
            {count > 0 && <span className="cart-badge">{count}</span>}
          </NavLink>
        </div>
      </div>
    </header>
  )
}
