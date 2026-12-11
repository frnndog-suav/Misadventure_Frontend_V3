import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'

export function ScrollToTop() {
  const { pathname } = useLocation()
  const [scroller, setScroller] = useState<Element | null>(null)

  useEffect(() => {
    function update(event?: Event) {
      const root = document.scrollingElement
      const target = event?.target
      const element = target instanceof HTMLElement ? target : root
      if (!element) return
      if (
        element !== root &&
        !element.matches('main, [role="main"], main > .editor-page')
      )
        return
      const threshold = Math.min(400, element.clientHeight / 2)
      setScroller(
        element.scrollTop > threshold && threshold > 0 ? element : null,
      )
    }
    update()
    window.addEventListener('scroll', update, true)
    return () => window.removeEventListener('scroll', update, true)
  }, [pathname])

  if (!scroller?.isConnected) return null
  return createPortal(
    <button
      type="button"
      className="scroll-to-top"
      onClick={() => {
        const reduced = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches
        scroller.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
      }}
    >
      Voltar ao topo ↑
    </button>,
    document.body,
  )
}
