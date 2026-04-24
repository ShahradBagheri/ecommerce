import { useState, useEffect, useRef } from 'react'

export function useScrollDirection() {
  const [isVisible, setIsVisible] = useState(true)
  const prevScrollY = useRef(0)
  const currentVisibility = useRef(true)
  const lastDirection = useRef<'up' | 'down' | null>(null)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      const scrollDelta = currentScrollY - prevScrollY.current

      // Always show navbar if at top of page
      if (currentScrollY < 50) {
        if (!currentVisibility.current) {
          setIsVisible(true)
          currentVisibility.current = true
          lastDirection.current = 'up'
        }
        prevScrollY.current = currentScrollY
        return
      }

      // Hysteresis: use different thresholds for up vs down
      // Down: need to scroll 50px to hide
      // Up: need to scroll 50px to show
      const hideThreshold = 50
      const showThreshold = 50

      if (scrollDelta >= hideThreshold && lastDirection.current !== 'down') {
        lastDirection.current = 'down'
        setIsVisible(false)
        currentVisibility.current = false
      } else if (scrollDelta <= -showThreshold && lastDirection.current !== 'up') {
        lastDirection.current = 'up'
        setIsVisible(true)
        currentVisibility.current = true
      }

      // Always update prevScrollY after checking thresholds
      prevScrollY.current = currentScrollY
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  return isVisible
}
