import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Tex } from './tex'

// Protect the accessibility contract at the shared renderer: a visual equation
// alone is insufficient when its HTML branch is hidden from screen readers.
describe('accessible equations', () => {
  it.each([
    { name: 'inline fractions and powers', tex: String.raw`\frac{Q}{r^2}`, display: false },
    { name: 'display piecewise functions', tex: String.raw`E(r)=\begin{cases}r,&r<R\\1/r^2,&r\ge R\end{cases}`, display: true },
    { name: 'colored transformation terms', tex: String.raw`g(x)={\htmlClass{xp-term xp-term--a}{2}}x^2`, display: false },
  ])('exposes one semantic equivalent for $name', ({ tex, display }) => {
    const markup = renderToStaticMarkup(<Tex tex={tex} display={display} />)
    expect(markup.match(/<math\b/g)).toHaveLength(1)
    expect(markup).toContain('xmlns="http://www.w3.org/1998/Math/MathML"')
    expect(markup).toContain('<semantics>')
    expect(markup).toContain('<annotation encoding="application/x-tex">')
    expect(markup).toContain('class="katex-html" aria-hidden="true"')
    expect(markup).not.toContain('katex-error')
    if (display) expect(markup).toContain('display="block"')
    if (tex.includes('htmlClass')) expect(markup).toContain('class="enclosing xp-term xp-term--a"')
  })
})
