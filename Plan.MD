# Electric Field and Gauss’s Law Explorer

## Summary

Build an exploratory classroom widget for calculus-based high school juniors and seniors covering uniformly charged solid spheres, thin spherical shells, infinite solid cylinders, and infinite slabs.

Connect controls, a translucent 3D scene, an adjustable Gaussian surface, a field-magnitude graph, numerical results, and optional teaching content. Preserve the completed Phase 1 and expand the plan from eight to twelve phases.

Students should learn to explain how symmetry determines field direction, calculate enclosed charge, apply Gauss’s law, and interpret field behavior inside and outside each distribution.

## Saved design reference

Use the selected [scene-first HTML mockup](app/public/mockups/gauss/02-scene-first.html) as the visual reference for future implementation. Its [README](app/public/mockups/gauss/README.md) includes viewing instructions and limitations. The [shared mockup stylesheet](app/public/mockups/gauss/mockups.css) and [lion-olive asset](app/public/mockups/gauss/assets/lion-olive.webp) are saved alongside it. The balanced and guided previews remain comparison references, not the selected design.

The mockup is a static design artifact: charge, size, and observation controls are shown but disabled, and the scene and graph are SVG illustrations. The live React widget follows the selected layout with a blank scene, validated parameter controls, per-model state, live readouts, and an interactive field graph. Phases 2–4 are complete. Teaching content remains a labeled fixed sphere example until Phase 8.

## Confirmed design and behavior

### Style and typography

Follow the existing Style Guide at `/admin`, reusing shared components and design tokens.

| Element | Treatment |
|---|---|
| Page title | Source Sans Black/900, brand black |
| Panel headings and control labels | Source Sans Semibold/600 |
| Explanations | Source Sans Regular/400 |
| Equations and mathematical notation | Existing KaTeX `Tex` component |
| Numerical readouts | Source Sans with tabular numerals |
| Electric field arrows and graph curve | `--hw-secondary-blue`, `#539ADC` |
| Gaussian surface and observation markers | `--hw-brand-gold`, `#EDA300` |
| Charged object | Black outline and neutral shading |
| Charge sign | Explicit `+` and `−` marks |
| Actions and interface accents | `--hw-brand-red`, `#DA0016` |
| Text and graph axes | `--hw-brand-black`, `#000000` |

Use white surfaces, square corners, restrained separators, and existing spacing conventions. Give gold markers black outlines where needed; use black text alongside gold and blue graphical elements.

Place the existing favicon beside the page title and use it as the browser-tab icon. Use `app/src/assets/lion-olive.webp` as the background of the entire page, fixed and right-centered, with width `min(70vw, 1100px)` and preserved aspect ratio. The static mockup uses an unchanged local copy of that image for direct-file and static-host viewing. Keep white panel surfaces readable over the background.

### Layout and learning flow

- Keep controls left, scene and graph center, and results right on wide screens. Center a compact Gauss’s law panel above the sphere visualization so it is seen early. On phones, stack controls, the law panel, scene, graph, results, and teaching content; collapse secondary view settings. Scrolling is allowed; do not compress content to meet a one-screen constraint.
- Follow the selected scene-first mockup: a red outline and small drop shadow around the main visualization; black outlines and small drop shadows around setup, Gauss’s law, results, graph, and teaching/derivation panels. Retain white surfaces and square corners.
- Align setup and results with the visualization’s top edge. Put the compact law box in a separate grid row centered above the visualization, without making the side panels project upward beside it. Start the displayed equation with electric flux: Φ_E = ∯_S E · dA = Q_enc/ε₀. Include the one-sentence summary: “The net electric flux through a closed surface equals the enclosed charge divided by the permittivity of free space, ε₀.”
- Stack the full-width “Make the connection” cards vertically: detailed derivation first, distance-doubling prompt second. Let expanded explanation text use the cards’ full content width; do not retain the earlier 68ch paragraph cap. Derivations and answers start collapsed.
- Make exploration immediately available. Include optional conceptual prompts with revealable answers and expandable derivations; no grading or saved student responses.
- Use translucent materials, clear boundaries, sampled field arrows, and a fixed cutaway toggle.

