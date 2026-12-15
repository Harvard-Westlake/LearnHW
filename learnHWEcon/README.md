# Market Detective

An Economics market-structures widget following the unchanged `PLAN.md`. The picker includes eight cases, two for each structure:

| Structure | Cases |
| --- | --- |
| Pure competition | Land O’Lakes member dairy farm; CHS member wheat farm |
| Monopolistic competition | Starbucks neighborhood café; McDonald’s local quick-service restaurant |
| Monopoly | USPS ordinary stamped letters; SoCal Edison local electricity delivery |
| Oligopoly | Coca-Cola cola soft drinks; Boeing large passenger jets |

The farm cases explicitly describe stylized individual member farms, not the cooperatives’ branded products or trading businesses. They use price taking as a classroom benchmark.

Run `npm run dev`, then open http://localhost:5173. Node.js 22 or newer is required; the browser application has no runtime dependencies or build step.

Learning and practice have large, persistent main-page buttons. Lessons appear by default at the root URL; `#learn` and `#practice` retain the selected view on reload. Returning students can always see the learning entry while practicing. A previous “introduction seen” preference no longer hides the lessons.

Each model includes ↑/↓ price controls and six illustrated customers. Raising a wheat farm's price sends its buyers to equivalent sellers. Café price rises retain some regulars and send others to alternatives. A mobile-network price cut attracts buyers until rivals match it; an unmatched rise loses customers. Monopoly customers can reduce use without switching to an invented competitor. People move using cancellable Web Animations with stepping legs. Reduced-motion settings move them immediately without walking animations.

Every lesson has an unnumbered example graph. Curves have generous click targets, keyboard support, and equivalent labeled buttons. Selecting a line highlights it and displays a concise explanation of its shape. MR includes separate before/after sales totals and an explicit new-sale revenue minus earlier-sales loss calculation. MC and ATC explanations highlight the cost minimum. These example prices and diagrams are illustrations, not company data. Switching between learning and practice preserves saved progress and pending drawing points.

The full-width diagnosis screen offers pure competition, monopolistic competition, monopoly, and oligopoly. Correctly diagnosing a company opens a qualitative drawing canvas. Choose a colored D, MR, MC, or ATC tool and tap points. There are no axis numbers, coordinate forms, target dots, coordinate tables, or numerical results. Axes and equilibrium markers use symbolic labels. Curve explanations in the four model lessons define each term before explaining its shape. Each lesson also explains quantity, price, economic profit, and the model’s assumptions.

Before drawing, students must choose and place the axis labels: **Price / Cost / Revenue ($)** vertically and **Quantity (Q)** horizontally. Swapped labels and time labels receive specific feedback. Students can place labels using the large axis buttons or the graph itself, including keyboard controls. Curves remain locked until both labels are correct; the choices persist per company. The axes remain unnumbered.

Validation evaluates the student's drawing, not a reference graph:

- Pure competition uses horizontal, coincident D = MR. Monopolistic competition and monopoly use continuous downward-sloping D and MR. Oligopoly uses kinked demand and an MR gap.
- With downward-sloping linear demand, each MR segment shares its corresponding extended demand segment's price intercept and must be twice as steep within a small drawing tolerance. Accepted MR is aligned exactly to the student's demand intercept and double slope, so its extrapolated quantity intercept is precisely halfway to demand's. Price-taking D and MR are aligned to the same horizontal price line. Thus the straight-line MR quantity intercept is halfway to demand's intercept where applicable. MR is below demand; in the oligopoly case it has a downward gap at the kink.
- MC slopes upward and crosses U-shaped ATC at its minimum. In the oligopoly exercise it passes through the MR gap; in the other three structures output is selected where MR = MC. The monopolistic-competition cases use a short-run model, so long-run tangency is not required.
- Output and price are marked relative to the student's own curves. Shading spans the student's own price and ATC at output, and runs from the vertical axis to Q*. Profit, loss, and normal profit are supported.

