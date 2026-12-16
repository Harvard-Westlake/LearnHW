# Electric Field and Gauss’s Law Explorer

## Summary

Build an exploratory classroom widget for calculus-based high school juniors and seniors covering uniformly charged solid spheres, thin spherical shells, infinite solid cylinders, and infinite slabs.

Connect controls, a translucent 3D scene, an adjustable Gaussian surface, a field-magnitude graph, numerical results, and optional teaching content. Preserve the completed Phase 1 and expand the plan from eight to twelve phases.

Students should learn to explain how symmetry determines field direction, calculate enclosed charge, apply Gauss’s law, and interpret field behavior inside and outside each distribution.

## Saved design reference

Use the selected [scene-first HTML mockup](app/public/mockups/gauss/02-scene-first.html) as the visual reference for future implementation. Its [README](app/public/mockups/gauss/README.md) includes viewing instructions and limitations. The [shared mockup stylesheet](app/public/mockups/gauss/mockups.css) and [lion-olive asset](app/public/mockups/gauss/assets/lion-olive.webp) are saved alongside it. The balanced and guided previews remain comparison references, not the selected design.

The mockup is a static design artifact: charge, size, and observation controls are shown but disabled, and the scene and graph are SVG illustrations. The live React widget follows the selected layout with interactive 3D scenes for all four distributions, validated parameter controls, per-model state, live readouts, and an interactive field graph. Phases 2–9 are complete. Teaching derivations and distance-doubling prompts follow the selected distribution, with numerical checks from the validated current setup. Phase 8 includes revealable conceptual prompts and worked SI numerical substitutions; Phase 9 adds live SVG cross-sections when WebGL is unavailable or lost.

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

## Phase 5 — Solid-sphere 3D foundation — Complete

- Build the Three.js lifecycle, responsive canvas, camera rotation, zoom, and Reset view.
- Render a translucent charged sphere with clear outlines, sparse illustrative charge signs, a gold Gaussian surface, and radius labels.
- Start in an exterior perspective view with arrows, charge signs, and Gaussian surface enabled; cutaway disabled.
- Connect geometry to validated exploration state and dispose of resources on unmount.

**Acceptance:** Interior and exterior observation states remain synchronized with the controls and readouts.

Implemented `SphereScene.tsx` and `sphereGeometry.ts` using Three.js, OrbitControls, and DOM radius labels. The initial exterior perspective shows neutral translucent material with black great-circle outlines, six sparse illustrative charge signs, a gold translucent/dashed Gaussian sphere, a gold observation point, labeled red center-to-radius/observation measurement lines in the first/second octants respectively, without boxed text, and blue direction arrows sampled at the observation radius. Geometry uses validated SI values and is scaled uniformly to fit without changing physical proportions. Interior/exterior, boundary overlap, charge reversal, neutral charge, and r = 0 are handled explicitly. Arrow lengths are labeled illustrative; multiple-distance sampling, magnitude compression, and cutaway remain Phase 7.

Pointer/touch rotation, wheel/pinch zoom, keyboard rotation/zoom, responsive canvas/labels, and Reset view are enabled. The three available view toggles survive model switching; Reset all restores their defaults and camera alongside exploration/graph state. Other models show a clear scene placeholder until Phase 6. Rendering occurs only on changes. Updates dispose replaced geometry/materials; unmount removes labels, observers, listeners, controls, renderer resources, and the WebGL context. Unavailable/lost WebGL shows a status message while controls/graph/results remain usable; the full SVG fallback remains Phase 9. Added matching Three.js type definitions as a development dependency.

