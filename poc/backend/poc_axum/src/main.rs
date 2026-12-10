use axum::{Router, routing::get};
use std::net::SocketAddr;
use tokio::net::TcpListener;
use axum::Json;
use std::sync::{Arc, Mutex};
use axum::extract::State;

async fn ping() -> Json<Myjson> {
    let json = Myjson{status: "ok".to_string()};
    Json(json)
}
use serde::{Serialize};

#[derive(Serialize)]
struct Myjson{status: String}

#[derive(Clone, Serialize)]
pub struct Job {
    pub tick: i64,
    pub id: String,
}

async fn getjob(State(job): State<Arc<Mutex<Job>>>) -> Json<Job> {
    let curr_job = job.lock().unwrap().clone();
    Json(curr_job)
}

#[tokio::main]
async fn main() {
    if !std::path::Path::new("openapi.yaml").exists() {
    std::fs::write("openapi.yaml", "openapi: \n version: \ninfo: \nroutes: {}\n").unwrap();
}
    match openapi::from_path("path/to/openapi.yaml") {
    Ok(spec) => println!("spec: {:?}", spec),
    Err(err) => println!("error: {}", err)
  };
    let job = Arc::new(Mutex::new(Job{tick: 0, id: "Task".to_string()}));
    let router = Router::new().route("/ping", get(ping)).route("/job", get(getjob)).with_state(job.clone());
    let addr = SocketAddr::from(([127,0,0,1], 8080));
    let tcp = TcpListener::bind(&addr).await.unwrap();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(1));
        loop {
            interval.tick().await;
            job.lock().unwrap().tick+=5;
        }
    });
    axum::serve(tcp, router).await.unwrap();
}