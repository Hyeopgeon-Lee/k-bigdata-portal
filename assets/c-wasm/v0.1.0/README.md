# C17 browser compiler assets
Upstream: cppstudio-io/wasm-clang-runtime v0.1.0 release, Clang/LLD 22.1.8.
Run `node scripts/prepare-c-wasm-assets.mjs` in a network-enabled build environment to obtain the three .gz artifacts and manifest. The script requires and verifies release SHA-256 digests from GitHub, records SHA-256 for each file, and validates the WASM magic. The code never fetches executable assets from a third-party origin at runtime.
Only the noeh compiler/linker pair is needed for C17. The separate stdio-only WASI runner does not use upstream memfs (which had a subsequent buffer-length bug fix). Do not enable this feature in production without these assets and passing C runtime tests.


## Before deployment

1. Run the C17 WebAssembly judge QA workflow on the implementation branch. A successful run publishes the verified compressed assets and manifest as an Actions artifact.
2. Add the three verified `.gz` files and `manifest.json` to this directory on the reviewed branch (do not merge a branch lacking these assets).
3. Apply `20261130170000_c_browser_judge.sql` on staging first; verify the migration and browser workflow against staging.
4. Deploy only after the real Clang/WASI test, browser regression and DB migration verification pass.

The test set checks actual output, not algorithm or source-structure requirements. These client-side practice grades are not tamper-proof examination results. The initial runtime smoke test prevents a missing/incompatible toolchain being counted as a wrong answer.