Verification: all 342 existing tests, TypeScript, scoped ESLint, production build, and Git whitespace checks pass. Headless Chrome with software WebGL verified pointer rotation/wheel zoom, keyboard rotation/zoom, camera-only reset, Reset all, interior readout agreement, fixed-Q resizing/invalid drafts, polarity/neutral states, Gaussian toggle persistence, coincident/zero-radius states, repeated scene mounting, geometry dimensions, reversed arrow orientations, and disposal events. Checked 1440/900/390/320 px at interior, exterior, zero, coincident, and extreme size/distance ratios: no page overflow, nonfinite label transforms, KaTeX errors, or runtime exceptions. Desktop/390 px screenshots inspected. WebGL-unavailable and forced context-loss states preserve controls/results. Artifacts: `/private/tmp/learnhw-phase5-browser.mjs`, `/private/tmp/learnhw-phase5-browser-report.json`, `/private/tmp/learnhw-phase5-*.png`, `/private/tmp/learnhw-phase5-build`, and `/private/tmp/learnhw-phase5-build.log`. No physical-device, hardware-GPU, Safari/Firefox, or real screen-reader checks. Build retains dependency annotation and >500 kB chunk warnings, including the shared Three/OrbitControls chunk (~576 kB). No commit or deployment.


## Phase 6 — Remaining 3D geometries — Complete

- Add the thin shell, infinite solid cylinder, and infinite slab with appropriate Gaussian surfaces.
- Center the cylinder Gaussian surface on the axis and the slab pillbox on the midplane.
- Add continuation indicators and visible infinite-model labels.
- Preserve recognizable object and Gaussian boundaries when their surfaces overlap.
- At zero observation distance, explain the degenerate Gaussian surface rather than drawing a misleading finite surface.

**Acceptance:** Every scene distinguishes the charged material from the mathematical Gaussian surface and identifies display truncations.

Implemented the shared `DistributionScene.tsx` lifecycle and `distributionGeometry.ts` for a thin shell, infinite solid cylinder, and infinite slab. Shell signs lie on the charged surface, with an explicit empty-interior explanation. The coaxial Gaussian cylinder is centered on the axis, radius r and fixed length 1 m, with ends at ±0.5 m. The slab pillbox is centered on the midplane, faces at ±r and 1 m² per face. All geometry stays in metres and scales uniformly for display. The infinite material has black continuation arrows and visible truncation/no-end-effects explanations; its displayed length/width does not change Gaussian reference dimensions. Solid black material outlines and depth-independent dashed gold Gaussian boundaries distinguish coincident surfaces. At r = 0 no finite Gaussian mesh is rendered, and model-specific text explains the collapse and zero field. All models share validated controls, view toggles, keyboard/pointer camera input, Reset view, and resource cleanup. Cutaway and multiple-distance field sampling remain Phase 7.

Scene equation refinement: each visualization ends with its object-specific field-magnitude equation, including interior/exterior branches. The shell shares the sphere exterior formula and explicitly has E = 0 inside, with no value assigned at its discontinuous boundary. Infinite-model equations retain fixed reference length L = 1 m or column area A = 1 m². SI-unit and polarity notes accompany accessible KaTeX/MathML. TypeScript, scoped lint, whitespace, and all-model browser checks at 1440/390/320 px pass without equation/page overflow or runtime/KaTeX errors.

Verification: all 342 existing tests, TypeScript, scoped ESLint, production build, and Git whitespace checks pass. Software-WebGL Chrome checked 71 model/size/distance geometry combinations for fixed Gaussian dimensions/centering, shell signs on the surface, zero-distance omission, finite coordinates, framing, and disposal. A narrow-cylinder continuation-arrow framing issue found by the assertions was corrected, then the geometry checks passed. All four models passed interactions at 1440/900/390/320 px: live edits, interior/exterior/zero/boundary states (shell-boundary rejection), negative/neutral charge, camera keyboard controls, shared toggles, resets, finite label transforms, and no page overflow or runtime exceptions. Follow-up checks confirmed invalid drafts preserve the scene and Gaussian-toggle persistence across models/reset. Desktop and 390 px screenshots inspected, including cylinder/slab coincident-boundary states and near-shell-boundary states. Removed crowded in-canvas reference-dimension labels; fixed dimensions remain visible in controls and scene explanations. Artifacts: `/private/tmp/learnhw-phase6-browser.mjs`, `/private/tmp/learnhw-phase6-browser-report.json`, `/private/tmp/learnhw-phase6-final.mjs`, `/private/tmp/learnhw-phase6-*.png`, `/private/tmp/learnhw-phase6-build`, and `/private/tmp/learnhw-phase6-build.log`. Final label/CSS refinements passed scoped lint and production build (including TypeScript); the existing test suite was run before these presentation-only refinements. No hardware-GPU, physical-device, Safari/Firefox, or real screen-reader checks. Build retains dependency annotation and >500 kB chunk warnings. No staging, commit, or deployment.

