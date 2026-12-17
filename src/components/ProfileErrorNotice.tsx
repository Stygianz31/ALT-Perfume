import { useAuth } from '../hooks/useAuth'
import { useLocation } from 'react-router-dom'

export default function ProfileErrorNotice() {
  const location = useLocation()
  const { profileError, retryProfile } = useAuth()
  if (!profileError || location.pathname === '/account') return null

  return (
    <div className="page">
      <div className="form-error" role="alert">
        <p>{profileError}</p>
        <button className="back-button" type="button" onClick={retryProfile}>
          Retry profile loading
        </button>
      </div>
    </div>
  )
}
