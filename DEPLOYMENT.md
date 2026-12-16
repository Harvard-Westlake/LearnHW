# Firebase Hosting deployment

Run from the repository root with the app dependencies installed:

```sh
npm --prefix app run build && firebase deploy --only hosting --project learnhwresources
```

The build compiles the React app into `public/`, alongside the existing static
resources. The `&&` runs deployment only after a successful build. Firebase
Hosting must serve `public/`; `app/` contains the development source.

Build outside Firebase's deployment hooks: the installed standalone Firebase
CLI invokes its bundled npm 8 in hooks, which currently fails with
`Cannot read properties of undefined (reading 'stdin')`. Running the build
directly uses the terminal's Node.js and npm instead.

The Hosting configuration already includes the app's route rewrites and legacy
redirects. You do not need to run `firebase init` again; initializing Hosting
again can overwrite these settings.
