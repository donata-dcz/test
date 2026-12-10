# POC: Rust + Axum

- **Date**: 2026-11-30
- **Timebox**: 2 h (respected)
- **Stack**: Rust (stable), Axum 0.8.9, Tokio, Serde, OpenAPI (`openapi.yaml`)

## Goal

Check that Rust with Axum meets the backend criteria for AREA: OpenAPI generation,
testability, security tooling, and scheduler / background job support.

## What was built

| Item | Where |
|---|---|
| Server on port `8080`, overridable with the `PORT` env var | `src/main.rs` (`main()`) |
| `GET /ping` health check endpoint | `src/main.rs` |
| `GET /job` returns shared `Job` JSON state (`tick`, `id`) | `src/main.rs` (`getjob()`) |
| Background task incrementing `tick` every 1 s via `Arc<Mutex<Job>>` | `src/main.rs` (`tokio::spawn`) |
| OpenAPI spec loaded from `openapi.yaml` | `src/main.rs` (`openapi::from_path("openapi.yaml")`) |

## Run

```bash
cd poc/backend/poc_rust
cargo run                 # listens on 8080
PORT=3000 cargo run       # listens on 3000

curl localhost:8080/ping  # health check
curl localhost:8080/job   # {"tick":5,"id":"Task"}
```

## OpenAPI

Not generated from code out of the box.

- In this POC, `openapi::from_path("openapi.yaml")` loads a static `openapi.yaml` file (which threw `error: No such file or directory (os error 2)` at runtime until the file was created).

## Problems & friction encountered

- **Too many layers just to pass one struct (`Job`) to `getjob`**: To share `Job` between the background ticker and the `/job` route, we had to wrap it in `Arc<Mutex<Job>>`, add `#[derive(Clone, Serialize)]` on `Job`, `.clone()` the `Arc` when passing it to `.with_state(job.clone())`, and `.clone()` the inner `Job` inside `getjob` just to drop the `MutexGuard` and return `Json(curr_job)`.
- **Compiler & trait errors**: Forgetting to import `axum::extract::State`, passing `job` without `.clone()` into `.with_state()`, or omitting a semicolon triggered errors and execution failures.
- **Background loop placement**: Putting `job.lock().unwrap().tick += 5;` before `axum::serve(...)` without `tokio::spawn` only incremented `tick` once at boot instead of running periodically in the background.
- **Extra dependency & tooling friction**: Initial attempts with Shuttle (`cargo-shuttle`) hit DNS/API problems when all we needed was a simple local web framework.
- **Difficulty to add functionality**: Every small code edit required recompiling 

## Tests

```bash
cargo test
```

## Scheduler / background jobs

`tokio::spawn` + `tokio::time::interval` sharing state via `Arc<Mutex<T>>`

## Measurements

| Metric | Value |
|---|---|
| Compiled release binary | ~4-8 MB (single static binary) |
| Lines of app code | ~50 |

## Findings

- + Strong compile-time safety and single-binary deployment.
- - Not interesting for rapid AREA development: Having to stack `Arc`, `Mutex`, `Clone`, and `Serialize` just to pass and return a basic `Job` struct is too cumbersome
- - Slow iteration speed: Between fighting ownership/trait errors, manual OpenAPI handling, and recompiling on every change, simple endpoints will take a lot of time
- - Smaller ecosystem of API Services (Google, GitHub, Spotify, etc.) compared to Python or Node.js.