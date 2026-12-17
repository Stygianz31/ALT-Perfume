export default function Skeleton({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="skeleton" role="status">
      <span className="sr-only">{label}</span>
      <div />
      <div />
      <div />
    </div>
  )
}
