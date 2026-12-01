# C17 browser compiler assets
Upstream: cppstudio-io/wasm-clang-runtime v0.1.0 release, Clang/LLD 22.1.8.
Run `node scripts/prepare-c-wasm-assets.mjs` to validate the committed compressed assets and manifest against pinned upstream SHA-256 digests; if no manifest is present it obtains and verifies the three release assets in a network-enabled build environment. The script also validates the WebAssembly binaries. The code never fetches executable assets from a third-party origin at runtime.
Only the noeh compiler/linker pair is needed for C17. The separate stdio-only WASI runner does not use upstream memfs (which had a subsequent buffer-length bug fix). Do not enable this feature in production without these assets and passing C runtime tests.


## Before deployment

1. Run the C17 WebAssembly judge QA workflow on the implementation branch. It requires the committed runtime files, verifies their pinned SHA-256 digests and tests those exact bytes. A successful run publishes the verified compressed assets and manifest as an Actions artifact.
2. Confirm the three verified `.gz` files and `manifest.json` are present on the reviewed branch. They are about 27 MiB combined. Do not merge a branch lacking these assets.
3. Apply `20261130170000_c_browser_judge.sql` on staging first; verify the migration and browser workflow against staging.
4. Deploy only after the real Clang/WASI test, browser regression and DB migration verification pass.

The test set checks actual output, not algorithm or source-structure requirements. These client-side practice grades are not tamper-proof examination results. The initial runtime smoke test prevents a missing/incompatible toolchain being counted as a wrong answer.

### Browser cache

Public gzip files are cached per version using Cache Storage by
`js/wasm-toolchain-cache.mjs`. The pinned gzip/raw sizes and SHA-256
digests must match the checked-in manifest; corrupt entries are deleted
and fetched again. Browsers without available Cache Storage use HTTP
caching instead. No student source or result is cached by this loader.
When updating the manifest, update the matching pins and fingerprint,
increase the numeric cache revision, and run the cache unit/browser QA.
Older namespaced versions are pruned only after runtime initialization.
