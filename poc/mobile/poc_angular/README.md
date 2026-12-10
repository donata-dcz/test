# Angular PoC

Milestone 1 (Plan) demo: a list of four hard-coded workflows, each with a switch to enable or disable it. No server is required.

## Prerequisites

- Node.js and npm installed (`node --version`, `npm --version`)
- No global install needed: we use `npx`

## Run

```bash
cd poc/angular
npm install
npx ng serve
```

Then open http://localhost:4200

## Production build

```bash
npx ng build
```

Output in `dist/poc-angular/browser/`.

## Get an APK (Capacitor)

Angular alone produces a web application. To target Android, add Capacitor (installed locally in the project):

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init poc-angular com.example.pocangular --web-dir=dist/poc-angular/browser
npx ng build
npx cap add android
npx cap sync
npx cap open android     # opens Android Studio, then Build > Build APK(s)
```

If the `ng build` output folder differs, adjust `webDir` in `capacitor.config.ts`.

## Project creation (for the record)

```bash
npx @angular/cli new poc-angular    # CSS, SSR/SSG: No
```

Then replace `src/app/app.ts` with the demo version.

## Common issues

| Issue | Fix |
|---|---|
| `EACCES` with `npm install -g` | Do not install globally, use `npx` |
| `ng: command not found` | Use `npx ng ...` |
| The file is called `app.component.ts` (older Angular) | Rename the class `App` to `AppComponent` |
