import { Flower2, ShoppingBag, Sparkles } from 'lucide-react'
import { BackButton } from '../components/BackButton'

export default function About() {
  return (
    <main className="about-page">
      <div className="about-page-back">
        <BackButton />
      </div>
      <section className="about-hero">
        <p className="eyebrow">ABOUT [alt]</p>
        <h1>Scents for every version of you.</h1>
        <p>
          We make it easier to explore fragrance, understand your preferences, and find an everyday scent
          that feels personal.
        </p>
      </section>
      <section className="about-editorial">
        <div>
          <Flower2 />
          <h2>Our Philosophy</h2>
          <p>
            Fragrance should feel expressive, approachable, and made for real life—not reserved for
            special occasions.
          </p>
        </div>
        <div>
          <Sparkles />
          <h2>Our Mission</h2>
          <p>
            To help people discover affordable perfumes confidently through simple guidance and
            thoughtful recommendations.
          </p>
        </div>
        <div>
          <ShoppingBag />
          <h2>Our Vision</h2>
          <p>
            To become a welcoming scent community where every person can find and enjoy their signature
            fragrance.
          </p>
        </div>
      </section>
    </main>
  )
}
