# Market Detective

An Economics market-structures widget following the unchanged `PLAN.md`. The company picker includes Coca-Cola (cola soft drinks) and USPS (ordinary stamped-letter delivery in the United States).

Run `npm run dev`, then open http://localhost:5173. Node.js 22 or newer is required; the browser application has no runtime dependencies or build step.

The full-width diagnosis screen offers pure competition, monopolistic competition, monopoly, and oligopoly. Correctly diagnosing a company opens a qualitative drawing canvas. Choose a colored D, MR, MC, or ATC tool and tap points. There are no axis numbers, coordinate forms, target dots, coordinate tables, or numerical results. Axes and equilibrium markers use symbolic labels. The optional field guide holds background explanations.

Validation evaluates the student's drawing, not a reference graph:

- Coca-Cola uses kinked demand and an MR gap; USPS uses continuous downward-sloping demand and MR.
- Each MR segment shares its corresponding extended demand segment's price intercept and is approximately twice as steep. Thus the straight-line MR quantity intercept is halfway to demand's intercept where applicable. MR is below demand; in the oligopoly case it has a downward gap at the kink.
- MC slopes upward and crosses U-shaped ATC at its minimum. In the oligopoly exercise it passes through the MR gap; in the monopoly exercise output is selected where MR = MC.
- Output and price are marked relative to the student's own curves. Shading spans the student's own price and ATC at output, and runs from the vertical axis to Q*. Profit, loss, and normal profit are supported.

Lines are fitted to the points the student actually draws. ATC uses a smooth U shape through the student's three points, with a horizontal tangent at their chosen minimum. Its rising arm flattens to avoid introducing a spurious second crossing with MC. Drawing positions use internal canvas units; tolerances allow approximate sketches without prescribing any target values. Different scales, kink positions, and ATC minima are accepted. Snapping uses existing student points or their intersections, never a hidden answer template. Undo and curve redraw remain available. Redrawing demand clears dependent MR segments to avoid stale relationships.

Coca-Cola uses the kinked-demand model of oligopoly, assuming rivals match price cuts but not price increases. It is a qualitative model, not a claim about Coca-Cola's actual pricing. Background: [OpenStax: Oligopoly](https://openstax.org/books/principles-economics-3e/pages/10-2-oligopoly), [OpenStax: Costs in the Short Run](https://openstax.org/books/principles-economics-2e/pages/7-3-costs-in-the-short-run).

USPS is a familiar legal-monopoly example only within the specified ordinary-letter market. Its exercise uses the standard single-price profit-maximizing monopoly model as a classroom simplification; actual USPS pricing is regulated and it is publicly operated. The case paragraph hints through mailboxes, the postal network, and federal entry restrictions. Source: [OpenStax: Monopoly and postal services](https://openstax.org/books/principles-microeconomics-3e/pages/9-1-how-monopolies-form-barriers-to-entry).

Validated curves, current stage, and solved cases persist in browser storage. Earlier saved graphs migrate to the qualitative model where their relationships remain valid. Restarting requires confirmation. Corrupt data recovers safely. `PLAN.md` is not edited or included in implementation commits.

The styling uses LearnHW's Source Sans font, red and gold accents, warm gray background, and square buttons. Keyboard users can focus the canvas, move with arrows, and place points with Enter; Escape clears pending points.

Checks:

- `npm run check`: JavaScript syntax.
- `npm test`: relative curve geometry, multiple valid layouts, incorrect relationships, user-derived shading, profit/loss/normal profit, saved-state migration, and server checks. The server test requires localhost access.
- `npm install` and, with the server running, `npm run test:browser`: installed Chrome exercises different student sketches, desktop clicks and phone taps, feedback, persistence, migration, reset, and absence of numeric graph labels or references. Screenshots go to the system temporary directory.
