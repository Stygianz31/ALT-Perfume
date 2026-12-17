import Skeleton from '../components/Skeleton'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { useProducts } from '../hooks/useProducts'
import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Banknote, BriefcaseBusiness, CalendarDays, Candy, Check, Cloud, Coffee, Coins, Flame, Flower2, Heart, Laptop, Leaf, Moon, ShoppingBag, Sparkles, TreePine, Waves, Wind } from 'lucide-react'
import type { Product } from '../data/products'
import { formatPeso } from '../utils/checkout'
import { filterProductsByBudget, quizBudgetOptions } from '../utils/quizBudget'
import { isRecord, readStored, writeStored } from '../utils/storage'
import { BackButton } from '../components/BackButton'
import Bottle from '../components/Bottle'
import ProductPhoto from '../components/ProductPhoto'

const quizQuestions = [
  { title: "What's your usual style?", options: ['Clean', 'Sweet', 'Fresh', 'Woody', 'Dark'] },
  { title: 'When do you usually wear perfume?', options: ['School', 'Work', 'Date', 'Everyday'] },
  { title: 'Which fragrance mood do you prefer?', options: ['Light & Airy', 'Soft & Floral', 'Natural & Fresh', 'Warm & Bold'] },
  { title: 'How strong do you like your fragrance?', options: ['Subtle', 'Moderate', 'Long-lasting'] },
  { title: 'Which setting feels most like you?', options: ['Beach', 'Garden', 'Cozy Café', 'Night Out'] },
  { title: "What's your preferred budget?", options: quizBudgetOptions },
]

const quizOptionIcons: Record<string, React.ReactNode> = {
  Clean: <Sparkles />,
  Sweet: <Candy />,
  Fresh: <Leaf />,
  Woody: <TreePine />,
  Dark: <Moon />,
  School: <BriefcaseBusiness />,
  Work: <Laptop />,
  Date: <Heart />,
  Everyday: <CalendarDays />,
  'Light & Airy': <Cloud />,
  'Soft & Floral': <Flower2 />,
  'Natural & Fresh': <Leaf />,
  'Warm & Bold': <Flame />,
  Subtle: <Cloud />,
  Moderate: <Sparkles />,
  'Long-lasting': <Wind />,
  Beach: <Waves />,
  Garden: <Flower2 />,
  'Cozy Café': <Coffee />,
  'Night Out': <Moon />,
  'Under ₱150': <Coins />,
  '₱150–₱200': <Banknote />,
  '₱200+': <Sparkles />,
}

type QuizProgress = { answers: string[]; step: number }

function isQuizProgress(value: unknown): value is QuizProgress {
  return isRecord(value) &&
    Array.isArray(value.answers) &&
    value.answers.every((answer) => typeof answer === 'string') &&
    typeof value.step === 'number' &&
    Number.isInteger(value.step) &&
    value.step >= 0 &&
    value.step < quizQuestions.length
}

