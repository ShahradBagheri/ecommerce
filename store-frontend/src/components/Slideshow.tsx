import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Slide = {
  image: string
  alt?: string
  link?: string
}

type SlideshowProps = {
  slides?: Slide[]
  autoplay?: boolean
  autoplayInterval?: number
}

const defaultSlides: Slide[] = [
  { image: '/images/slide-1.jpg' },
  { image: '/images/slide-2.jpg' },
  { image: '/images/slide-3.jpg' }
]

export default function Slideshow({
  slides,
  autoplay = true,
  autoplayInterval = 5000
}: SlideshowProps): ReactElement | null {

  const validSlides = useMemo(() => {
    return slides && slides.length > 0 ? slides : defaultSlides
  }, [slides])

  const [current, setCurrent] = useState(0)
  const [prev, setPrev] = useState<number | null>(null)
  const [animating, setAnimating] = useState(false)

  const timeoutRef = useRef<number | null>(null)
  const currentRef = useRef(0)

  useEffect(() => {
    currentRef.current = current
  }, [current])

  const clearTimer = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
  }

  const scheduleNext = () => {
    clearTimer()
    if (!autoplay || validSlides.length <= 1) return

    timeoutRef.current = window.setTimeout(() => {
      goToNext()
    }, autoplayInterval)
  }

  useEffect(() => {
    scheduleNext()
    return clearTimer
  }, [autoplay, autoplayInterval, validSlides])

  const startTransition = (nextIndex: number) => {
    setPrev(currentRef.current)
    setAnimating(true)

    requestAnimationFrame(() => {
      setCurrent(nextIndex)
    })

    setTimeout(() => {
      setAnimating(false)
      setPrev(null)
    }, 500)

    scheduleNext()
  }

  const goToNext = () => {
    const next = (currentRef.current + 1) % validSlides.length
    startTransition(next)
  }

  const goToPrev = () => {
    const next = (currentRef.current - 1 + validSlides.length) % validSlides.length
    startTransition(next)
  }

  const goTo = (index: number) => {
    if (index === currentRef.current) return
    startTransition(index)
  }

  const currentSlide = validSlides[current]
  const prevSlide = prev !== null ? validSlides[prev] : null

  if (!currentSlide) return null

  return (
    <div className="relative overflow-hidden rounded-2xl shadow-xl mb-10">
      <div className="relative h-64 md:h-96 overflow-hidden">

        {/* Show previous during animation, otherwise current */}
        <img
          src={animating && prevSlide ? prevSlide.image : currentSlide.image}
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Incoming slide */}
        {animating && (
          <img
            src={currentSlide.image}
            className="absolute inset-0 w-full h-full object-cover"
            style={{
              transform: 'translateX(100%)',
              animation: 'slideIn 500ms ease forwards'
            }}
          />
        )}
      </div>

      <button
        onClick={goToPrev}
        className="absolute top-1/2 left-4 -translate-y-1/2 bg-white/80 p-3 rounded-full"
      >
        <ChevronLeft />
      </button>

      <button
        onClick={goToNext}
        className="absolute top-1/2 right-4 -translate-y-1/2 bg-white/80 p-3 rounded-full"
      >
        <ChevronRight />
      </button>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {validSlides.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            className={`w-2 h-2 rounded-full ${
              i === current ? 'bg-white scale-125' : 'bg-white/50'
            }`}
          />
        ))}
      </div>

      <style>
        {`
          @keyframes slideIn {
            from { transform: translateX(100%); }
            to { transform: translateX(0%); }
          }
        `}
      </style>
    </div>
  )
}