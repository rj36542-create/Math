#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "desktop")]
fn main() {
    math_mastery_lib::run_desktop();
}

#[cfg(not(feature = "desktop"))]
fn main() {
    eprintln!(
        "The desktop shell needs the `desktop` feature: run `npm run desktop:dev` or `cargo run --features desktop`."
    );
    std::process::exit(1);
}
