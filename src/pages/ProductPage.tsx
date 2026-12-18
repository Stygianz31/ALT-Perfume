import { useState } from 'react'
import { store } from '../store'
import ProductCard from '../components/ProductCard'
import Skeleton from '../components/Skeleton'
import { LOW_STOCK } from '../constants'
import { useCart } from '../hooks/useCart'
import { useProducts } from '../hooks/useProducts'
import { NavLink, useParams } from 'react-router-dom'
import { ArrowRight, ShoppingBag, ZoomIn, ZoomOut } from 'lucide-react'

import { formatPeso } from '../utils/checkout'
import { BackButton } from '../components/BackButton'
import ProductPhoto from '../components/ProductPhoto'

export default function ProductPage() {
  const [zoom, setZoom] = useState(false)
  const { id } = useParams()
  const { products, loading, error } = useProducts()
  const product = products.find((item) => item.id === id)
  const { add } = useCart()
  const stock = product?.stock_quantity ?? 0
  const outOfStock = stock <= 0

  if (loading) {
    return (
      <main className="page">
        <Skeleton />
      </main>
    )
  }

  if (error) {
    return <main className="page">{error}</main>
  }

  if (!product) {
    return (
      <main className="empty-state not-found">
        <BackButton />
        <h1>Product not found</h1>
        <p>This fragrance does not exist or may no longer be available.</p>
        <NavLink className="primary-button" to="/shop">
          Back to Shop
        </NavLink>
      </main>
    )
  }

  const details = store.details[product.id]
  const size = details?.size
  const description = product.description
    .split('•')
    .map((part) => part.trim())
    .filter((part) => !product.notes.includes(part) && part !== size)
    .join(' · ')
  const related = products.filter((p) => p.id !== id && p.category === product.category).slice(0, 4)
  return (
    <main>
      <div className="product-page">
        <BackButton />

        <button
          type="button"
          aria-label={zoom ? 'Reset zoom' : 'Zoom fragrance photo'}
          aria-pressed={zoom}
          onClick={() => setZoom(!zoom)}
          className="product-detail-image"
        >
          <ProductPhoto product={product} detail />
          <span className="zoom-control" aria-hidden="true">
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </span>
        </button>

        <div className="product-detail-copy">
          <p className="eyebrow">{product.category} COLLECTION</p>
          <h1>{product.name}</h1>
          {(description || size) && (
            <p className="detail-description">{[description, size].filter(Boolean).join(' · ')}</p>
          )}
          <strong className="detail-price">{formatPeso(product.price)}</strong>
          <div
            className={`stock-label detail-stock ${outOfStock ? 'out' : stock <= LOW_STOCK ? 'low' : 'available'}`}
          >
            {outOfStock
              ? 'Out of Stock'
              : stock <= LOW_STOCK
                ? `Only ${stock} left`
                : `${stock} Available`}
          </div>

          {details && (
            <dl className="pyramid">
              {(['top', 'heart', 'base'] as const).map((t) => (
                <div key={t}>
                  <dt>{t}</dt>
                  <dd>{details[t]}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="detail-notes" aria-label="Fragrance notes">
            {product.notes.map((note) => (
              <span key={note}>{note}</span>
            ))}
          </div>

          <button
            className="primary-button buy"
            type="button"
            disabled={outOfStock}
            onClick={() => add(product)}
          >
            {outOfStock ? 'Out of Stock' : 'Add to Cart'}
            {!outOfStock && <ShoppingBag />}
          </button>
          <NavLink className="delivery-link" to="/#help">
            Delivery, pickup &amp; payment <ArrowRight aria-hidden="true" />
          </NavLink>
        </div>
      </div>
      {related.length > 0 && (
        <section className="collection">
          <h2>More from this family</h2>
          <div className="shelf">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
