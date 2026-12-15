# Suggested accessibility changes

Audit date: December 14, 2026. Branch: `physics-sim`.

Scope: `/physics/electric-field`, its shared header/footer, and shared equation renderer. Surface mode: **Operate**, with **Read** teaching content. Preserve the approved branding, panel layout, phone stacking order, and intentionally blank scene. This is a recommendation report; no UI fixes were applied. Keep this file untracked.

## Implementation follow-up — December 14, 2026

The requested hardening pass addresses original findings **1, 2, and 4**:

- **1 — Implemented:** shared `Tex` now outputs `htmlAndMathml`, exposing MathML and retaining the hidden visual HTML branch. Browser checks cover all current consumers: physics, exponential, logarithmic, and quadratic explorers. One MathML equivalent exists per equation; colored terms, fractions, display/piecewise expressions, and dynamic presets continue to work.
- **2 — Implemented:** the shared home icon link now has `aria-label="Home"`; Chromium exposes that name on all four inspected routes.
- **4 — Implemented:** explorer form borders now use the existing opaque `--hw-secondary-black` token (`#4d4d4d`, 8.45:1 on white). Enabled numeric fields and the selector receive a solid 2 px brand-red keyboard outline with a 2 px offset, plus a matching focused border (5.26:1 on white). Existing validation styling remains. Changes are scoped to `.ef-page`; shared form tokens are unchanged.

Verification: 342 tests in 11 files pass, including three shared-renderer accessibility regressions. TypeScript, scoped ESLint, production build, Git whitespace checks, and the required post-edit Impeccable detector pass (detector returned `[]`). Chromium checked all four routes at 1440/390/320 px, their accessibility trees, actual Tab navigation, invalid-state styling, and emulated forced-color focus. Every measured equation retains identical visual dimensions when the MathML branch is temporarily removed/restored. Dynamic presets were exercised on all three math explorers. Physics has no page overflow at these widths. Screenshots from desktop physics/exponential and phone logarithmic/quadratic were inspected. Evidence: `/private/tmp/learnhw-harden-browser-report.json`, `/private/tmp/learnhw-harden-*.png`, `/private/tmp/learnhw-harden-build.log`, and `/private/tmp/learnhw-harden-detector.json`.

**Additional finding from the requested shared-consumer check:** the math explorers have existing phone overflow in shared navigation and plot tools. At 390 and 320 px, exponential/logarithmic documents measure 553 px wide and quadratic 550 px wide. Widths are identical with the new MathML removed, establishing that this is not introduced by equation output. Recommend a separate `$impeccable adapt` pass on shared navigation and math plot-toolbar wrapping; compare desktop and 320/390 px layouts. This is outside the three requested fixes and was not changed.

Actual VoiceOver/Safari and NVDA/Firefox testing remains outstanding; DOM and Chromium accessibility-tree checks do not certify spoken output. Existing build annotation/chunk-size warnings remain. This file remains untracked. The audit scores, counts, evidence, and recommendations below are the **original audit snapshot**, not a fresh score after these fixes. Other findings remain pending.

## Implementation integrity verdict

**Pass for product coherence; accessibility needs work.** The interface consistently uses charge controls, physical units, a material boundary, an observation marker, signed readouts, and model-specific labels. These are meaningful teaching elements. Impeccable’s source detector returned **zero findings** for the explorer directory; manual rendering and Chromium’s accessibility tree nevertheless revealed the issues below. A clean detector result is not accessibility certification.

## Audit health score

| Dimension | Score / 4 | Evidence |
|---|---:|---|
| Accessibility | 2 | Keyboard controls and labeling exist, but equations, an icon link, graphical alternatives, and contrast have significant gaps. |
| Performance | 3 | No animation or layout loop identified in this surface. SVG sampling is bounded. Existing build-size warnings were recorded previously; no new profiling/build performed. |
| Theming | 3 | Brand tokens and white panels are consistent. SVG colors also duplicate literal token values. A dark theme is not required by this brief. |
| Responsive design | 2 | No page overflow at six tested widths, but graph text becomes extremely small and mobile feedback is distant from controls. |
| Implementation integrity | 3 | Product-specific structure is coherent; accessibility information is lost at shared and custom component boundaries. |
| **Total** | **13 / 20** | **Acceptable: significant work needed.** |

