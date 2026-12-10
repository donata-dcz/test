# Proof of concept

The AREA proof of concept explores how the web client, application server, database, and mobile client can work together. The target is an end-to-end workflow: detect an event, execute reactions, and let the user inspect the result.

## Proof-of-concept goals

The proof of concept should reduce the main technical risks before the complete product is built:

1. Define and test the API contract consumed by both clients.
2. Discover available Services, Actions, and REActions from the server, rather than maintaining separate hard-coded client catalogues.
3. Save a workflow, validate its node structure and data references, and execute its steps in order.
4. Detect a service event through a hook and avoid processing the same event repeatedly.
5. Show workflow status and execution results in the web and mobile clients.
6. Build and run the complete proof of concept reproducibly.

The end-to-end demonstration should contain a trigger, at least two reactions, and one condition. The data model should allow workflows to grow beyond this demonstration.

## Architecture

| Component | Location | Proof-of-concept responsibility |
|-----------|----------|---------------------------------|
| Application server | `server/` | Expose the API and service catalogue; validate and execute workflows, handle hooks |
| Web client | `web/` | Authenticate, connect services, and create or edit workflows |
| Mobile client | `mobile/` | Configure the server address: list, enable or disable, and monitor workflows |


## Server poc

## Web client poc

Three one-screen prototypes (React, Vue, Angular) live in `poc/web/poc_react/`, `poc/web/poc_vue/` and `poc/web/poc_angular/`. It is one screen: pick an Action and a REAction from a fetched catalogue, in English or French, with an `axe-core` test. See the [web client decision](../project/technical-choices/Web.md).

## Mobile client poc

Both apps render the same four sample automations:

- An important email arrives → notify Discord.
- A GitHub issue is assigned → create a Notion task.
- A file is added to Drive → send a notification.
- A deadline approaches → send an email reminder.

The examples are illustrative labels, not working integrations. Each app starts with hard-coded data and toggles each workflow's enabled state locally in memory. The state resets when the app is restarted.

### Flutter

Location: `poc/mobile/poc_flutter/`

The Flutter app displays the examples in a Material list with `SwitchListTile` controls. Its state is managed by the screen widget; it does not make HTTP requests or save changes.

Run it with:

```bash
cd poc/mobile/poc_flutter
flutter pub get
flutter run
```

The Android package can be built with `flutter build apk`.

### Angular

Location: `poc/mobile/poc_angular/`

The Angular app displays the examples as cards with accessible checkbox switches. A component-local array stores each toggle state. It runs in a browser and is an interface experiment, not the planned workflow-builder web client.

Run it with:

```bash
cd poc/mobile/poc_angular
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). Create a production build with `npm run build`.
