import type { Product } from '../data/products'

export default function Bottle({
  tone = 'rose',
  large = false,
}: {
  tone?: Product['tone']
  large?: boolean
}) {
  return (
    <div className={`bottle-stage ${tone} ${large ? 'large' : ''}`}>
      <div className="bottle-shadow" />
      <div className="bottle">
        <div className="bottle-cap" />
        <div className="bottle-neck" />
        <div className="bottle-glass">
          <div className="bottle-label">
            <strong>[alt]</strong>
            <span>EAU DE PARFUM</span>
          </div>
        </div>
      </div>
    </div>
  )
}
