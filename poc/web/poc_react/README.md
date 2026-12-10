# Web proof of concept

A minimal React + TypeScript + Vite page backing the web technology selection
(see `docs/developer/TechnicalChoices.md`). It is not the final web client.

The user picks an Action ("when this happens") and a REAction ("do this") and the
page shows the automation. It demonstrates three things:

- the choices come from a catalogue the page fetches (`public/about.json`), not from the code;
- the page is available in English and French (`src/locales/`);
- an `axe-core` test finds no automatic accessibility violation.

```bash
npm ci && npm run dev   # http://localhost:5173
npm test
```

Not covered: workflow builder, condition, real server, authentication, colour contrast.