### Parameters and interaction

- For the solid sphere, provide a signed total-charge Q slider and numeric input in nC instead of a volume-density control or mode toggle. Charge remains uniformly distributed throughout the sphere. Resizing preserves Q and changes the derived internal volume density Q/(4πR³/3).
- Use a signed uniform charge Q input in nC for every model, with no student-facing density or mode toggle. Q means total shell charge, charge in a fixed 1 m cylinder length, or charge in a fixed 1 m² slab column through its full thickness. The cylinder and slab remain infinite models: their internal SI inputs are Q/(1 m) and Q/(1 m²). Resizing preserves this reference charge and derives the new density.
- Remember charge, size, and observation distance separately for each model while mounted. Share display toggles across models. Reloading or remounting restores defaults.
- Adjust observation distance through a slider, numeric input, or graph selection. Scene dragging rotates the camera.
- Use nonnegative distance throughout, measured from the center, cylinder axis, or slab midplane.
- Fix and label the cylinder Gaussian length at 1 m and slab pillbox face area at 1 m².

### Technical approach and boundaries

Use React/TypeScript, shared widget components, Three.js for the scene, SVG for the graph and fallback diagram, and the existing KaTeX component for equations. Keep physics independent of rendering.

Retain `/physics` and `/physics/electric-field`. No backend, deployment, conductor models, numerical superposition, or finite-cylinder calculations are included.

## Phase 1 — Page structure and style foundation — Complete

Preserve the implemented navigation, `/physics` and `/physics/electric-field` routes, responsive panel structure, scoped styles, font weights, and direct-route hosting configuration.

**Acceptance:** Existing Phase 1 behavior remains intact. Later phases replace placeholders as their functionality becomes available.

## Phase 2 — Physics model and calculations — Complete

- Define typed models for distributions, parameters, charge-input modes, and calculation results.
- Implement pure functions for density/charge conversion, field magnitude and direction, enclosed charge, flux, and boundary classification.
- Model the shell using surface density. The solid sphere takes total charge Q as its input; derive its uniform volume density internally if needed. Other solid distributions use volume density in density mode.
- For the solid sphere, calculate enclosed charge as Q(r/R)³ for 0 ≤ r < R and Q for r ≥ R. Derive signed radial field as Qr/(4πε₀R³) inside and Q/(4πε₀r²) outside; the magnitude is the absolute value, and E(0) = 0 by symmetry.
- Calculate both shell field limits, while rejecting exact-boundary observation states in the interactive widget.
- Handle zero density, charge reversal, centers, and continuous material boundaries explicitly.

**Acceptance:** Analytic results and conversions satisfy Gauss’s law across all four models.

Implemented in `app/src/widgets/physics/electric-field/physics.ts`, with analytic checks in `physics.test.ts`. All inputs and outputs use SI units. Slab size is explicitly the half-thickness; alternative charge is C/m for the infinite cylinder and C/m² for the slab. Gaussian dimensions are fixed at 1 m and 1 m² per pillbox face. Exact shell-boundary calculations throw a descriptive `RangeError`, and `shellBoundaryLimits` exposes both limits separately. Invalid/nonfinite inputs or outputs are rejected. These functions are independent of React; controls and readouts now connect to them through Phases 3–4.

## Phase 3 — Parameter controls and exploration state — Complete

- Enable model selection, uniform charge Q input, size, and observation controls. Use charge-only controls for all models, with reference slices labeled for infinite models.
- Use size limits of 0.1–5 m and observation-distance limits of 0–15 m. Every slider steps by 0.01 and writes two decimal places to the numeric field. Manual numeric edits can retain greater precision. Round expanded charge-slider bounds outward to hundredths to preserve the step grid.
- Provide a convenient signed charge slider range of −10 to +10 in the displayed nC-based units. Numeric charge inputs accept larger finite values; expand the slider extent to include such values.
- Accept decimal inputs. Retain the last valid exploration state during incomplete or invalid edits, with a nearby validation message. Reject values that produce nonfinite calculations.
- Keep total or reference-slice charge Q fixed when resizing every model; derive volume/surface density internally.
- Retain per-model settings and implement Reset all.

