# Electric-field integrated verification

Run the automated physics, conversion, boundary, reducer, graph, field-sampling,
and cross-module integration tests from `app/`:

```sh
npm test
```

The browser verifier uses Node 22+ and a Chromium browser with remote debugging.
It adds no package dependencies. It requires the Vite development server because
the geometry checks load source modules. It creates and closes its own tabs;
other browser tabs are untouched. Geometry, each viewport, and lifecycle checks
use separate fixtures so the stress-test heap is released before UI journeys.
Use a separate browser profile for verification.

Start Vite in one terminal:

```sh
npm run dev -- --host 127.0.0.1 --port 5180
```

Start Chromium with WebGL and remote debugging in another terminal. For example,
on macOS, software rendering can be used on a machine without an available GPU:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless --no-first-run --no-default-browser-check \
  --user-data-dir=/private/tmp/learnhw-verification-chrome \
  --remote-debugging-port=9224 --use-angle=swiftshader \
  --enable-unsafe-swiftshader --ignore-gpu-blocklist \
  --disable-background-timer-throttling --disable-renderer-backgrounding about:blank
```

Use the equivalent Chrome/Chromium executable and temporary profile path on
other platforms. Keep the debugging endpoint local. Software WebGL verifies
application behavior; it does not establish hardware GPU performance.

Then run:

```sh
npm run verify:electric-field
```

The full matrix takes several minutes. Leave source modules unchanged during the
run so Vite hot reload does not replace a fixture while assertions are running.

Optional overrides:

```sh
npm run verify:electric-field -- \
  --url http://127.0.0.1:5180 \
  --cdp http://127.0.0.1:9224 \
  --report /private/tmp/learnhw-phase11-report.json
```

The default report is `learnhw-phase11-report.json` in the operating system's
temporary directory. A failed assertion produces a nonzero exit status and a
report containing the failure and completed checks. Missing WebGL is a failure
for the 3D suite, rather than a silently skipped test. Unavailable WebGL is
tested separately by deliberately denying context creation.

The browser matrix exercises every model at 1440, 900, 390, and 320 px, in 3D
and SVG fallback. It checks independently calculated readouts, graph selection,
fixed-Q resizing, hundredth slider keys, manual decimal precision, polarity and
neutral states, centers and boundaries, invalid-draft retention, per-model
restoration, view settings, camera input, locked axes, clipping, Fit graph, and
both resets. Geometry checks cover size/distance extremes, analytic arrows,
shell surface signs, material-only cutaways, fixed Gaussian reference measures,
framing, and disposal of each unique geometry/material and DOM label. Real
context loss and injected render failures must release 3D resources and leave
the exploration usable. Route unmount/remount checks cover resize observers,
canvas listeners, lost contexts, detached scene nodes, and fresh defaults.

Remaining manual checks: physical touch devices, Safari/Firefox, actual screen
readers, and hardware GPU behavior. Production builds and route hosting should
be checked separately; this verifier intentionally targets the development app.
