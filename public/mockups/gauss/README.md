# Gauss widget HTML mockups

Open any HTML file directly, or run `npm run dev` from `app` and visit:

- [01 · Balanced dashboard](http://127.0.0.1:5180/mockups/gauss/01-balanced.html): separate panels for the setup, scene, graph, and results.
- [02 · Scene-first workspace](http://127.0.0.1:5180/mockups/gauss/02-scene-first.html): the selected design, with Gauss’s law above the workspace, a red outline around the scene, and black outlines around setup, equation, results, graph, and teaching panels. Each outlined panel has a small drop shadow.
- [03 · Guided exploration](http://127.0.0.1:5180/mockups/gauss/03-guided.html): numbered panels and a more compact scene for classroom exploration.

The navigation at the top of each preview links to the other two options. The selected scene-first preview now uses total sphere charge Q = +1 nC, radius 1 m, and observation distance 1.5 m: E ≈ 3.994 N/C, Q_enc = +1.000 nC, and flux ≈ +112.9 N·m²/C. It keeps Q fixed during planned resizing and includes a detailed derivation in terms of enclosed charge. The two alternative previews retain their original +1 nC/m³ density-based example. Sample results use ε₀ ≈ 8.854 × 10⁻¹² F/m.

These are static design studies, not implementations of the remaining project phases. Form controls are disabled; view settings, derivations, and answer disclosures expand using native HTML. The perspective scene and graph are inline SVG. Equations were rendered to MathML with the project's installed KaTeX package, the same renderer used by `Tex`.

`mockups.css` contains a small static counterpart of the existing Style Guide tokens and primitives, allowing the previews to open without the React app. Source Sans loads from Google Fonts, with a system fallback when offline. Wide screens keep controls left, scene and graph center, and results right; phones stack those sections and teaching content in that order. Secondary view settings start collapsed.

The existing `/physics` and `/physics/electric-field` routes are unchanged.

The selected preview reuses `../../favicon.ico` beside the page title and for the browser-tab icon. Its page-wide background uses `assets/lion-olive.webp`, an unchanged copy of `src/assets/lion-olive.webp`, with the site's fixed, right-centered placement. These relative paths also work when opening the HTML directly.

The selected scene-first preview centers a compact equation box above the visualization in the middle column. The one-screen constraint has been withdrawn: scrolling is allowed, diagrams have more room, and both teaching cards are visible with derivation and answer disclosures collapsed.