**Acceptance:** Resizing preserves uniform charge Q, model switching restores its settings, sliders use hundredth increments, and invalid edits never corrupt the validated setup.

Implemented typed exploration state in `exploration.ts` and enabled controls in `Controls.tsx`. Each model retains its validated distribution, observation, numeric drafts, and validation messages while mounted. Decimal/scientific entries and expanded charge slider ranges are supported; incomplete or invalid entries preserve the last valid setup. Every model starts at +1 nC in charge mode; the UI has no density selector. Q for infinite models is defined over a fixed reference slice, and resizing preserves it. Slider actions round to two decimals while manual drafts retain their precision. Size and distance limits, nonfinite calculation rejection (including field extrema), and exact shell-boundary rejection apply to every edit. Reset all restores all model defaults and sphere selection. Numeric fields use text inputs with decimal keyboards so unfinished strings can remain visible without browser sanitization. Scene controls remain disabled for later scene phases; sphere teaching content is explicitly labeled a fixed example. Phase 4 now connects graph/readouts to this validated state.

Verification: 325 tests across 9 files pass, including 29 exploration-state cases. TypeScript, scoped ESLint, production build, and whitespace checks pass. Headless Chrome verified 0.01 keyboard steps on every slider for all four models, two-decimal slider drafts, charge-only labels, expanded bounds on the hundredth grid, invalid drafts, fixed-Q resizing, shell rejection, and Reset all. Widths 1440, 900, 390, and 320 px have no document overflow, runtime exceptions, or KaTeX errors; the scene remains blank. Desktop and phone screenshots were inspected. Build output is in `/private/tmp/learnhw-charge-controls-build`; existing dependency annotation and chunk-size warnings remain.

## Phase 4 — Results and interactive field graph — Complete

- Display field magnitude, textual direction, signed enclosed charge, and signed flux with explicit units and readable numerical formatting.
- Plot field magnitude against nonnegative distance, with a blue curve, dashed black material boundary, and gold observation marker.
- Support graph selection and dragging, synchronized with the observation control.
- Start with automatic axes and provide an axis-lock option. Locked plots clip overflow, indicate off-screen values, and offer “Fit graph” to unlock and rescale.
- Render shell branches separately. An exact-boundary input or graph selection retains the previous valid observation and explains that a different distance is required.
- Display a zero-field graph without dividing by a zero axis range.

**Acceptance:** Controls, results, and graph agree for every valid state, including neutral charge and shell-boundary attempts.

Implemented live `Results.tsx` and interactive SVG `FieldGraph.tsx`, backed by pure graph sampling/formatting helpers in `graph.ts`. Readouts show magnitude, direction, signed enclosed charge, and signed flux with units, region, and infinite-model Gaussian dimensions. The graph samples the analytic functions, includes material peaks, and separates shell branches with open one-sided limit endpoints. Pointer selection/dragging and keyboard selection share the observation reducer’s hundredth rounding and validation. Invalid shell observations retain previous results and marker and show an explanation. Automatic axes handle neutral and extreme finite charge; axis lock preserves both ranges across edits/model changes, clips overflowing graphics, and explains off-screen values. Fit graph and Reset all restore automatic axes. The scene remains blank; teaching remains a labeled fixed example.

Verification: all 339 tests across 10 files pass (14 graph/formatting cases added). TypeScript, scoped ESLint, production build, and whitespace checks pass. Headless Chrome verified all-model live readouts, negative/neutral charge, centers, pointer dragging, keyboard synchronization, shell rejection/correction, invalid drafts, frozen axes, clipping, Fit graph, model switching, and Reset all. Widths 1440/900/390/320 px have no document overflow, runtime exceptions, invalid SVG paths, or KaTeX errors, including a large numeric charge. Desktop and 390 px screenshots were inspected. Artifacts: `/private/tmp/learnhw-phase4-build`, `/private/tmp/learnhw-phase4-browser-report.json`, and `/private/tmp/learnhw-phase4-*.png`. Existing dependency annotation and chunk-size build warnings remain. No commit or deployment created.

## Phase 5 — Solid-sphere 3D foundation

