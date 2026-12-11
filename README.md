# LearnHW Molecules

This repository is configured to deploy its Vite site to the separate Firebase project `learnhwmolecules`. The Class Resources home page links to Chemistry, where the Molecule Builder appears under Interactive Tools at `/chem/molecule-builder`. That page offers an Open in new tab link to the standalone `/molecule-builder` view. The builder includes the first 54 elements (through xenon), covalent and simple ionic connections, multiple movable models, 48 built-in named structures, and same-browser workspace saving. Dragging one atom over another forms a supported bond and spaces them apart; node dragging and tapping remain available for covalent bond editing. An ionic connection hides covalent-style open nodes on its ions. The model label shows net charge for unbalanced groups and a completion hint for balanced groups that can extend. Dragging another atom onto an ionic model can extend the teaching diagram where the current connection rules allow it. This diagram does not model crystal geometry or coordination. Selecting a bond reveals an Unbond action that removes the connection but keeps both atoms. Selecting an atom highlights table elements that can bond with it under the builder's current rules, provided it has an open bond position. The catalog recognizes exact bond connections, including aluminum hydroxide `Al(OH)₃`, rather than guessing from atom counts alone. For transition metals in periods four and five, this teaching model shows one representative oxidation state per element. Technetium has no standard atomic weight, so its detail tile shows a dash. `PLAN.md` and `FLOW.md` hold the broader concept and open chemistry decisions.

## Build and deploy

From this repository's root:

```sh
cd app
npm ci
npm run build
cd ..
firebase deploy --only hosting --project learnhwmolecules
```

Run the build locally before each deploy. It writes `public/index.html` and replaces old generated files in `public/assets/` while preserving the tracked `public/static/` lessons. Firebase Hosting serves `public/` and uses the routes in `firebase.json`; it does not run a predeploy command. `public/index.html` and built assets are ignored by Git. If Firebase asks to create a default Hosting site on the first deploy, choose `learnhwmolecules` as the site ID. The expected address is `https://learnhwmolecules.web.app/` if that site ID is available.

Do not put credentials in `VITE_*` environment variables: Vite embeds their values in browser JavaScript. Keep private keys, service accounts, tokens, and `.env*` files out of Git and Hosting's `public/` directory.

If the CLI needs authentication, run `firebase login --reauth` on your own computer and retry. The local `.firebaserc` also selects `learnhwmolecules` by default; the explicit `--project` flag makes the deployment target clear.
