import { Plus } from 'lucide-react'
import { LOW_STOCK } from '../constants'
import { useCart } from '../hooks/useCart'
import { NavLink } from 'react-router-dom'
import type { Product } from '../data/products'
import { formatPeso } from '../utils/checkout'
import ProductPhoto from '../components/ProductPhoto'

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const stock = product.stock_quantity ?? 0
  const outOfStock = stock <= 0

  return (
    <article className="product-card">
      <NavLink
        to={`/product/${product.id}`}
        className={`product-image tone-${product.tone}`}
        aria-label={`View ${product.name}`}
      >
        <ProductPhoto product={product} />
        {outOfStock && <span className="sold">Sold out</span>}
      </NavLink>

      <div className="product-info">
        <NavLink to={`/product/${product.id}`}>
          <h3>{product.name}</h3>
          <strong>{formatPeso(product.price)}</strong>
        </NavLink>

        {product.notes.length ? (
          <div className="note-chips">
            {product.notes.slice(0, 3).map((note) => (
              <span key={note}>{note}</span>
            ))}
          </div>
        ) : (
          <p>{product.description}</p>
        )}

        <div
          className={`stock-label ${outOfStock ? 'out' : stock <= LOW_STOCK ? 'low' : 'available'}`}
        >
          {outOfStock
            ? 'Out of Stock'
            : stock <= LOW_STOCK
              ? `Only ${stock} left`
              : `${stock} Available`}
        </div>

        <div className="product-bottom">
          <button
            className="add-cart-button"
            type="button"
            disabled={outOfStock}
            onClick={() => add(product)}
          >
            {outOfStock ? (
              'Unavailable'
            ) : (
              <>
                <Plus aria-hidden="true" /> Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  )
}
