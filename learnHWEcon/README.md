# Market Detective

A market-structures widget following the original, unchanged `PLAN.md`. The first and only available case is Coca-Cola in the cola soft-drink market.

Run `npm run dev`, then open http://localhost:5173. Node.js 22 or newer is required. The widget uses native browser JavaScript and SVG, with no runtime dependencies or build step.

Read the short case paragraph and choose pure competition, monopolistic competition, monopoly, or oligopoly. The paragraph hints through rival reactions, brand preferences, and entry barriers without giving the answer. After a correct diagnosis, draw demand and marginal-revenue segments, MC, and a U-shaped ATC; mark output and price; and shade economic profit. Choose a colored D, MR, MC, or ATC tool and tap directly on the graph. Segment buttons select either part of D or MR. Short instructions and point indicators replace coordinate entry; undo, live previews, optional guide points, and a zoomed lower-MR view support drawing on phones. Keyboard users can focus the graph, move with arrow keys, and place a point with Enter. Reference values remain collapsed. Every incorrect diagnosis, curve label, slope, placement, output/price point, and shaded area receives specific feedback.

This case uses the **kinked-demand model of oligopoly**, assuming rivals match price cuts but not price increases. Demand kinks at Q = 8, P = 76; MR jumps from 52 to 12, and MC = 36 passes through the gap. The gap is shown dotted to distinguish it from an actual MR segment. ATC = 20 + Q + 64/Q is derived from the same total-cost function as MC = 20 + 2Q. Economic profit is (76 − 36) × 8 = 320. These are invented teaching values, not company financial data. Kinked demand is one possible oligopoly model and does not explain the initial price. Background: [OpenStax, Oligopoly](https://openstax.org/books/principles-economics-3e/pages/10-2-oligopoly).

Progress, current stage, solved cases, and previously validated graphs persist in this browser’s local storage under a new key, separate from the earlier labor-demand prototype. Restarting requires confirmation. Invalid saved data recovers safely. Company content is data-driven so more cases can be added after this one is reviewed; each future case will need its own graph model.

The design follows LearnHW’s Source Sans typography, #DA0016 red, #EDA300 gold, #f2f0ec background, white panels, and square buttons. Google Fonts has a system-font fallback.

Validation:

- `npm test`: economic relationships, curve and area validation, persistence, recovery, and static-server checks. The HTTP test requires localhost access.
- `npm run check`: JavaScript syntax checks.
- `npm install` then `npm run test:browser`, with the local server running: installed Google Chrome and Playwright exercise the full Coca-Cola flow, incorrect answers, mouse and touch drawing, tool selection, undo, previews, zoom, keyboard input, reloads, resets, field guide, corrupted storage, and mobile layout. Screenshots are written to the system temporary directory.