- Build the Three.js lifecycle, responsive canvas, camera rotation, zoom, and Reset view.
- Render a translucent charged sphere with clear outlines, sparse illustrative charge signs, a gold Gaussian surface, and radius labels.
- Start in an exterior perspective view with arrows, charge signs, and Gaussian surface enabled; cutaway disabled.
- Connect geometry to validated exploration state and dispose of resources on unmount.

**Acceptance:** Interior and exterior observation states remain synchronized with the controls and readouts.

## Phase 6 — Remaining 3D geometries

- Add the thin shell, infinite solid cylinder, and infinite slab with appropriate Gaussian surfaces.
- Center the cylinder Gaussian surface on the axis and the slab pillbox on the midplane.
- Add continuation indicators and visible infinite-model labels.
- Preserve recognizable object and Gaussian boundaries when their surfaces overlap.
- At zero observation distance, explain the degenerate Gaussian surface rather than drawing a misleading finite surface.

**Acceptance:** Every scene distinguishes the charged material from the mathematical Gaussian surface and identifies display truncations.

## Phase 7 — Field arrows, cutaways, and scene clarity

- Sample field arrows at multiple distances, using the physics functions for direction and magnitude.
- Use a compressed arrow-length scale with an explicit legend; omit zero-field arrows.
- Add a fixed geometry-appropriate cutaway toggle that clips the charged object while retaining the full Gaussian surface.
- Add shared toggles for arrows, charge signs, Gaussian surface, and cutaway.
- Use neutral materials and explicit signs for charge polarity; retain the same blue and gold roles when charge reverses.
- Ensure translucent layers remain legible from different camera angles.

**Acceptance:** Scene features communicate direction and structure without implying that illustrative signs represent individual physical charges.

## Phase 8 — Derivations and conceptual prompts

- Add detailed expandable derivations ordered as symmetry → Gaussian-surface choice → enclosed charge → flux integral → field → physical interpretation and numerical check.
- For the solid sphere, use total signed charge Q and enclosed charge Q_enc(r), rather than volume density, as the derivation’s starting quantities. Explain the uniform-charge volume fraction (r/R)³ inside, all charge enclosed outside, the constant signed radial field on a concentric Gaussian sphere, and why the flux integral reduces to E_r 4πr². Show the algebra leading to the interior and exterior expressions.
- Distinguish signed radial field E_r from field magnitude |E_r|. Explain positive/negative/zero charge, the zero-field center without dividing by zero area, continuity at r = R, fixed-Q resizing, and a worked example with SI substitutions and units.
- Include interior/exterior expressions, direction explanations, and contributing versus noncontributing Gaussian faces.
- Explain fixed-Q resizing and derived density for every distribution, shell discontinuity, and infinite-model assumptions. For cylinder/slab derivations, define Q using the fixed 1 m length / 1 m² column and show how that reference measure cancels in the field calculation.
- Provide prompts with revealable answers covering centers, boundaries, resizing, charge reversal, and Gaussian-dimension cancellation.
- Expand the exterior distance-doubling prompt mathematically: show E(2r) = E(r)/4, A(2r) = 4A(r), and Φ_E(2r) = Φ_E(r) = Q/ε₀ using signed radial field for flux. Work through the +1 nC example at 1.5 m and 3 m, explain the exterior assumption, and contrast doubling when both distances are inside.
- Explain that rendered cylinder and slab ends introduce no physical end effects.

**Acceptance:** Teaching content matches the selected distribution and its uniform charge Q definition.

## Phase 9 — 2D fallback and rendering resilience

- Provide an SVG cross-section when WebGL is unavailable or its context is lost.
- Include the charged region, Gaussian boundary, observation position, field direction, and relevant labels.
- Preserve working controls, results, graph, and teaching content.
- Show a concise explanation of the fallback.

**Acceptance:** Students can complete the core exploration without 3D rendering.

## Phase 10 — Accessibility and responsive refinement

- Provide labeled keyboard controls and interactive targets of at least 44 px.
- Make graph selection keyboard-operable and communicate validation clearly.
- Pair color with labels, signs, outlines, and line patterns.
- Verify readable equations, units, legends, and numerical values.
- Respect reduced motion; do not automatically rotate the camera.
- Refine desktop and tablet proportions and verify the confirmed mobile stacking order.

