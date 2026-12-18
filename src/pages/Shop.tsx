import { useEffect, useRef, useState } from 'react'
import { useProducts } from '../hooks/useProducts'
import { useLocation, useSearchParams } from 'react-router-dom'
import Skeleton from '../components/Skeleton'
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react'
import { BackButton } from '../components/BackButton'
import ProductCard from '../components/ProductCard'

export default function Shop() {
  const { products, loading, error, refresh } = useProducts()
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const category = params.get('family') || 'All'
  const sort = params.get('sort') || 'name'
  const min = params.get('min') || ''
  const max = params.get('max') || ''
  const available = params.get('stock') === '1'
  const extraFilters = Number(Boolean(min)) + Number(Boolean(max)) + Number(available)
  const [expanded, setExpanded] = useState(extraFilters > 0)
  const searchInput = useRef<HTMLInputElement>(null)
  const { hash, key: locationKey } = useLocation()
  useEffect(() => {
    if (hash === '#search' && !loading) searchInput.current?.focus({ preventScroll: true })
  }, [hash, locationKey, loading])
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const categories = ['All', ...new Set(products.map((p) => p.category).filter(Boolean))]
  const hasFilters = search || category !== 'All' || extraFilters || sort !== 'name'
  const filtered = products
    .filter(
      (product) =>
        (category === 'All' || product.category === category) &&
        (!available || (product.stock_quantity ?? 0) > 0) &&
        (!min || product.price >= Number(min)) &&
        (!max || product.price <= Number(max)) &&
        [product.name, product.description, ...product.notes]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'low'
        ? a.price - b.price
        : sort === 'high'
          ? b.price - a.price
          : a.name.localeCompare(b.name),
    )

  if (loading) {
    return (
      <main className="page shop-page">
        <Skeleton />
      </main>
    )
  }

  if (error) {
    return (
      <main className="page shop-page">
        {error} <button onClick={() => void refresh()}>Retry</button>
      </main>
    )
  }

  return (
    <main className="page shop-page">
      <BackButton />
      <header className="page-heading">
        <p className="eyebrow">THE COLLECTION</p>
        <h1>
          Shop <em>fragrances</em>
        </h1>
      </header>

      <div className="catalog-bar">
        <div className="search-box">
          <Search />
          <input
            id="search"
            ref={searchInput}
            aria-label="Search fragrances"
            value={search}
            onChange={(e) => update('q', e.target.value)}
            placeholder="Search scents"
          />
          {search && (
            <button
              aria-label="Clear search"
              onClick={() => {
                update('q', '')
                searchInput.current?.focus()
              }}
            >
              <X />
            </button>
          )}
        </div>

        <div className="category-filters" role="group" aria-label="Scent family">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? 'active' : ''}
              aria-pressed={category === item}
              onClick={() => update('family', item === 'All' ? '' : item)}
            >
              {item}
            </button>
          ))}
        </div>
        <button
          className="refine"
          aria-controls="price-filters"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <SlidersHorizontal /> Filters{extraFilters > 0 && ` (${extraFilters})`}
        </button>
      </div>
      <div className="filters" id="price-filters" hidden={!expanded}>
        <label>
          Min ₱
          <input
            type="number"
            min="0"
            value={min}
            onChange={(e) => update('min', e.target.value)}
          />
        </label>
        <label>
          Max ₱
          <input
            type="number"
            min="0"
            value={max}
            onChange={(e) => update('max', e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => update('stock', e.target.checked ? '1' : '')}
          />
          In stock
        </label>
      </div>
      <div className="catalog-summary">
        <span role="status">
          {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
        </span>
        {hasFilters ? (
          <button className="ghost" onClick={() => setParams({}, { replace: true })}>
            Clear filters
          </button>
        ) : null}
        <label>
          <select
            aria-label="Sort fragrances"
            value={sort}
            onChange={(e) => update('sort', e.target.value)}
          >
            <option value="name">Name A–Z</option>
            <option value="low">Price low to high</option>
            <option value="high">Price high to low</option>
          </select>
          <ChevronDown aria-hidden="true" />
        </label>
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