Lines are fitted to the points the student actually draws. ATC uses a smooth U shape through the student's three points, with a horizontal tangent at their chosen minimum. Its rising arm flattens to avoid introducing a spurious second crossing with MC. Drawing positions use internal canvas units; tolerances allow approximate sketches without prescribing any target values. Different scales, kink positions, and ATC minima are accepted. Snapping uses existing student points or their intersections, never a hidden answer template. Undo and curve redraw remain available. Redrawing demand clears dependent MR segments to avoid stale relationships.

Coca-Cola uses the kinked-demand model of oligopoly, assuming rivals match price cuts but not price increases. It is a qualitative model, not a claim about Coca-Cola's actual pricing. Background: [OpenStax: Oligopoly](https://openstax.org/books/principles-economics-3e/pages/10-2-oligopoly), [OpenStax: Costs in the Short Run](https://openstax.org/books/principles-economics-2e/pages/7-3-costs-in-the-short-run).

USPS is a familiar legal-monopoly example only within the specified ordinary-letter market. Its exercise uses the standard single-price profit-maximizing monopoly model as a classroom simplification; actual USPS pricing is regulated and it is publicly operated. The case paragraph hints through mailboxes, the postal network, and federal entry restrictions. Source: [OpenStax: Monopoly and postal services](https://openstax.org/books/principles-microeconomics-3e/pages/9-1-how-monopolies-form-barriers-to-entry).

Validated curves, current stage, and solved cases persist in browser storage. Earlier saved graphs migrate to the current model. Previously automatic axis labels are retained for those older graphs, and MR that met the previous looser rules is aligned to demand while preserving valid completed work. New saved cases must include the required student-selected axis labels. Restarting requires confirmation. Corrupt data recovers safely. `PLAN.md` is not edited or included in implementation commits.

The styling uses LearnHW's Source Sans font, red and gold accents, warm gray background, and square buttons. Keyboard users can focus the canvas, move with arrows, and place points with Enter; Escape clears pending points.

Checks:

- `npm run check`: JavaScript syntax.
- `npm test`: relative curve geometry, multiple valid layouts, incorrect relationships, user-derived shading, profit/loss/normal profit, saved-state migration, and server checks. The server test requires localhost access.
- `npm install` and, with the server running, `npm run test:browser`: installed Chrome exercises different student sketches, desktop clicks and phone taps, feedback, persistence, migration, reset, and absence of numeric graph labels or references. Screenshots go to the system temporary directory.


Case background sources:

- [OpenStax: monopolistic competition and restaurants](https://openstax.org/books/principles-economics-2e/pages/10-1-monopolistic-competition).
- [OpenStax: Boeing–Airbus oligopoly](https://openstax.org/books/principles-economics-2e/pages/10-2-oligopoly).
- [SCE: electricity delivery and community-choice providers](https://www.sce.com/customer-service-center/help-center/rate-plans-pricing/community-choice-aggregator/cca-faq). The exercise simplifies regulated distribution into a single-price monopoly graph.
- [Land O’Lakes: member dairy producers](https://www.landolakesinc.com/who-we-are/) and [CHS: farmer ownership](https://www.chsinc.com/about-us/owners-and-investors/). Affiliation is factual; the price-taking farm scenarios are explicitly stylized teaching examples.

The browser check completes all eight cases on desktop and phone layouts and checks each company’s diagnosis feedback, drawing tools, geometry, shading, saved stage, and reset isolation. It also verifies removal of the two requested slogans.

Learning checks cover visible entry points, all price controls, actual walking animations, customer destinations, rival price matching, reset, clickable and keyboard-selectable graph curves, brief MR calculations, reduced-motion behavior, phone layout, and preserving a partially drawn curve when changing views.

Precision checks cover MR intercept and midpoint errors that passed the previous broad tolerance, exact alignment of accepted sketches, swapped/missing axis labels, per-company label persistence, and migration of earlier saved work.

## Publishing

Run `npm run build` to prepare the public files in `dist/`. The build includes only HTML, CSS, and browser modules; plans, tests, and local files are excluded. The Sites project is recorded in `.openai/hosting.json`. Publishing uses an isolated, ignored checkout in `.site-publish/`; development commits stay on `feature-branch`.

The root URL opens a choice between Practice (the primary activity) and Review / Learn. Direct links to `#practice` and `#learn` open those destinations immediately.