**Acceptance:** Core interactions work with keyboard input, touch, narrow screens, and the fallback diagram.

## Phase 11 — Integrated verification

- Test analytic values, conversions, charge reversal, zero charge, centers, continuous boundaries, shell limits, and flux consistency.
- Test fixed-Q resizing for every model, hundredth slider steps, manual decimal precision, per-model state restoration, invalid inputs, shell-boundary rejection, and both reset actions. Keep pure physics checks for density/charge equivalence and both resizing modes internally.
- Verify graph synchronization, axis locking, clipping indicators, and Fit graph.
- Check geometry changes, cutaways, camera interactions, fallback behavior, resizing, navigation, and rendering cleanup.

**Acceptance:** Automated physics checks and targeted interaction checks pass, with remaining limitations documented.

## Phase 12 — Final design and classroom review

- Compare typography, colors, controls, spacing, and panel hierarchy with the Style Guide.
- Review translucent scenes and diagrams for instructional clarity.
- Verify prompt answers, derivations, units, and infinite-model explanations.
- Run relevant tests, production build, and lint for changed code.
- Record completed functionality, verification evidence, and remaining limitations in this same plan.

**Acceptance:** The widget is ready for user review before deployment.

## Defaults and implementation constraints

- Start with the solid sphere in total-charge mode: radius 1 m, total charge Q = +1 nC, observation distance 1.5 m. No volume-density slider or input-mode toggle is shown for the solid sphere. Its initial exterior field magnitude is about 3.994 N/C, enclosed charge +1 nC, and electric flux +112.9 N·m²/C.
- Initialize every other model with size 1 m, observation distance 1.5 m, and uniform charge Q = +1 nC. For the cylinder, this is Q in a 1 m length (internal +1 nC/m); for the slab, Q in a 1 m² column through the full thickness (internal +1 nC/m²). No density or mode toggle is shown.
- Display graph and results immediately; keep derivations and prompt answers collapsed.
- Reset view restores only the camera. Reset all restores every model’s initial parameters, sphere selection, display toggles, automatic graph axes, and camera.
- Use SI calculations internally and Q inputs in nC. Label reference length/area explicitly for infinite models; do not imply that their entire infinite material has finite total charge. Density conversion remains supported inside the pure physics module.
- Keep widget state, physics results, and graph configuration typed and internal; no backend or public API is required.
- Complete phases sequentially and keep the explorer usable at each phase boundary.
- Preserve unrelated uncommitted work. Follow repository branch instructions unless the user explicitly requests the same branch for a task; do not commit without explicit authorization.

## Implementation status

- Phase 1 is complete: Physics navigation and routes, responsive page structure, scoped Style Guide styling, font weights, and direct-route hosting configuration.
- Phase 2 is complete: typed distributions and charge modes, SI conversions, analytic field/direction, enclosed charge, signed flux, boundary classification, shell limits, and defaults. Forty physics tests cover all four models, Gauss’s law, conversions, centers, charge reversal/zero, continuous boundaries, shell discontinuity, resizing, mode equivalence, and invalid/nonfinite calculations.
- Phase 3 is complete: validated charge-only parameter controls, fixed-Q resizing, hundredth slider increments, per-model settings and drafts, shell-boundary/overflow rejection, and Reset all. The initial density-mode UI was superseded by the user’s charge-Q refinement.
- Phase 4 is complete: live signed results, interactive magnitude graph, separate shell branches, automatic/locked axes, clipping indicators, Fit graph, and reset. Phases 5–12 remain planned; scene controls are disabled and the scene is blank.
- The selected static HTML design study is [02 · Scene-first workspace](app/public/mockups/gauss/02-scene-first.html); its layout, branding, and detailed Q-based derivation have been refined for review. These static mockups do not implement interactive functionality.
- Current user direction: implement Phase 4 on the existing `physics-sim` branch. Live graph/results are complete; preserve the approved layout, uniform Q controls, and blank scene. No commit or deployment is authorized.