## Phase 7 — Field arrows, cutaways, and scene clarity — Complete

- Sample field arrows at multiple distances, using the physics functions for direction and magnitude.
- Use a compressed arrow-length scale with an explicit legend; omit zero-field arrows.
- Add a fixed geometry-appropriate cutaway toggle that clips the charged object while retaining the full Gaussian surface.
- Add shared toggles for arrows, charge signs, Gaussian surface, and cutaway.
- Use neutral materials and explicit signs for charge polarity; retain the same blue and gold roles when charge reverses.
- Ensure translucent layers remain legible from different camera angles.

**Acceptance:** Scene features communicate direction and structure without implying that illustrative signs represent individual physical charges.

Implemented `fieldSamples.ts` with shared analytic sampling at 0.35, 0.7, 1.25, and 1.8 times material size, plus the current nonzero observation distance. Shell-boundary and zero-field samples are omitted. Blue arrows use signed physics results and a logarithmic length scale normalized to the largest sampled magnitude in the current view; the visible legend states the formula and explains rescaling after edits. Charge reversal preserves lengths/colors and reverses directions. At r = 0, arrows at other distances remain visible while the Gaussian surface collapses. Framing includes the outer samples.

The shared Cutaway toggle starts off, persists across model changes and Reset view, and resets with Reset all. `cutaway.ts` clips a fixed quarter from sphere/shell/cylinder material and half of the slab display. Neutral solid cross-sections and black rims expose structure; the thin shell has open rims and no filled cross-section. Signs in the opening are omitted. Only charged-material meshes/outlines receive clipping, preserving full Gaussian surfaces, measurements, arrows, and physics. Origin-centered clipping planes remain fixed through uniform scene scaling and camera rotation. Existing transparency/depth-write and dashed Gaussian outlines are retained.

Verification: all 348 tests pass, including six new sampling cases for analytic agreement, multiple distances, reversal, neutral charge, shell exclusion, center observations, and exterior trends. TypeScript, scoped ESLint, production build, and Git whitespace checks pass. Software-WebGL Chrome passed 426 geometry/polarity/size/distance/cutaway combinations, checking finite/framed geometry, analytic arrow values, omission/reversal, material-only clipping, and disposal. All models passed interactions at 1440/900/390/320 px with no page overflow, KaTeX errors, rendering failure, or runtime exceptions. Shared cutaway persistence, both resets, all toggles, invalid-draft retention, and camera keyboard rotation were checked. Desktop and phone cropped scene screenshots inspected. Artifacts: `/private/tmp/learnhw-phase7-browser.mjs`, `/private/tmp/learnhw-phase7-report.json`, `/private/tmp/learnhw-phase7-visual.mjs`, `/private/tmp/learnhw-phase7-*.png`, and `/private/tmp/learnhw-phase7-build`. Existing dependency annotation/chunk-size build warnings remain. No hardware-GPU, physical-device, Safari/Firefox, or actual screen-reader pass. No commit or deployment.


## Phase 8 — Derivations and conceptual prompts — Complete

