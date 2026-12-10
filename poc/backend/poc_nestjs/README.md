# POC: TypeScript + NestJS

- **Date**: 2026-11-29
- **Timebox**: 2 h (respected)
- **Stack**: Node 24, TypeScript 5, NestJS 11 (Express), @nestjs/swagger 11, @nestjs/schedule 5, Jest 29

## Goal

Check that NestJS meets the backend criteria: OpenAPI generation, testability,
security tooling, and scheduler / background job support.

## What was built

| Item | Where |
|---|---|
| Server on port `8080`, overridable with the `PORT` env var | `src/main.ts` |
| `GET /ping` returns exactly `{"status":"ok"}` | `src/ping.controller.ts` |
| Scheduled job (heartbeat every 5 s) | `src/heartbeat.service.ts` (`@Interval`) |
| Tests (exact body + route present in OpenAPI) | `test/ping.spec.ts` |
| OpenAPI exported to a file | `src/export-openapi.ts` → `openapi.json` |

## Run

```bash
cd poc/backend/poc_nestjs
npm install
npm run build

npm start                 # listens on 8080
PORT=3000 npm start       # listens on 3000

curl localhost:8080/ping  # {"status":"ok"}
```

## OpenAPI

Generated **from code** through decorators (`@ApiTags`, `@ApiOkResponse`, `@ApiProperty`).

- JSON: `http://localhost:8080/openapi.json` (OpenAPI 3.0)
- Swagger UI: `http://localhost:8080/docs`
- File: `npm run openapi` → `openapi.json`

Note: without the `@ApiProperty` decorators the response schema is empty, so the
DTOs must be annotated by hand. The Nest CLI plugin can remove part of that work.

## Tests

```bash
npm test   # 2 passed
```

`@nestjs/testing` + `supertest` run the app in-process. Dependency injection
makes mocking providers easy.

## Security tooling

- `npm audit`: *found 0 vulnerabilities*.
- Also available: `helmet`, `@nestjs/throttler`, ESLint security plugins, Snyk, Dependabot.
- ➖ Large transitive dependency tree (~122 MB `node_modules`), so the supply-chain surface is big.

## Scheduler / background jobs

- In-process: `@nestjs/schedule` (cron / interval / timeout decorators). Works in this POC.
- Distributed: `@nestjs/bullmq` (BullMQ + Redis), an official module.

## Measurements

| Metric | Value |
|---|---|
| Idle RSS | ~98 MB |
| Dependencies on disk (`node_modules`) | ~122 MB |
| Lines of app code | ~70 (5 files) |

## Findings

- + Opinionated structure (modules / controllers / providers) helps a team of several people.
- + Same language as the Angular web/mobile PoC, so types can be shared.
- + Passport strategies cover most OAuth2 providers needed by AREA.
- - More boilerplate and decorators than FastAPI. OpenAPI needs explicit annotations.
- - Highest memory use of the three.
