import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import { CAROUSEL_INTERVAL } from '../constants'

const slides = [
  {
    image: 'banner1',
    label: 'The signature collection',
    title: 'Find your',
    accent: 'signature scent.',
    description: 'From soft florals to warm woods, discover a fragrance that feels like you.',
    link: '/shop',
    action: 'Shop fragrances',
  },
  {
    image: 'banner2',
    label: 'The sweet collection',
    title: 'A little',
    accent: 'sweetness.',
    description: 'Explore soft, playful scents with a warm, sweet finish.',
    link: '/shop?family=Sweet',
    action: 'Explore sweet scents',
  },
  {
    image: 'banner%203',
    label: 'The fresh collection',
    title: 'A breath of',
    accent: 'fresh air.',
    description: 'Clean citrus and green notes for an easy start to your day.',
    link: '/shop?family=Fresh',
    action: 'Explore fresh scents',
  },
  {
    image: 'banner4',
    label: 'The scent quiz',
    title: 'Meet your',
    accent: 'fragrance match.',
    description: 'Answer six quick questions to find a scent that suits your style.',
    link: '/quiz',
    action: 'Take the scent quiz',
  },
]

const motionQuery = '(prefers-reduced-motion: reduce)'

export default function HeroCarousel() {
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(() => matchMedia(motionQuery).matches)
  const [hover, setHover] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [loaded, setLoaded] = useState([0])
  const start = useRef<{ x: number; y: number } | null>(null)
  const progress = useRef<HTMLSpanElement>(null)
  const running = !paused && !hover && !hidden
  const next = (current + 1) % slides.length

  useEffect(() => {
    const media = matchMedia(motionQuery)
    const update = () => setPaused(media.matches)
    const visibility = () => setHidden(document.hidden)
    media.addEventListener('change', update)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      media.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  // Use the same clock for the progress line and slide changes, including pause/resume.
  const clock = useRef<Animation | null>(null)
  useEffect(() => {
    const line = progress.current
    if (!line || typeof line.animate !== 'function') return
    const timer = line.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: CAROUSEL_INTERVAL,
      fill: 'both',
    })
    timer.pause()
    timer.onfinish = () => setCurrent(next)
    clock.current = timer
    return () => {
      timer.onfinish = null
      timer.cancel()
    }
  }, [next])
  useEffect(() => {
    if (!running) {
      clock.current?.pause()
      return
    }
    clock.current?.play()
    const preload = window.setTimeout(() => {
      setLoaded((ids) => (ids.includes(next) ? ids : [...ids, next]))
    }, 1400)
    return () => window.clearTimeout(preload)
  }, [running, next])

  function select(index: number) {
    setPaused(true)
    const target = (index + slides.length) % slides.length
    setLoaded((ids) => (ids.includes(target) ? ids : [...ids, target]))
    setCurrent(target)
  }

  return (
    <section
      className="campaign"
      data-running={running}
      aria-label="Featured fragrances"
      aria-roledescription="carousel"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHover(true)
      }}
      onPointerLeave={() => setHover(false)}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible') && !event.target.closest('.campaign-toggle'))
          setPaused(true)
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') select(current - 1)
        if (event.key === 'ArrowRight') select(next)
      }}
      onTouchStart={({ touches }) => {
        start.current =
          touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null
      }}
      onTouchEnd={({ changedTouches }) => {
        if (!start.current) return
        const dx = changedTouches[0].clientX - start.current.x
        const dy = changedTouches[0].clientY - start.current.y
        start.current = null
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5)
          select(current + (dx < 0 ? 1 : -1))
      }}
    >
      <div aria-live={paused ? 'polite' : 'off'}>
        {slides.map((slide, index) => (
          <article
            key={slide.image}
            className="campaign-slide"
            aria-hidden={current !== index}
            inert={current !== index}
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${slides.length}`}
          >
            {(current === index || loaded.includes(index)) && (
              <img
                className="campaign-photo"
                width="1600"
                height="680"
                alt=""
                src={`/images/hero/${slide.image}.jpg`}
                srcSet={`/images/hero/${slide.image}-768.webp 768w, /images/hero/${slide.image}-1600.webp 1600w`}
                sizes="100vw"
                fetchPriority={current === index ? 'high' : 'low'}
              />
            )}
            <div className="campaign-copy">
              <p className="eyebrow">{slide.label}</p>
              <h2>
                {slide.title} <em>{slide.accent}</em>
              </h2>
              <p>{slide.description}</p>
              <div className="campaign-links">
                <NavLink className="primary-button" to={slide.link}>
                  {slide.action} <ArrowRight />
                </NavLink>
                <NavLink
                  className="campaign-secondary"
                  to={slide.link === '/quiz' ? '/shop' : '/quiz'}
                >
                  {slide.link === '/quiz' ? 'Shop all' : 'Take the quiz'}
                </NavLink>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="campaign-controls">
        <button
          type="button"
          className="campaign-toggle"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <span aria-hidden="true">0{current + 1}</span>
        <div className="campaign-track">
          {slides.map((slide, index) => (
            <button
              key={slide.image}
              type="button"
              aria-pressed={current === index}
              aria-label={`Show slide ${index + 1}: ${slide.title} ${slide.accent}`}
              onClick={() => select(index)}
            >
              {current === index && <span ref={progress} />}
            </button>
          ))}
        </div>
        <span aria-hidden="true">0{slides.length}</span>
        <button type="button" aria-label="Previous slide" onClick={() => select(current - 1)}>
          <ArrowLeft />
        </button>
        <button type="button" aria-label="Next slide" onClick={() => select(next)}>
          <ArrowRight />
        </button>
      </div>
    </section>
  )
}