- Add detailed expandable derivations ordered as symmetry → Gaussian-surface choice → enclosed charge → flux integral → field → physical interpretation and numerical check.
- For the solid sphere, use total signed charge Q and enclosed charge Q_enc(r), rather than volume density, as the derivation’s starting quantities. Explain the uniform-charge volume fraction (r/R)³ inside, all charge enclosed outside, the constant signed radial field on a concentric Gaussian sphere, and why the flux integral reduces to E_r 4πr². Show the algebra leading to the interior and exterior expressions.
- Distinguish signed radial field E_r from field magnitude |E_r|. Explain positive/negative/zero charge, the zero-field center without dividing by zero area, continuity at r = R, fixed-Q resizing, and a worked example with SI substitutions and units.
- Include interior/exterior expressions, direction explanations, and contributing versus noncontributing Gaussian faces.
- Explain fixed-Q resizing and derived density for every distribution, shell discontinuity, and infinite-model assumptions. For cylinder/slab derivations, define Q using the fixed 1 m length / 1 m² column and show how that reference measure cancels in the field calculation.
- Provide prompts with revealable answers covering centers, boundaries, resizing, charge reversal, and Gaussian-dimension cancellation.
- Expand the exterior distance-doubling prompt mathematically: show E(2r) = E(r)/4, A(2r) = 4A(r), and Φ_E(2r) = Φ_E(r) = Q/ε₀ using signed radial field for flux. Work through the +1 nC example at 1.5 m and 3 m, explain the exterior assumption, and contrast doubling when both distances are inside.
- Explain that rendered cylinder and slab ends introduce no physical end effects.

**Acceptance:** Teaching content matches the selected distribution and its uniform charge Q definition.

Selected-shape derivation refinement (implemented at user request): `Derivation.tsx` now supplies all four models with symmetry, Gaussian-surface choice, enclosed-charge fractions, flux-integral reduction, signed-field algebra, polarity/zero charge, center/boundary behavior, and fixed-Q resizing explanations. The shell explicitly derives zero interior field and distinct one-sided boundary limits. Cylinder length and slab face-area cancellation are explicit, with no physical effects from displayed ends/edges. A numerical check uses current validated model/size/charge/distance values and the shared physics calculator. `Teaching.tsx` also switches its distance-doubling prompt: exterior sphere/shell 1/r², cylinder 1/r, slab constant; signed flux stays fixed in each case. Both disclosures start collapsed and close on a model change. Removed the fixed-sphere disclaimer. Phase 8 completion adds five model-specific revealable prompts covering centers, boundaries, fixed-Q resizing and derived density, charge reversal/zero, and Gaussian-dimension cancellation (or the distinction between zero flux and zero field for spheres). Answers reset closed on model changes. The derivation includes live SI substitutions for enclosed charge, signed field, and flux, with symmetry used at zero distance. The distance-doubling answer includes a clearly labeled independent +1 nC worked example at 1.5 m and 3 m for every model.

Verification: all 342 tests, TypeScript, scoped ESLint, production build, and Git whitespace checks pass. Chromium checked all four shapes at 1440/390/320 px with both teaching disclosures expanded: correct model text and equations, no KaTeX errors/page overflow/runtime exceptions, collapsed disclosures on shape changes, and live examples matching all three result readouts after edits. Negative/neutral charge, centers, and invalid drafts preserve agreement with validated state. Desktop cylinder and 320 px shell/cylinder/slab screenshots inspected. Phone equation sizing and two-line algebra improve readability while retaining the existing horizontal equation scrolling where needed. Artifacts: `/private/tmp/learnhw-derivation-browser.mjs`, `/private/tmp/learnhw-derivation-report.json`, `/private/tmp/learnhw-derivation-*.png`, `/private/tmp/learnhw-derivation-build`, and `/private/tmp/learnhw-derivation-build.log`. Final math/CSS refinements passed browser checks, scoped lint, and build (including TypeScript); the full suite passed before those presentation refinements. Existing build annotation/chunk-size warnings remain. No physical-device or actual screen-reader pass. No staging, commit, or deployment.

