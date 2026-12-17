import { useProducts } from '../hooks/useProducts'
import { NavLink, useNavigate } from 'react-router-dom'
import { ArrowRight, Banknote, MapPin, ShieldCheck, Sparkles } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import HeroCarousel from '../components/HeroCarousel'

export default function Home() {
  const navigate = useNavigate()
  const { products, loading, error } = useProducts()

  return (
    <main>
      <HeroCarousel />

      <div className="home-feature-row">
        <section className="quiz-promo">
          <div className="quiz-promo-copy">
            <h2>What's Your Scent?</h2>
            <p>Take our quick quiz and get personalized recommendations!</p>
            <button
              className="primary-button"
              onClick={() => navigate('/quiz')}
            >
              Start Quiz <ArrowRight />
            </button>
          </div>

          <div className="quiz-promo-art" aria-hidden="true">
            <div className="promo-bottle">
              <span className="promo-cap" />
              <span className="promo-neck" />
              <span className="promo-glass" />
            </div>
            <Sparkles />
          </div>
        </section>

        <section className="bestsellers home-bestsellers">
          <div className="section-heading">
            <h2>Our Bestsellers</h2>
            <NavLink to="/shop">
              View All <ArrowRight />
            </NavLink>
          </div>

          {loading ? (
            <p>Loading fragrances...</p>
          ) : error ? (
            <p className="form-error" role="alert">{error}</p>
          ) : (
            <div className="product-grid">
              {products.slice(0, 3).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="trust-bar">
        <div><ShieldCheck /><span>Trusted Quality</span></div>
        <div><MapPin /><span>Local Pickup &amp; Delivery</span></div>
        <div><Banknote /><span>Cash on Delivery</span></div>
      </section>
    </main>
  )
}
