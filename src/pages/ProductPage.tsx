import { LOW_STOCK } from '../constants'
import { useCart } from '../hooks/useCart'
import { useProducts } from '../hooks/useProducts'
import { NavLink, useParams } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'

import { formatPeso } from '../utils/checkout'
import { BackButton } from '../components/BackButton'
import ProductPhoto from '../components/ProductPhoto'

export default function ProductPage() {
  const { id } = useParams()
  const { products, loading, error } = useProducts()
  const product = products.find((item) => item.id === id)
  const { add } = useCart()
  const stock = product?.stock_quantity ?? 0
  const outOfStock = stock <= 0

  if (loading) {
    return <main className="page">Loading fragrance...</main>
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

  return (
    <main className="product-page">
      <BackButton />

      <div className="product-detail-image">
        <ProductPhoto product={product} detail />
      </div>

      <div className="product-detail-copy">
        <p className="eyebrow">{product.category} COLLECTION</p>
        <h1>{product.name}</h1>
        <p className="detail-description">{product.description}</p>
        <strong className="detail-price">{formatPeso(product.price)}</strong>
        <div className={`stock-label detail-stock ${outOfStock ? 'out' : stock <= LOW_STOCK ? 'low' : 'available'}`}>
          {outOfStock
            ? 'Out of Stock'
            : stock <= LOW_STOCK
              ? `Only ${stock} left`
              : `${stock} Available`}
        </div>

        <div className="detail-notes">
          {product.notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </div>

        <button
          className="primary-button"
          type="button"
          disabled={outOfStock}
          onClick={() => add(product)}
        >
          {outOfStock ? 'Out of Stock' : 'Add to Cart'}
          {!outOfStock && <ShoppingBag />}
        </button>
      </div>
    </main>
  )
}