Phase 8 completion verification: all 348 existing tests, TypeScript, scoped ESLint, production build, and Git whitespace checks pass. Chromium checked all four models at 1440/900/390/320 px, all seven teaching disclosures (initial collapse, model-change reset, keyboard activation), worked-example values, live readout agreement under negative/neutral charge and center/boundary observations, and invalid-draft retention. No page overflow, KaTeX errors, or runtime exceptions. Desktop/phone screenshots reviewed; new numerical substitutions use multiple lines to reduce equation scrolling. Artifacts: `/private/tmp/learnhw-phase8-browser.mjs`, `/private/tmp/learnhw-phase8-report.json`, `/private/tmp/learnhw-phase8-visual.mjs`, `/private/tmp/learnhw-phase8-*.png`, and `/private/tmp/learnhw-phase8-build`. Existing dependency annotation/chunk-size build warnings remain. No physical-device, Safari/Firefox, hardware-GPU, or actual screen-reader check. No commit or deployment.

## Phase 9 — 2D fallback and rendering resilience — Complete

- Provide an SVG cross-section when WebGL is unavailable or its context is lost.
- Include the charged region, Gaussian boundary, observation position, field direction, and relevant labels.
- Preserve working controls, results, graph, and teaching content.
- Show a concise explanation of the fallback.

**Acceptance:** Students can complete the core exploration without 3D rendering.

Implemented `FallbackScene.tsx` with responsive, accessible SVG central sections for all four models. The diagrams use validated parameters, shared analytic field samples and compressed lengths, black material boundaries, neutral solid shading/empty shell interiors, explicit polarity signs, dashed gold Gaussian boundaries, gold observations, red size/distance lines, and model-specific labels. Slab observations use perpendicular distance from the midplane; cylinder reference length extends out of the transverse plane. Zero-radius Gaussian boundaries are omitted, shell interior samples have no arrows, and neutral charge has no arrows/signs. Arrows, signs, and Gaussian visibility follow shared settings. The fallback shows a full section and explains that camera/cutaway controls apply to 3D. Controls, graph keyboard selection, results, teaching, per-model settings, invalid-draft retention, and resets remain live.

`DistributionScene.tsx` switches to SVG on unavailable WebGL, context loss, or a renderer exception, stops further renders, and disposes the failed runtime, including canvas, labels, observer, controls, listeners, scene resources, and renderer. No automatic context-recovery loop is introduced; a fresh page/mount can initialize 3D again.

Verification: all 348 existing tests, TypeScript, scoped ESLint, production build, and Git whitespace checks pass. Chromium checks passed all four models at 1440/900/390/320 px with WebGL deliberately unavailable: live values, negative/neutral charge, center/inside/outside/boundary states, shell-boundary rejection, fixed-Q resizing, invalid drafts, toggles, both resets, graph keyboard selection, finite SVG attributes, no overflow, no KaTeX errors, and no runtime exceptions. Genuine software-WebGL context loss preserves values and removes the failed canvas/labels. Desktop and phone screenshots reviewed. Additional checks passed genuine context loss for each model, minimum/maximum sizes, center/near-center/maximum distances, out-of-range draft retention, and a simulated renderer exception with no uncaught exceptions. Artifacts: `/private/tmp/learnhw-phase9-browser.mjs`, `/private/tmp/learnhw-phase9-report.json`, `/private/tmp/learnhw-phase9-resilience.mjs`, `/private/tmp/learnhw-phase9-resilience-report.json`, `/private/tmp/learnhw-phase9-*.png`, `/private/tmp/learnhw-phase9-build`, and `/private/tmp/learnhw-phase9-build.log`. Existing dependency annotation/chunk warnings remain. No hardware-GPU, physical-device, Safari/Firefox, or actual screen-reader check. No commit or deployment.

## Phase 10 — Accessibility and responsive refinement (complete)

- Provide labeled keyboard controls and interactive targets of at least 44 px.
- Make graph selection keyboard-operable and communicate validation clearly.
- Pair color with labels, signs, outlines, and line patterns.
- Verify readable equations, units, legends, and numerical values.
- Respect reduced motion; do not automatically rotate the camera.
- Refine desktop and tablet proportions and verify the confirmed mobile stacking order.

**Acceptance:** Core interactions work with keyboard input, touch, narrow screens, and the fallback diagram.

