import { NavLink } from 'react-router-dom'
import {
  ArrowRight,
  Banknote,
  MapPin,
  PackageCheck,
  Flower2,
  Wind,
  Trees,
  Candy,
  Leaf,
} from 'lucide-react'
import { useProducts } from '../hooks/useProducts'
import ProductCard from '../components/ProductCard'
import HeroCarousel from '../components/HeroCarousel'
import Skeleton from '../components/Skeleton'
import { store } from '../store'
import { SINGLE_DELIVERY_FEE } from '../constants'
import { formatPeso } from '../utils/checkout'

const icons = { Sweet: Candy, Floral: Flower2, Woody: Trees, Fresh: Wind }
export default function Home() {
  const { products, loading, error, refresh } = useProducts()
  const families = Array.from(new Set(products.map((p) => p.category).filter(Boolean)))
  const best = store.bestSellerIds.flatMap((id) => products.filter((p) => p.id === id))
  const featured = [...products]
    .sort((a, b) => Number(!a.stock_quantity) - Number(!b.stock_quantity))
    .slice(0, 4)
  return (
    <main className="home">
      <h1 className="sr-only">ALT Perfume — Find your signature scent</h1>
      <HeroCarousel />
      <section className="assurances" aria-label="Shopping benefits">
        <span>
          <Banknote />
          Cash on delivery
        </span>
        <span>
          <PackageCheck />
          Free delivery on 2+ bottles
        </span>
        <span>
          <MapPin />
          Free store pickup
        </span>
      </section>
      <section className="collection">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2>Featured <em>fragrances</em></h2>
          </div>
          <NavLink to="/shop">
            Shop all <ArrowRight />
          </NavLink>
        </div>
        {loading ? (
          <Skeleton />
        ) : error ? (
          <p role="alert">
            {error} <button onClick={() => void refresh()}>Retry</button>
          </p>
        ) : featured.length ? (
          <div className="shelf">
            {featured.map((p) => (
              <ProductCard product={p} key={p.id} />
            ))}
          </div>
        ) : (
          <p>New fragrances are coming soon.</p>
        )}
      </section>
      {families.length > 0 && (
        <section className="collection families">
          <p className="eyebrow">EXPLORE THE NOTES</p>
          <h2>Shop by <em>scent family</em></h2>
          <div>
            {families.map((family) => {
              const Icon = icons[family as keyof typeof icons] ?? Leaf
              return (
                <NavLink key={family} to={'/shop?family=' + encodeURIComponent(family)}>
                  <Icon />
                  {family}
                  <ArrowRight />
                </NavLink>
              )
            })}
          </div>
        </section>
      )}
      <section className="discovery">
        <div>
          <p className="eyebrow">THE SCENT QUIZ</p>
          <h2>What feels like <em>you?</em></h2>
          <p>
            Six questions about your tastes, your routine and your budget. One fragrance to start with.
          </p>
          <NavLink className="primary-button" to="/quiz">
            Take the quiz <ArrowRight />
          </NavLink>
        </div>
        <img
          loading="lazy"
          width="768"
          height="328"
          src="/images/hero/banner2-768.webp"
          alt="Four ALT fragrances in warm sunlight"
        />
      </section>
      {best.length > 0 && (
        <section className="collection">
          <h2>Bestsellers</h2>
          <div className="shelf">
            {best.map((p) => (
              <ProductCard product={p} key={p.id} />
            ))}
          </div>
        </section>
      )}
      <section className="collection faq" id="help">
        <h2>Shopping with <em>ALT</em></h2>
        <details>
          <summary>How much is delivery?</summary>
          <p>
            Delivery is {formatPeso(SINGLE_DELIVERY_FEE)} for one bottle and free for two or more. Store
            pickup is always free.
          </p>
        </details>
        <details>
          <summary>When do I pay?</summary>
          <p>Pay in cash when you collect your order or when it arrives at your address.</p>
        </details>
        <details>
          <summary>Where can I track my order?</summary>
          <p>
            Sign in and open{' '}
            <NavLink to="/history">
              <u>Purchase History</u>
            </NavLink>{' '}
            for the latest status and your order reference.
          </p>
        </details>
      </section>
    </main>
  )
}
