# ClassResources
Classroom resources and widgets for Harvard Westlake

Circuit Explorer is available at `/physics/circuit-explorer`, linked from the Physics subject page. It uses the existing admin style guide and runs entirely in the browser.

Build and deploy this checkout to Firebase project `learnhwcircuits`:

```sh
cd app
npm ci
npm test -- src/widgets/physics/circuit-explorer/model.test.ts
npm run build
cd ..
firebase deploy --only hosting --project learnhwcircuits
```

The build writes to `public/` alongside the existing static widgets. Firebase rewrites support direct links to the Physics page and Circuit Explorer.