Implemented 44 px range targets and explicit focus indicators for buttons, ranges, checkboxes, and overflowing equations; checkbox labels and disclosures retain their 44 px targets. Numeric controls associate units, hints, and persistent live validation regions, and explain that invalid drafts preserve the validated exploration. A polite, atomic results summary exposes the current field, direction, enclosed charge, and flux. Shared distance-key handling supports arrow/page/home/end keys and skips the undefined shell surface in the requested direction; typed and pointer boundary attempts still use normal validation.

The graph now reflows its coordinates to its panel width while keeping 14 px axis text, with visible legends and unchanged solid/dashed/point encodings. Touch taps and horizontal drags select distance; vertical swipes scroll the page without changing the selection. Teaching and scene equations have a 16 px minimum container font and use a shared `Equation.tsx`: only overflowing formulas enter the tab order, with named keyboard scrolling. Tablet results use three metric columns; mobile retains setup → law → scene/graph → results → teaching. Reduced motion disables inherited transitions/animations and root smooth scrolling on this route; the demand-rendered camera never rotates automatically.

Verification: all 353 tests (including five distance-key regression cases), scoped ESLint, TypeScript/production build, and Git whitespace checks pass. Chromium checked every model at 1440/1101/1100/900/768/760/390/320 px with WebGL unavailable: keyboard sliders/graph/disclosures/toggles, shell crossings, validation recovery, live-region associations, 44 px effective targets, readable equation/graph sizing, confirmed mobile order, and no page overflow, KaTeX errors, or runtime exceptions. Synthesized Chromium touch checks passed all four models with software WebGL and with SVG fallback: graph taps/horizontal drags, vertical page swipes preserving distance, native charge-range drags, keyboard equation scrolling, and both resets. Software-WebGL camera keyboard rotation/zoom, touch rotation/pinch zoom, and absence of automatic motion passed under reduced motion. Desktop/phone screenshots reviewed; tablet rendering, accessibility-tree slider names, keyboard focus, and reduced-motion root scrolling were checked separately. Artifacts: `/private/tmp/learnhw-phase10-*.mjs`, `/private/tmp/learnhw-phase10-*-report.json`, `/private/tmp/learnhw-phase10-report.json`, `/private/tmp/learnhw-phase10-*.png`, `/private/tmp/learnhw-phase10-build`, and `/private/tmp/learnhw-phase10-build.log`. Existing dependency annotation/chunk warnings remain. No hardware-GPU, physical-device, Safari/Firefox, or actual screen-reader checks. No commit or deployment.

## Phase 11 — Integrated verification (complete)

- Test analytic values, conversions, charge reversal, zero charge, centers, continuous boundaries, shell limits, and flux consistency.
- Test fixed-Q resizing for every model, hundredth slider steps, manual decimal precision, per-model state restoration, invalid inputs, shell-boundary rejection, and both reset actions. Keep pure physics checks for density/charge equivalence and both resizing modes internally.
- Verify graph synchronization, axis locking, clipping indicators, and Fit graph.
- Check geometry changes, cutaways, camera interactions, fallback behavior, resizing, navigation, and rendering cleanup.

**Acceptance:** Automated physics checks and targeted interaction checks pass, with remaining limitations documented.

Added nine cross-module tests in `integration.test.ts`. Validated reducer journeys feed physics, automatic axes/graph branches, and analytic field samples; an independent Gauss-law calculation checks the outputs through manual precision, fixed-Q resizing, polarity/neutral states, centers, near-boundaries, invalid drafts, model restoration, reset, and keyboard crossings of the shell jump. Existing tests retain analytic values, density/charge conversions and equivalence, continuous boundaries, shell limits, flux consistency, and both internal resizing modes.

Added the dependency-free `npm run verify:electric-field` command and [repeatable browser setup instructions](app/scripts/electric-field/README.md). The Node 22+ DevTools harness runs geometry, each viewport, and lifecycle checks in separate owned tabs, closes them, bounds headless frame waits, and writes a JSON report with stage/input diagnostics on failure. It requires Vite and a separately started local Chromium browser; it fails rather than silently skipping missing WebGL. No production UI, physics, or design changes were needed in Phase 11.