These are scoped diagnostic scores, not a claim of WCAG conformance or a performance benchmark.

## Executive summary

**11 recommendations: P0: 0; P1: 6; P2: 5; P3: 0.** Fix the missing mathematical content and unnamed navigation link first, then graphical alternatives and contrast. Improve phone chart readability and feedback next.

## P1 — Fix before release

### 1. Expose equations to assistive technology

- **Location:** `app/src/components/tex.tsx:18`; used by the Gauss’s law panel and `Teaching.tsx`.
- **Category:** Accessibility / text alternatives.
- **Evidence:** With teaching disclosures expanded, the rendered page contains 19 `.katex` equations, zero `<math>` elements, and 19 `.katex-html[aria-hidden="true"]` containers. Chromium exposes no mathematical nodes in the inspected tree. The shared renderer explicitly requests `output: 'html'`.
- **Impact:** Students using assistive technology cannot access the equations central to the lesson. Nearby prose describes parts of the mathematics but does not replace every expression and worked substitution.
- **Standard:** [WCAG 1.1.1, Non-text Content](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html).
- **Recommendation:** Use `output: 'htmlAndMathml'`, retaining hidden visual HTML and exposing the MathML alternative. This is the [KaTeX option intended to include accessible mathematics](https://katex.org/docs/options.html). Check shared-renderer consumers and verify equations with VoiceOver/Safari and NVDA/Firefox before release.
- **Suggested command:** `$impeccable harden`.

### 2. Give the home icon link an accessible name

- **Location:** `app/src/App.tsx:110`; `HomeIcon` at line 68.
- **Category:** Accessibility / names and alt text.
- **Evidence:** The first header link has an empty accessible name in Chromium. Its only child is an SVG marked `aria-hidden="true"`.
- **Impact:** A screen reader or voice-control user encounters a link with no identifiable destination.
- **Standard:** [WCAG 4.1.2, Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html).
- **Recommendation:** Add `aria-label="Home"` to the link, or include visually hidden “Home” text. Keep the SVG decorative; the link needs the name.
- **Suggested command:** `$impeccable harden`.

### 3. Increase contrast of meaningful graph strokes

- **Location:** `app/src/widgets/physics/electric-field/FieldGraph.tsx:65`; shell limit circles at line 67; observation guide at line 68; legend stroke in `styles.css:91`.
- **Category:** Accessibility / contrast.
- **Evidence:** Blue `#539ADC` against white is **2.98996:1**, below 3:1 without rounding. Gold `#EDA300` against white is **2.13419:1**. The field curve and shell-limit outlines use blue; the dashed observation guide uses unoutlined gold.
- **Impact:** Students with low vision may struggle to distinguish the curve, shell limits, or observation guide from the plot background.
- **Standard:** [WCAG 1.4.11, Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) requires 3:1 for meaningful graphical information. The essential blue curve is a confirmed failure; strengthen the supporting gold guide at the same time.
- **Recommendation:** Preserve blue/gold roles. Give the curve and limit circles a darker accessible blue stroke token or a contrasting edge, and give the gold guide a contrasting underlay. Apply the same treatment to the legend. Choose a margin above 3:1 rather than a borderline pass.
- **Do not change:** The gold point already has a black outline and accompanying observation text. Its gold fill alone does not establish a failure.
- **Suggested command:** `$impeccable colorize`.

### 4. Make form boundaries and keyboard focus clearly visible

- **Location:** `app/src/widgets/physics/electric-field/styles.css:62`; shared focus rules in `app/src/index.css:741` and focus-ring tokens.
- **Category:** Accessibility / contrast and keyboard use.
- **Evidence:** Input/select borders compute to `rgba(77,77,77,0.2)` over white: approximately **1.38:1**. On keyboard focus, the scoped border remains this color and `outline` remains `none`. The remaining halos are approximately **1.24:1** for numeric fields and **1.45:1** for the selector against white. This was checked by tabbing through the live page, not inferred solely from CSS.
- **Impact:** It is difficult to identify editable field boundaries and locate the focused control, especially with low vision.
- **Standard:** [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) for identifying controls and author-defined focus states; [Focus Visible guidance](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) explains the connection. This is a contrast defect, not an assertion that keyboard operation is absent.
- **Recommendation:** Use a control-border token meeting 3:1 against white, and an explicit solid `:focus-visible` outline using the brand red or another passing color. Ensure the scoped field selector cannot override the focused border. Decorative separators can retain their lighter styling.
- **Suggested command:** `$impeccable harden`.

### 5. Darken the shared footer text

- **Location:** `app/src/index.css:630`, `.muted`; rendered by `app/src/App.tsx:203`.
- **Category:** Accessibility / text contrast.
- **Evidence:** Footer text is 16 px, `rgba(77,77,77,0.5)` on white. Its composited color is `#a6a6a6`, approximately **2.43:1**.
- **Impact:** The footer is hard to read for users with reduced contrast sensitivity.
- **Standard:** [WCAG 1.4.3, Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html): 4.5:1 for ordinary text. This whole footer line should not be treated as an exempt logotype.
- **Recommendation:** Use an opaque muted-text token meeting 4.5:1. The explorer’s `#4d4d4d` explanatory text already provides a passing example at approximately 8.45:1 on white. Check other `.muted` consumers before changing a shared token globally.
- **Suggested command:** `$impeccable colorize`.

### 6. Provide an accessible description of the graph’s physical behavior

- **Location:** `app/src/widgets/physics/electric-field/FieldGraph.tsx:44`, descriptions at lines 45 and 77.
- **Category:** Accessibility / graphical text alternatives.
- **Evidence:** The SVG is exposed as a slider named “Observation distance from center,” with its current distance/field and keyboard instructions. It has no accessible description of the plotted relationship. The external observation text describes only one point. Shell copy mentions a jump, but the sphere/cylinder/slab shapes and extrema lack an equivalent external summary.
- **Impact:** Students who cannot see the graph can adjust a point but miss the inside/outside relationship that sighted students learn from the curve. Slider semantics do not supply a chart alternative.
- **Standard:** [WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html) for meaningful graphical content.
- **Recommendation:** Add a model-specific text summary outside the slider: linear interior rise and inverse-square exterior fall for the sphere; zero interior and a jump for the shell; linear rise and inverse-distance fall for the cylinder; linear rise then a plateau for the slab. Include the current material boundary and peak/limit magnitude. Associate the summary through `aria-describedby` or provide a clearly labeled adjacent disclosure. A small accessible sample table would also support numerical comparison.
- **Suggested command:** `$impeccable clarify`.

## P2 — Improve in the next accessibility pass

### 7. Keep graph labels readable on phones and narrow tablets

- **Location:** `FieldGraph.tsx:44` and `styles.css:87` / mobile graph rule.
- **Category:** Responsive / readability.
- **Evidence:** SVG text is nominally 14 units but scales with the 600-unit viewBox. Measured effective sizes: **13.48 px at 1440**, **11.08 px at 1101**, **12.37 px at 900**, **9.12 px at 761**, **7.37 px at 390**, and **5.74 px at 320**. Phone screenshots confirm very small tick and axis labels.
- **Impact:** Reading the graph requires magnification even though surrounding controls and text remain legible.
- **Standard:** Readability improvement; WCAG does not prescribe a universal 14/16 px minimum. Do not label small type alone a proven WCAG failure.
- **Recommendation:** Use a responsive chart coordinate system and margins so axis text stays approximately 12–14 CSS px or larger. Reduce tick count as needed and put axis titles in regular HTML if helpful. Keep the curve, boundary, marker, and numeric alternative available. Simply increasing plot height will not fix text scaled by a narrow viewBox.
- **Suggested command:** `$impeccable adapt`.

### 8. Let repeated arrow-key steps cross the shell boundary

- **Location:** `FieldGraph.tsx:33`; shared observation validation in `exploration.ts`.
- **Category:** Accessibility / keyboard usability.
- **Evidence:** From valid `r = 0.99 m` with `R = 1 m`, ArrowRight requests `1.00`, validation rejects it, and the validated slider stays at `0.99`. Every subsequent ArrowRight requests the same invalid value. The numeric draft shows `1.00`, with a discontinuity message.
- **Impact:** Ordinary arrow-key exploration appears stuck at the shell. Page Up or numeric entry provides a workaround, so this is not a keyboard trap or total loss of keyboard access.
- **Recommendation:** For incremental keyboard movement only, skip an exact shell hit to the next valid hundredth in the movement direction, on both sides. Continue rejecting exact typed or pointer-selected shell values with an explanation. Announce the skipped undefined point once.
- **Standard:** Usability recommendation supporting keyboard exploration; no separate WCAG failure asserted because keyboard alternatives work.
- **Suggested command:** `$impeccable harden`.

### 9. Associate units and validation help with every input mechanism

- **Location:** `Controls.tsx:52`, adjacent units at line 55, native ranges at line 57.
- **Category:** Accessibility / forms.
- **Evidence:** Numeric textbox accessible names/descriptions omit `nC` and `m`; units are adjacent unassociated spans. Range controls expose units through `aria-valuetext`, but do not reference the corresponding hint/error, unlike the numeric fields.
- **Impact:** Users entering a value may have to explore adjacent content to find its units. Users focusing a native range may not receive the same persistent validation context as numeric-input users.
- **Recommendation:** Give each unit an ID and include it in the numeric input’s `aria-describedby`, or include the expanded unit in its label. Share relevant hint/error references and invalid state with the paired range. Keep unit wording concise and reference-slice definitions available.
- **Standard:** Improve programmatic relationships and instructions; numeric inputs already have labels, so this is not a missing-label allegation.
- **Suggested command:** `$impeccable clarify`.

### 10. Bring a compact live result closer to phone controls

- **Location:** `index.tsx:44`, responsive layout in `styles.css:113`, `Results.tsx`.
- **Category:** Responsive / feedback.
- **Evidence:** At 390 px, controls begin near page y=320, graph near y=1696, and the results panel near y=2143. At 320 px, results begin near y=2282. On desktop, controls and results align at y=403. The phone order matches the approved design and has no horizontal overflow.
- **Impact:** On a phone, users cannot readily see how changing charge or size affects the outputs without scrolling far from the controls. This also makes screen magnification workflows harder.
- **Recommendation:** Preserve the approved order and blank scene. Add a compact, noninteractive field/direction readout beneath the observation controls, with an optional in-page link to full results. Consider a concise debounced polite result announcement after an edit settles; avoid announcing every pointer movement or rereading the whole results panel.
- **Standard:** Usability improvement, not a reflow failure or an automatic requirement to make every updated value a live region.
- **Suggested command:** `$impeccable adapt`.

### 11. Meet the project’s 44 px touch-target goal consistently

- **Location:** `styles.css:127` range sizing; shared navigation padding in `app/src/index.css:623`.
- **Category:** Responsive / touch.
- **Evidence:** Range inputs are 32 px tall. The home target is approximately 40.8 × 31.2 px; common navigation links are about 36.8 px tall, and the brand link is 25.6 px tall. Other main controls/buttons/disclosures already meet the 44 px height goal.
- **Impact:** Smaller targets are less comfortable for students with tremor, reduced dexterity, or small-screen touch input.
- **Recommendation:** Increase actual clickable/pointer areas to at least 44 × 44 CSS px while retaining current visible thumb/icon sizes. Preserve adequate separation.
- **Standard:** This fulfills the project’s Phase 10 target and improves usability. It is **not a demonstrated WCAG 2.5.8 failure**: that AA criterion uses 24 × 24 px with exceptions. The 18 px checkbox is inside a 44 px clickable label; do not report the checkbox square alone as a failure. See [W3C target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- **Suggested command:** `$impeccable adapt`.

## Positive findings to preserve

- The favicon beside the title has `alt=""`, appropriate for a redundant decorative mark. The CSS lion background and custom select chevron are decorative and do not need alt text. No informative raster image with missing alt text was found on this route.
- Numeric inputs have explicit labels, nearby validation messages, `aria-invalid`, and descriptions. Signed charge and textual direction avoid relying on color alone.
- The graph exposes slider semantics, current distance/field, and keyboard instructions. Native controls, graph, buttons, and disclosures are reachable by Tab; disabled future scene controls are skipped. No keyboard trap was observed.
- Graph and disclosure focus outlines are strong; native browser outlines remain on links and buttons. Fix the numeric/select exception rather than replacing all working focus treatments.
- Main text is black on white; explanatory `#4d4d4d` text passes contrast. Brand red `#DA0016` against white is approximately 5.26:1, passing ordinary button text contrast.
- The black material boundary, outlined gold marker, legend labels, region text, and signed metrics reinforce color with other cues.
- The scene remains intentionally blank; adding a placeholder drawing or changing its height is outside this audit recommendation.
- No page-level horizontal overflow was measured at 1440, 1101, 900, 761, 390, or 320 px, including expanded teaching content. Wide-screen setup/scene/results alignment and approved phone stacking are maintained.
- Chromium synthesized touch successfully changed graph distance. Following a touch cancellation, keyboard input still worked. The graph has pointer capture and `touch-action: none`; no stuck gesture was observed. Physical-device behavior remains unverified.

## Patterns and limits

The strongest issues arise at component boundaries: the shared equation renderer drops accessible math, shared muted/border tokens are too faint for their current uses, and the custom graph exposes its control value without an equivalent description of the plotted content. Fix those boundaries before adding isolated ARIA labels throughout the page.

The chart’s fixed viewBox scales both text and strokes down on narrow screens. Responsive sizing must account for rendered CSS pixels, not only source font sizes.

No new performance or dark-theme changes are recommended from this audit. Current brand constraints do not call for a dark theme; literal brand colors are not intrinsically defects. Existing bundle warnings deserve separate profiling if optimization is requested.

## Recommended actions and recheck

1. **P1 — `$impeccable harden`:** Fix equation output, home-link naming, and form focus/boundaries. Verify the shared `Tex` change on other consumers.
2. **P1 — `$impeccable colorize`:** Establish passing chart/guide strokes and muted footer text while preserving the palette.
3. **P1/P2 — `$impeccable clarify`:** Supply graph behavior descriptions and consistent unit/error associations.
4. **P2 — `$impeccable harden`:** Skip undefined shell points during incremental keyboard navigation while preserving rejection for exact direct inputs.
5. **P2 — `$impeccable adapt`:** Keep chart text readable, add nearby mobile result feedback, and enlarge targets. Preserve the approved panel order.
6. **Verification — `$impeccable audit`:** Repeat contrast calculations, keyboard/touch checks, all four distributions, negative/zero charge, shell limits, locked axes, 320/390/761/900/1440 layouts, and expanded equations. Verify actual 200% browser zoom, text-spacing overrides, forced colors, VoiceOver/Safari, NVDA/Firefox, and physical iOS/Android devices.
7. **Final — `$impeccable polish`:** Check focus rings, axis text, mathematical layout, spacing, and panel consistency after the functional fixes.

You can ask me to run these one at a time, all at once, or in any order you prefer. Re-run `$impeccable audit` after fixes to reassess the score.

## Verification record

- Read current handoff, explorer source, shared renderer, navigation, and CSS; preserved all existing Phase 4 work on `physics-sim`.
- Ran Impeccable `context` once and its source detector on `app/src/widgets/physics/electric-field`; detector JSON: `/private/tmp/learnhw-a11y-detector.json` (`[]`). No UI edits made, so the post-edit detector requirement does not apply.
- Used headless desktop Chromium via CDP: rendered six viewport widths, expanded teaching disclosures, inspected the accessibility tree, tabbed through the page, reproduced shell-boundary keyboard behavior, and synthesized touch drag/cancel. This is browser/device emulation, not a physical phone test or a screen-reader session.
- Inspected full-page 1440 px and 320 px screenshots. Screenshots also captured at 390 and 761 px. Evidence: `/private/tmp/learnhw-a11y-*.png`; measurements: `/private/tmp/learnhw-a11y-report.json`.
- A follow-up at 761/768/800 px confirmed shared navigation links remain visible and wrap; an initial zero-width measurement was transient and is not reported as a defect.
- Reduced viewport to 720 px as a 200%-zoom-equivalent layout check from 1440 px. This does not replace a real browser-zoom or text-only-resize test.
- Calculated contrast from actual computed colors, alpha compositing over white, and the WCAG relative-luminance formula. Thresholds were not rounded into passing results.
- No runtime exceptions during the main audit script. No new build, test suite, axe scan, screen-reader pass, Safari/Firefox pass, forced-color test, or physical-device test was run. Prior implementation tests/build results are not represented as new audit verification.
- Recommendations only. No commits, staging, UI fixes, or deployment performed.
