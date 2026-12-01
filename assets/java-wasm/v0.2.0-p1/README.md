# Java browser practice toolchain
Pinned WASM-OJ @wasm-oj/toolchain-java 0.2.0 (TeaVM 0.13.1); forge source revision 5a8edfb54f6acdece61c5c7129991de7392bfd4c. The three original SHA-256 digests are in scripts/prepare-java-wasm-assets.py. The shipped runtime classlib contains the portal's source-based TFormatter change for %n, non-consuming %%/%n, Java Formatter HALF_UP fixed-point rounding, and a TIllegalFormatWidthException implementation. No exercise source is rewritten. The patched Java sources are in scripts/java-wasm/ and the exact replacement class bytes (base64), final asset digests and generator are versioned.
See upstream build source and patch revisions: https://github.com/wasm-oj/forge/tree/5a8edfb54f6acdece61c5c7129991de7392bfd4c/tools/java-client
Source and license inventory: THIRD_PARTY_NOTICES.md and licenses/. The upstream project distributes OpenJDK and Android scanner components under GPL-2.0 with Classpath Exception; upstream build, sources and patches are identified in the notices. The portal additions are Apache-2.0 for TeaVM classlib source and MIT for the WASM-OJ adapter.
Compiler and student programs run entirely in isolated browser Web Workers. Only static assets are downloaded; no external compilation service, local code persistence, or LLM. Asset integrity checked against manifest. Fresh compiler and execution Workers; automatic verdicts are client-trust practice results, not secure exam grades. Java 17 teaching scope, not a complete JVM.

QA: original 100/100 answers with 311 OpenJDK-oracle input/output cases, responsive browser test widths 360/390/768/1280/1440, actual compiler at 390/1280, local PostgreSQL-shaped database tests. No claim of complete Java API compatibility. Compiler heap is released after every submission; output is limited to 12,000 bytes; each execution Worker is killed after three seconds. Fixed-output exercises have one distinct case.

Single-file launch: the original submission is preserved; the browser identifies the declared public type (if any) and a conventional Java 17 `public static void main(String[] args)` entry, then compiles the source under the matching virtual filename. Package paths, non-public launch classes and single-file helper classes are allowed. When several launch classes are present, a public launch class takes precedence; otherwise the submission must identify exactly one launch class. Nested-only entry points and multiple source files remain outside the practice scope.

### Browser cache

Public gzip files are cached per version using Cache Storage by
`js/wasm-toolchain-cache.mjs`. The pinned gzip/raw sizes and SHA-256
digests must match the checked-in manifest; corrupt entries are deleted
and fetched again. Browsers without available Cache Storage use HTTP
caching instead. No student source or result is cached by this loader.
When updating the manifest, update the matching pins and fingerprint,
increase the numeric cache revision, and run the cache unit/browser QA.
Older namespaced versions are pruned only after runtime initialization.
