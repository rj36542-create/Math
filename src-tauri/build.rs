fn main() {
    println!("cargo:rerun-if-changed=src/catalog.json");
    if std::env::var_os("CARGO_FEATURE_DESKTOP").is_some() {
        #[cfg(feature = "desktop")]
        tauri_build::build();
    }
}