const recommendationKeywords: Record<string, string[]> = {
  'bare-v': ['sweet', 'date', 'soft & floral', 'moderate', 'garden', '₱150–₱200'],
  eclaire: ['sweet', 'date', 'soft & floral', 'moderate', 'cozy café', '₱150–₱200'],
  eternity: ['clean', 'fresh', 'school', 'everyday', 'light & airy', 'natural & fresh', 'subtle', 'beach', 'under ₱150'],
  hboz: ['woody', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'lc-black': ['woody', 'dark', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'pl-sport': ['clean', 'fresh', 'school', 'everyday', 'subtle', 'beach', 'under ₱150'],
  victus: ['woody', 'dark', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'bad-boy': ['woody', 'dark', 'work', 'warm & bold', 'long-lasting', 'night out', '₱200+'],
  'ck-one': ['clean', 'fresh', 'school', 'everyday', 'light & airy', 'natural & fresh', 'subtle', 'beach', 'under ₱150'],
  eros: ['woody', 'dark', 'date', 'warm & bold', 'night out', '₱200+'],
  scandal: ['sweet', 'date', 'soft & floral', 'garden', 'moderate', '₱150–₱200'],
  'sweet-candy': ['sweet', 'date', 'light & airy', 'cozy café', 'moderate', 'under ₱150'],
}


export default function ScentQuiz() {
  const { user, authLoading } = useAuth()
  if (authLoading) return <main><Skeleton /></main>

  const storageKey = `alt-quiz-${user?.email.toLowerCase() || 'guest'}`
  return <ScentQuizContent key={storageKey} storageKey={storageKey} />
}

function ScentQuizContent({ storageKey }: { storageKey: string }) {
  const { products, loading, error } = useProducts()

  const [progress, setProgress] = useState<QuizProgress>(() => {
    const stored = readStored<QuizProgress>(
      storageKey,
      { answers: [], step: 0 },
      isQuizProgress
    )
    return { ...stored, step: Math.min(stored.step, 4) }
  })

  const { answers, step } = progress
  const [direction,setDirection]=useState(1)
  const [finished, setFinished] = useState(false)
  const { add } = useCart()

  const visibleQuestionIndices = step === 0 ? [0, 1] : [step + 1]
  const progressNumber = step === 0 ? 1 : step + 2

  const canContinue = step === 0
    ? Boolean(answers[0] && answers[1])
    : Boolean(answers[step + 1])

  const recommendation = useMemo(() => {
    const preferences = answers.map((answer) => answer.toLowerCase())
    const budget = answers[5]
    const candidates = filterProductsByBudget(products, budget)

    return candidates.reduce<Product | null>((best, product) => {
      if (!best) return product

      const score = (recommendationKeywords[product.id] || []).reduce(
        (total, keyword) =>
          total + (preferences.includes(keyword.toLowerCase()) ? 1 : 0),
        0
      )

      const bestScore = (recommendationKeywords[best.id] || []).reduce(
        (total, keyword) =>
          total + (preferences.includes(keyword.toLowerCase()) ? 1 : 0),
        0
      )

      return score > bestScore ? product : best
    }, null)
  }, [answers, products])

  const select = (questionIndex: number, option: string) => {
    const nextAnswers = [...answers]
    nextAnswers[questionIndex] = option

    const nextProgress = { answers: nextAnswers, step }
    setProgress(nextProgress)
    writeStored(storageKey, nextProgress)
  }

  const next = () => {
    setDirection(1)
    if (!canContinue) return

    if (step === 4) {
      setFinished(true)
      writeStored(`${storageKey}-result`, {
        answers,
        recommendationId: recommendation?.id ?? null,
      })
    } else {
      const nextProgress = { ...progress, step: step + 1 }
      setProgress(nextProgress)
      writeStored(storageKey, nextProgress)
    }
  }

  const back = () => {
    setDirection(-1)
    const previous = { ...progress, step: Math.max(0, step - 1) }
    setProgress(previous)
    writeStored(storageKey, previous)
  }

  if (loading) {
    return <main><Skeleton /></main>
  }

  if (error) {
    return <main className="page">{error}</main>
  }

  return (
    <main className="quiz-page">
      <BackButton />

      <div className="quiz-background-art" aria-hidden="true">
        <Bottle tone="rose" large />
        <div className="background-flower background-flower-left" />
        <div className="background-flower background-flower-right" />
      </div>

      <section className="quiz-panel">
        {!finished ? (
          <>
            <div className="quiz-progress">
              <p>{progressNumber} / {quizQuestions.length}</p>
              <div>
                <span
                  style={{
                    transform: "scaleX("+progressNumber / quizQuestions.length+")",
                  }}
                />
              </div>
            </div>

            <p className="eyebrow">SCENT PREFERENCE QUIZ</p>
            <h1>Scent Preference Quiz</h1>
            <p className="quiz-subtitle">Tell us about your style!</p>

            <div key={step} data-direction={direction} className="quiz-question-list">
              {visibleQuestionIndices.map((questionIndex) => {
                const question = quizQuestions[questionIndex]

                return (
                  <section className="quiz-question" key={questionIndex}>
                    <h2>
                      <span>{questionIndex + 1}.</span> {question.title}
                    </h2>

                    <div className={`quiz-options options-${question.options.length}`}>
                      {question.options.map((option) => (
                        <button
                          key={option}
                          className={
                            answers[questionIndex] === option
                              ? 'quiz-option selected'
                              : 'quiz-option'
                          }
                          aria-pressed={answers[questionIndex]===option} onClick={() => select(questionIndex, option)}
                        >
                          <span className="option-icon">
                            {quizOptionIcons[option] || <Sparkles />}
                          </span>
                          <span>{option}</span>
                          {answers[questionIndex] === option && (
                            <Check className="option-check" />
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                )
              })}
            </div>

            <div className="quiz-navigation">
              <button
                className="back-button"
                disabled={step === 0}
                onClick={back}
              >
                <ArrowLeft /> Back
              </button>

              <button
                className="primary-button"
                disabled={!canContinue}
                onClick={next}
              >
                {step === 4 ? 'See Result' : 'Next'} <ArrowRight />
              </button>
            </div>
          </>
        ) : (
          <div className="quiz-result">
            <p className="eyebrow">YOUR PERSONAL SCENT</p>
            <h1>
              {recommendation ? 'We found your match' : 'No match this time'}
            </h1>

            {recommendation ? (
              <div className="result-card">
                <div className="result-card__image">
                  <ProductPhoto product={recommendation} />
                </div>

                <div>
                  <h2>{recommendation.name}</h2>
                  <p>{recommendation.description}</p>
                  <strong>{formatPeso(recommendation.price)}</strong>
                  <button
                    className="primary-button"
                    disabled={(recommendation.stock_quantity ?? 0) <= 0} onClick={() => add(recommendation)}
                  >
                    {(recommendation.stock_quantity ?? 0) > 0 ? 'Add to Cart' : 'Out of stock'} <ShoppingBag />
                  </button>
                </div>
              </div>
            ) : (
              <div className="quiz-empty-state" role="status">
                <h2>
                  No fragrances match your selected budget right now.
                </h2>
                <p>
                  Try adjusting your price preference or check back when new
                  products become available.
                </p>
              </div>
            )}

            <button
              className="back-button"
              onClick={() => {
                const emptyProgress = { answers: [], step: 0 }
                setFinished(false)
                setProgress(emptyProgress)
                writeStored(storageKey, emptyProgress)
              }}
            >
              Retake Quiz
            </button>
          </div>
        )}
      </section>
    </main>
  )
}
