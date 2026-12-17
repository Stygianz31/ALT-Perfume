export default function AuthRecoveryScreen({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <main className="page">
      <p className="form-error" role="alert">
        {message}
      </p>
      <button className="back-button" type="button" onClick={onRetry}>
        Retry
      </button>
    </main>
  )
}
