import { useEffect, useRef, useState } from 'react'
import { Tex } from '../../../components/tex'

/** Keep math readable at narrow widths. Only overflowing equations enter the
 * tab order, allowing keyboard scrolling without a stop at every short formula.
 * Observe the content too: disclosure opening and font loading can change its size.
 */
export default function Equation({ tex }: { tex: string }) {
  const host = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  useEffect(() => {
    const element = host.current!
    const measure = () => setOverflow(element.scrollWidth > element.clientWidth + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    measure()
    return () => observer.disconnect()
  }, [tex])
  return <div className="equation" ref={host} tabIndex={overflow ? 0 : undefined}
    role={overflow ? 'group' : undefined}
    aria-label={overflow ? 'Equation; scroll horizontally with left and right arrow keys' : undefined}>
    <Tex tex={tex} display />
  </div>
}