Final verification: all 362 tests in 13 files, scoped TypeScript ESLint, script syntax checks, TypeScript/production build, and Git whitespace checks pass. The final Chromium report passes all 32 model/viewport/renderer journeys (four models × 1440/900/390/320 px × software WebGL/SVG fallback). Independently calculated live readouts agree after edits; hundredth slider keys, manual precision, fixed-Q resizing, negative/neutral charge, centers and boundaries, shell rejection, invalid-draft retention, per-model restoration, graph synchronization/locked axes/clipping/Fit graph, shared view toggles, camera rotation/zoom, resizing, and both resets pass. Actual browser-dispatched mouse/touch drags and vertical page swipes pass for all models in both renderers at 390 px, preserving observation distance during vertical swipes. No page overflow, KaTeX errors, nonfinite labels, or uncaught application exceptions were found.

Geometry checks pass 414 size/distance/polarity/cutaway combinations and 29,592 resource-disposal checks: finite/framed vertices, analytic arrow values and polarity, shell signs on the surface, signs excluded from cutaways, full Gaussian surfaces, fixed 1 m cylinder length and centered 1 m² pillbox faces, collapsed Gaussian omission, unique geometry/material disposal once per scene, label removal, and cleared scene groups. Three actual Home → Physics → explorer cycles verify no retained scene nodes, active scene resize observers, or tracked canvas listeners, released contexts, and restored mount defaults. Genuine context loss for all four models and an injected draw failure switch to live SVG, retain readouts, and release failed 3D resources.

Artifacts: `/private/tmp/learnhw-phase11-report.json`, `/private/tmp/learnhw-phase11-build`, and `/private/tmp/learnhw-phase11-build.log`. Initial long single-tab runs encountered browser transport timeout/disconnects without recorded application exceptions; the final isolated-fixture run passes. One failed transport report is preserved at `/private/tmp/learnhw-phase11-transport-failure.json`. Prolonged uninterrupted single-tab stress remains unverified; physical devices/touch hardware, hardware GPU performance, Safari/Firefox, actual screen readers, and production route hosting also remain outside these checks. Existing dependency annotation/chunk warnings remain. No staging, commit, or deployment. Phase 12 is next.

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
- Phase 4 is complete: live signed results, interactive magnitude graph, separate shell branches, automatic/locked axes, clipping indicators, Fit graph, and reset. Phase 5 is complete: synchronized solid-sphere 3D geometry, illustrative signs/direction arrows, Gaussian sphere, responsive camera controls, view toggles, Reset view, and resource cleanup. Phase 6 is complete: shell, cylinder, and slab scenes, centered Gaussian surfaces, infinite-material continuation/truncation labels, overlap clarity, and degenerate-surface handling. Phase 7 is complete: analytic multiple-distance field arrows, logarithmic length legend, and shared material cutaways with intact Gaussian surfaces. Phase 8 is complete: selected-shape derivations, live SI substitutions, distance-doubling worked examples, and revealable conceptual prompts. Phase 9 is complete: live SVG fallback for every model on unavailable/lost WebGL, with failed-renderer cleanup. Phase 10 is complete: accessible controls/validation/results, keyboard-safe shell crossings, reflowing graph, readable keyboard-scrollable equations, tablet/mobile refinement, touch/page-scroll handling, and reduced motion. Phase 11 is complete: reproducible integrated physics/state/graph tests, browser journeys for both renderers, geometry/disposal checks, navigation cleanup, and rendering-failure recovery. Phase 12 remains planned.
- The selected static HTML design study is [02 · Scene-first workspace](app/public/mockups/gauss/02-scene-first.html); its layout, branding, and detailed Q-based derivation have been refined for review. These static mockups do not implement interactive functionality.
- Current user direction: implement Phase 11 while explicitly staying on `misc-adds`, preserving the existing uncommitted Phase 10 work and design. Phase 11 integrated verification is complete; Phase 12 final design/classroom review is next. No commit or deployment is authorized.
