Plan Iteration 1 (jessie): Taylor Series Visualizer 
- Includes set examples from a dropdown to help people understand it first
- Potentially add an option to enter in their own equation
- Will visualize step-by-step of the Taylor Series to see how it fits the function more and more accurately as the steps increase
- Will have a crash course of info at the bottom  

## Implementation plan for Taylor Series Explorer

Build a graph-first Calculus II tool under **Math → Interactive Tools**. A student should be able to choose an example, step through its partial sums, and explain how the derivatives at the center determine the terms. Keep the graph and controls usable immediately, with the crash course available below the tool.

### Layout and behavior

| Area | Design |
| --- | --- |
| Left · Controls | Use a labeled **Example** dropdown, **Previous** and **Next term** buttons, an **Order** readout, and a numeric **Probe x** input. Selecting an example loads its center, starting graph window, and initial probe, and returns to order zero. Step buttons change the order by one and are disabled at their limits. |
| Center · Graph | Plot the original function in dashed gray and the current Taylor polynomial in solid red. Mark the expansion center with the existing gold guide. Clicking or tapping the graph moves the probe, and the input provides a keyboard equivalent. Mark both values at the probe and draw a vertical segment between them. Keep the graph window fixed as the order changes so students can compare successive curves. |
| Right · Results | Show the current polynomial with the newest term highlighted, one line connecting that term to the derivative and factorial, and the function value, polynomial value, and absolute error at the probe. Show why a zero coefficient leaves the curve unchanged. |
| Below · Crash course | Use expandable sections for building terms, shifting the center, deriving one series from another, testing convergence, and estimating error. Use examples from the dropdown so students can try each idea on the same graph. |

**Default state.** Open on `exp(x)` centered at `a = 0`, with order zero and the probe at `x = 1`. Show `P₀(x) = 1`. The next two steps produce `1 + x` and `1 + x + x²/2`, moving the estimate at the probe from `1` to `2` to `2.5`. Explain that the quadratic coefficient is `f''(0)/2! = 1/2`. Moving the probe to `x = 0.2` shows the smaller error for the same quadratic closer to the center.

### Example dropdown and teaching coverage

| Example | What it demonstrates |
| --- | --- |
| Exponential `exp(x)` at zero and at one | Match successive derivatives and compare a Maclaurin series with a Taylor series centered at `a = 1`. |
| Sine and cosine | Derivatives cycle, signs alternate, and some powers have zero coefficients. The first-order cosine step leaves the constant polynomial unchanged. |
| Geometric `1/(1 − x)` | The partial sums converge for `−1 < x < 1` and diverge at both endpoints. Try the probe at `x = 0.5` and `x = 1.2` to compare error inside and outside that interval. |
| Logarithmic `ln(1 + x)` | Integrating the geometric expansion of `1/(1 + x)` gives the logarithmic series. Check the endpoints separately to get `−1 < x ≤ 1`. |
| Arctangent `arctan(x)` | Substitute `−x²` into the geometric series and integrate. The resulting series converges at both `x = −1` and `x = 1`. |
| Binomial `(1 + x)^p` | Use `p = 1/2` and `p = −1/2` to teach fractional-power coefficients and how endpoint behavior depends on the exponent. |
| Polynomial `1 + x + x²` | The Taylor series terminates and the approximation becomes exact at order two. |

In the crash course, connect order `n` to the coefficient `f^(n)(a)/n!` and explain that the Taylor polynomials are partial sums. Include substitution, term-by-term differentiation, and integration, with endpoint convergence checked separately after a transformation. Show Taylor’s inequality on the exponential example and the alternating-series bound on a suitable arctangent example. Label the measured error and the guaranteed bound explicitly. Custom equation entry remains a possible follow-up.

### Visual style

Match the current **Exponential, Quadratic, and Logarithmic Explorers**. Reuse the Harvard-Westlake palette, typography, panel surfaces, spacing, and form controls from the shared CSS. Use the existing white coordinate plane, muted grid, dashed gray function curve, solid red polynomial, and gold center guide. The dropdown, step buttons, legend, and results panel should feel like parts of the same existing tool family. Follow the shared responsive layout and keep the controls close to the graph on phones.

### Code and CSS

- Add a native React widget in `src/widgets/math/taylor-series-explorer/`, lazy-load it in `src/App.tsx` at `/math/taylor-series-explorer`, and add a standard card in `src/pages/Math.tsx`.
- Follow `src/widgets/math/exponential-explorer/index.tsx` for the panel layout. Reuse `PlotFrame`, `CoordinatePlane`, `EquationStrip`, and `Legend` from `src/components/explorer.tsx`, `Tex` for math, and the existing plane utilities for coordinate transforms. Use the existing `.xp-*` styles in `src/secondary.css` and the standard `.select`, `.input`, and `.btn` styles in `src/index.css`. On small screens, keep the dropdown and step buttons immediately above the graph.
- Keep example data and polynomial evaluation together in `math.ts`. Each example supplies its function, domain and discontinuities, center, starting view and probe, coefficients, and convergence notes. Use the same coefficients for the plotted polynomial, equation, and probe readout. Evaluate the partial sum in powers of `x − a` using Horner’s method and preserve zero coefficients in the step sequence.
- Break the function curve across domain boundaries and discontinuities. If the probe is outside the function’s domain, show **Undefined** for the function and error while still showing the polynomial value. Keep this separate from the convergence lesson, since the function can be defined where its series diverges.

### Build sequence

1. **Add the page and Math card.** Create the route and card using the existing explorer layout.
2. **Implement the exponential model.** Start with `exp(x)` centered at zero. Verify the coefficients and first three partial sums before connecting them to the UI.
3. **Plot both curves.** Render the function, current polynomial, and center guide with the shared coordinate plane and graph styles.
4. **Add the term stepper.** Update the graph, equation, and coefficient explanation together. Preserve the graph window when stepping forward or backward.
5. **Add the live probe.** Wire the graph and numeric input to the same probe position. Display both values and the absolute error at that position.
6. **Populate the example dropdown.** Add the remaining presets from the table and load each preset’s center, starting view, and probe as a single update at order zero.
7. **Handle the teaching edge cases.** Check the cosine zero term, geometric divergence outside the convergence interval, and undefined function values at domain boundaries or discontinuities.
8. **Write the crash course.** Give each section one action to try with a preset in the tool above.
9. **Verify the full widget.** Run the acceptance checks and compare the desktop and phone layouts with the existing explorers.

**First milestone.** Steps 1–5 deliver a complete exponential example. Use it to check that adding a term makes the derivative, equation, curve, and error easy to connect before expanding the catalog.

### Acceptance checks

- [ ] The card opens the widget from `/math`, and the direct route also loads.
- [ ] The default example steps through `1`, `1 + x`, and `1 + x + x²/2`. At `x = 1` the estimates are `1`, `2`, and `2.5`, and stepping back restores the previous graph and readout.
- [ ] Switching examples resets order and probe together. The cosine zero term, shifted center, terminating polynomial, and geometric divergence examples behave as described.
- [ ] The probe works by pointer and keyboard. The geometric plot breaks at `x = 1`, and the log probe shows **Undefined** at `x = −1`.
- [ ] The graph, current term, and error stay in sync across all presets. Check coefficient and partial-sum calculations with focused tests.
- [ ] Compare with the Exponential Explorer at desktop and phone widths. Check palette, typography, panel spacing, graph treatments, and step controls. Run `npm test`, `npm run lint`, and `npm run build` from `app/` after implementation.
