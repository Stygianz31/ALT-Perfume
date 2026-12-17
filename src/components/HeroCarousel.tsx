import { CAROUSEL_INTERVAL } from '../constants'
import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { Product } from '../data/products'
import Bottle from '../components/Bottle'

const heroSlides: Array<{
  title: string
  description: string
  tone: Product['tone']
  theme: string
  placeholder: string
  image?: string
}> = [
  {
    title: 'Affordable Fragrances. Confidence Every Day.',
    description: 'Explore. Test. Find your scent.',
    tone: 'amber',
    theme: 'luxury',
    placeholder: 'Luxury collection campaign photo',
    image: '/images/hero/banner1.jpg',
  },
  {
    title: 'Elegance in Every Note',
    description: 'Soft, timeless fragrance for every day.',
    tone: 'rose',
    theme: 'elegant',
    placeholder: 'Elegant fragrance campaign photo',
    image: '/images/hero/banner2.jpg',
  },
  {
    title: 'Fresh. Modern. Unforgettable.',
    description: 'Meet a brighter side of your everyday routine.',
    tone: 'sage',
    theme: 'fresh',
    placeholder: 'Fresh and modern campaign photo',
    image: '/images/hero/banner%203.jpg',
  },
  {
    title: 'Your Scent. Your Story.',
    description: 'Choose a fragrance that feels unmistakably you.',
    tone: 'lilac',
    theme: 'signature',
    placeholder: 'Signature scent campaign photo',
    image: '/images/hero/banner4.jpg',
  },
]

export default function HeroCarousel() {
  const [activeSlide, setActiveSlide] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveSlide((current) => (current + 1) % heroSlides.length)
      }
    }, CAROUSEL_INTERVAL)
    return () => window.clearInterval(timer)
  }, [])

  return <section className="hero-carousel" aria-label="Featured fragrance campaigns" aria-roledescription="carousel">
    {heroSlides.map((slide, index) => <article
      key={slide.theme}
      className={`hero-carousel__slide hero-carousel__slide--${slide.theme}${activeSlide === index ? ' is-active' : ''}`}
      aria-hidden={activeSlide !== index}
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${heroSlides.length}`}
    >
      <div className="hero-carousel__copy">
        <p className="eyebrow">THE [alt] COLLECTION</p>
        <h2>{slide.title}</h2>
        <p>{slide.description}</p>
        <NavLink className="primary-button" to="/shop">Shop Now <ArrowRight /></NavLink>
        <span className="hero-carousel__notice">Campaign · {String(index + 1).padStart(2, '0')} / 04</span>
      </div>
      <div className={`hero-carousel__art${slide.image ? ' hero-carousel__art--photo' : ''}`} aria-hidden="true">
        {slide.image
          ? <img className="hero-carousel__image" src={slide.image} srcSet={slide.image.replace('.jpg','-768.webp') + ' 768w, ' + slide.image.replace('.jpg','-1600.webp') + ' 1600w'} width="1600" height="600" fetchPriority={index === 0 ? 'high' : 'low'} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
          : <>
              <span className="hero-carousel__halo" />
              <Bottle tone={slide.tone} large />
              <span className="hero-carousel__placeholder">{slide.placeholder}</span>
            </>}
      </div>
    </article>)}
    <div className="hero-carousel__dots" aria-label="Choose a campaign slide">
      {heroSlides.map((slide, index) => <button
        key={slide.theme}
        type="button"
        className={activeSlide === index ? 'is-active' : ''}
        aria-label={`Show slide ${index + 1}: ${slide.title}`}
        aria-pressed={activeSlide === index}
        onClick={() => setActiveSlide(index)}
      />)}
    </div>
  </section>
}
