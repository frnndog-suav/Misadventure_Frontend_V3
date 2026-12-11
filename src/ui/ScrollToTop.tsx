import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'

const mainScroller = 'main, [role="main"], [data-main-scroll]'

function isScrolled(element: Element): boolean {
  const scrollRange = element.scrollHeight - element.clientHeight
  const threshold = Math.min(400, element.clientHeight / 2, scrollRange / 2)
  return threshold > 0 && element.scrollTop > threshold
}

export function ScrollToTop() {
  const { key } = useLocation()
  const [scroller, setScroller] = useState<Element | null>(null)

  useEffect(() => {
    function update(event?: Event) {
      const root = document.scrollingElement
      const target = event?.target
      const element = target instanceof Element ? target : root
      if (element && element !== root && !element.matches(mainScroller)) return

      const candidates = [
        element,
        root,
        ...document.querySelectorAll(mainScroller),
      ]
      setScroller(
        candidates.find((candidate) => candidate && isScrolled(candidate)) ??
          null,
      )
    }
    update()
    window.addEventListener('scroll', update, true)
    return () => window.removeEventListener('scroll', update, true)
  }, [key])

  useEffect(() => {
    if (!scroller || scroller === document.scrollingElement) return
    const observer = new MutationObserver(() => {
      if (!scroller.isConnected) setScroller(null)
    })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [scroller])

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
