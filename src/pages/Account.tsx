import Skeleton from '../components/Skeleton'
import { useAuth } from '../hooks/useAuth'
import { useProducts } from '../hooks/useProducts'
import { useState } from 'react'
import { NavLink, Navigate, useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { Download } from 'lucide-react'
import { type User } from '../context/AuthContext'

import { BackButton } from '../components/BackButton'
import AuthRecoveryScreen from '../components/AuthRecoveryScreen'

export default function Account() {
  const { user, authLoading, authError, profileError, retrySession, retryProfile } = useAuth()
  if (authLoading)
    return (
      <main>
        <Skeleton />
      </main>
    )
  if (authError) return <AuthRecoveryScreen message={authError} onRetry={retrySession} />
  if (profileError) {
    return (
      <main className="page account-page">
        <BackButton />
        <div className="empty-state">
          <h1>Profile unavailable</h1>
          <p className="form-error" role="alert">
            {profileError}
          </p>
          <button className="primary-button" type="button" onClick={retryProfile}>
            Retry profile loading
          </button>
        </div>
      </main>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: '/account' }} />
  return <AccountContent key={user.id} user={user} />
}

function AccountContent({ user }: { user: User }) {
  const { updateProfile, updateEmail, logout } = useAuth()
  const navigate = useNavigate()
  const { products, loading: productsLoading, error } = useProducts()

  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [profileNotice, setProfileNotice] = useState('')
  const [profileSaveError, setProfileSaveError] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [chosenId, setSelectedId] = useState('')
  const [qrUrl, setQrUrl] = useState('')
  const [productUrl, setProductUrl] = useState('')
  const [qrError, setQrError] = useState('')

  const selectedId = products.some((item) => item.id === chosenId) ? chosenId : (products[0]?.id ?? '')

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    setProfileSaveError('')
    setProfileNotice('')

    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileSaveError('Enter your name and a valid email address.')
      return
    }

    const requestedEmail = email.trim().toLowerCase()
    let nameSaved = false
    setIsSavingProfile(true)
    try {
      await updateProfile(name, user.id)
      nameSaved = true

      if (requestedEmail !== user.email.trim().toLowerCase()) {
        const result = await updateEmail(requestedEmail, user.id)
        if (result.confirmationPending) {
          setEmail(user.email)
          setProfileNotice(
            `Your name was saved. Confirm the email change sent to ${result.requestedEmail}; your current email remains ${user.email} until confirmation.`,
          )
          return
        }
      }

      setProfileNotice('Profile changes saved.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please try again.'
      setProfileSaveError(
        nameSaved ? `Your name was saved, but the email change failed: ${message}` : message,
      )
      if (nameSaved) setEmail(user.email)
    } finally {
      setIsSavingProfile(false)
    }
  }

  const generateQr = async () => {
    if (!selectedId) {
      setQrError('Please select a fragrance first.')
      return
    }

    const url = new URL('/product/' + encodeURIComponent(selectedId), window.location.origin).href
    setQrError('')

    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 320,
        margin: 2,
        color: { dark: '#171514', light: '#FFFAFA' },
      })

      setProductUrl(url)
      setQrUrl(dataUrl)
    } catch (error) {
      console.error('Unable to generate the product QR code.', error)
      setQrError('The QR code could not be generated. Please try again.')
    }
  }

  return (
    <main className="page account-page">
      <BackButton />

      <header className="page-heading">
        <p className="eyebrow">ACCOUNT CENTER</p>
        <h1>Welcome, {user.name}</h1>
      </header>

      <div className="account-history-link">
        <NavLink className="back-button" to="/history" state={{ from: '/account' }}>
          View Purchase History
        </NavLink>
      </div>

      <div className="account-layout">
        <section className="profile-card">
          <h2>Profile Details</h2>

          {profileNotice && (
            <p className="saved-message" role="status">
              {profileNotice}
            </p>
          )}

          {profileSaveError && (
            <p className="form-error" role="alert">
              {profileSaveError}
            </p>
          )}

          <form onSubmit={saveProfile}>
            <label>
              Name
              <input
                required
                value={name}
                disabled={isSavingProfile}
                onChange={(e) => {
                  setName(e.target.value)
                  setProfileNotice('')
                  setProfileSaveError('')
                }}
              />
            </label>

            <label>
              Email Address
              <input
                required
                type="email"
                value={email}
                disabled={isSavingProfile}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setProfileNotice('')
                  setProfileSaveError('')
                }}
              />
            </label>

            <button
              className="primary-button"
              type="submit"
              disabled={isSavingProfile}
              aria-busy={isSavingProfile}
            >
              {isSavingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <button
            className="logout-button"
            onClick={async () => {
              if (await logout()) navigate('/')
            }}
          >
            Logout
          </button>
        </section>

        <section className="qr-card">
          <h2>Product QR Code Generator</h2>
          <p>Select a perfume to create its unique product link.</p>

          {productsLoading ? (
            <p>Loading fragrances...</p>
          ) : error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : products.length === 0 ? (
            <p>No fragrances are currently available.</p>
          ) : (
            <>
              <label>
                Perfume
                <select
                  value={selectedId}
                  onChange={(e) => {
                    setSelectedId(e.target.value)
                    setQrUrl('')
                    setProductUrl('')
                    setQrError('')
                  }}
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>

              <button className="primary-button" onClick={generateQr} disabled={!selectedId}>
                Generate QR Code
              </button>

              {qrError && (
                <p className="form-error" role="alert">
                  {qrError}
                </p>
              )}

              {qrUrl && (
                <div className="qr-result">
                  <img
                    src={qrUrl}
                    alt={`QR code for ${
                      products.find((product) => product.id === selectedId)?.name || 'product'
                    }`}
                  />

                  <p>{productUrl}</p>

                  <a
                    className="back-button download-link"
                    href={qrUrl}
                    download={`${selectedId}-qr.png`}
                  >
                    <Download /> Download QR
                  </a>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}
