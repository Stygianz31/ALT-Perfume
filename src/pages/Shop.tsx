import { useProducts } from '../hooks/useProducts'
import { useState } from 'react'
import { Search } from 'lucide-react'
import { BackButton } from '../components/BackButton'
import ProductCard from '../components/ProductCard'

export default function Shop() {
  const { products, loading, error } = useProducts()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  const categories = [
    'All',
    ...Array.from(new Set(products.map((product) => product.category))),
  ]

  const filtered = products.filter((product) =>
    (category === 'All' || product.category === category) &&
    (product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.description.toLowerCase().includes(search.toLowerCase()))
  )

  if (loading) {
    return <main className="page shop-page">Loading fragrances...</main>
  }

  if (error) {
    return <main className="page shop-page">{error}</main>
  }

  return (
    <main className="page shop-page">
      <BackButton />
      <header className="page-heading">
        <p className="eyebrow">THE COLLECTION</p>
        <h1>Find Your Signature Scent</h1>
      </header>

      <div className="shop-toolbar">
        <label className="search-box">
          <Search />
          <input
            aria-label="Search fragrances"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fragrances"
          />
        </label>

        <div className="category-filters">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? 'active' : ''}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length ? (
        <div className="product-grid shop-grid">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search />
          <h2>No fragrances found</h2>
          <p>Try a different search or category.</p>
        </div>
      )}
    </main>
  )
}
