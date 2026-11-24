# Plan: App Icon

## Scope

Implement the approved `app-icon` specification only. The root `pnpm dev` command starts Tauri; the current web favicon already points to the same Conure SVG as `AppIcon`.

## Approach

1. Use `apps/web/public/brand-mark.svg` as the single source and Tauri CLI's built-in SVG icon generator. Generate into a temporary directory first; the CLI accepts transparent SVG input.
2. Copy the generated resources used by the current desktop setup, including configured PNG/ICNS/ICO files and existing Windows tile images. Do not add the generator's unrelated iOS/Android outputs to this desktop-only project.
3. Keep `tauri.conf.json`, `AppIcon`, and the already-aligned web favicon unchanged unless verification reveals a real path/configuration mismatch.
4. Make Cargo rerun the Tauri build script when `icons/icon.icns` changes. Tauri embeds this ICNS into the macOS development context for the Dock; without a tracked build input, `pnpm dev` can continue launching an older debug binary.
5. Validate generated files and run the desktop checks/build. Restart `pnpm dev` and confirm the Dock icon uses the embedded mark.

## Components and Dependencies

| Component | Change | Dependency |
|---|---|---|
| Tauri icon assets | Regenerate from the existing brand SVG | None |
| Tauri build script | Track the development ICNS input so Cargo rebuilds the embedded Dock icon | Tauri icon assets |
| Web favicon / AppIcon | Verify alignment; no expected source change | None |
| Tauri configuration | Verify configured paths still resolve | Tauri icon assets |

## Risks and Mitigations

- **Static desktop appearance:** Native bundle icons do not follow the current web theme. Use the approved default mark color `#3B3473` and preserve transparency.
- **Generated platform files:** The CLI also emits iOS/Android outputs. Stage generation outside the repository and copy only the current desktop and Windows resources, avoiding unrelated mobile assets.
- **Stale dev executable:** Tauri embeds the macOS dev icon at compile time. Track `icon.icns` as a build-script input, then confirm `pnpm dev` recompiles and restarts the binary.
- **OS icon caching:** macOS may cache a Dock image. Restart the dev app before concluding the fix failed.
- **Unrelated worktree changes:** Only touch Tauri icon outputs if generated; preserve all other existing changes.

## Verification Checkpoints

1. Confirm generated resources exist at every configured path and are valid image/icon files.
2. Inspect representative small and large renders for glyph legibility and color.
3. Run `pnpm check:desktop` and `pnpm build:desktop`.
4. Change detection is validated: after changing `build.rs`, `pnpm dev` recompiled and restarted `target/debug/axiforge-desktop`; inspect the Dock after restart to confirm the visible mark.

## Out of Scope

- PWA installation support or PWA manifest/icons.
- New logo artwork, background treatment, or Yansha portrait as the application icon.
- Changes to user content or the `starter-assets` / `demo-stories` modules.

# Plan: Starter Assets

## Scope

Implement the approved `starter-assets` specification: one read-only official
catalog containing Yansha and her portrait, one reusable scene, and three
reusable items. Cloud and desktop users can browse the same catalog and Fork
editable copies. Catalog refreshes must preserve all user content and legacy
showcase projects. Story writing remains in the separate `demo-stories` module.

## Approach

1. Define a versioned catalog manifest with stable per-asset keys and exact
   character/scene/item data. Keep Yansha's portrait bytes in the catalog
   package and use the same catalog source to create cloud records and the
   offline desktop package.
2. Add explicit official-catalog identity to stored character, scene, and item
   records. Extend the backend and SQLite schema/contracts together; do not
   identify official rows by name, author label, or project title.
3. Seed cloud records through the existing official seed flow. Add a separate
   desktop catalog reconciliation path that runs even when the project library
   is non-empty. Reconcile only rows with a matching official key, and record
   the applied catalog version only after every entry succeeds.
4. Make official rows read-only at API and UI write boundaries. Reuse existing
   storage list/save methods and asset selectors where possible; add a shared
   Fork operation that creates a new user-owned row with a new ID and copies
   required media bytes.
5. Expose official records in the same cloud/desktop browse surface. Fork
   returns an editable personal copy; it never edits or relabels the official
   source.
6. Put Yansha's portrait in `imagePath` and `sprites.neutral`; verify offline
   rendering and AXSP export/import carries the portrait bytes. Preserve
   stable catalog references used by the showcase packages.
7. Strengthen tests around non-empty libraries, repeat/update behavior,
   collisions, protected writes, independent Forks, and portrait round-trips.

## Components and Dependencies

| Component | Change | Dependency |
|---|---|---|
| Catalog manifest and portrait | Define the versioned official content source and offline payload | None |
| Backend asset records and seed | Add official identity, read-only enforcement, and idempotent seeding | Catalog manifest |
| SQLite records and provider | Persist official identity and reconcile on desktop regardless of user-project count | Catalog manifest |
| Shared browse/Fork flow | Present official records and create editable user-owned copies | Backend and SQLite contracts |
| Showcase/AXSP integration | Ensure the character sprite and stable catalog references survive package use | Catalog manifest and provider |

Build order: catalog schema/source → cloud and desktop reconciliation →
browse/Fork UX → package integration and end-to-end verification.

## Risks and Mitigations

- **Existing local seed content:** Older `.axsp` showcase imports are personal
  copies. Keep them intact; the official catalog must use distinct identities
  and must not rewrite them.
- **Partial reconciliation:** Persist the applied catalog version only after
  all official entries and media are written. Make each entry idempotent so a
  failed run can safely resume.
- **Identity collision:** If a stable official key is already associated with
  a non-official row, report a conflict; never overwrite it.
- **Cross-platform media:** Store the portrait bytes in the offline package
  and materialize them through the existing `AssetStore` on each platform.
- **Write protection:** Enforce immutability in backend write endpoints and
  desktop storage operations, not only by hiding edit controls.
- **Scope growth:** Keep story plot and long-form script construction in
  `demo-stories`; this module delivers reusable assets and catalog behavior.

## Verification Checkpoints

1. Catalog contract tests confirm stable IDs/keys and official identity
   round-trip through HTTP and SQLite records.
2. Backend seed and desktop reconciliation tests prove repeat runs and version
   upgrades update only official entries, including with existing projects.
3. Fork tests prove source immutability and user-copy editability for character,
   scene, and item.
4. AXSP tests prove Yansha's neutral portrait bytes export and re-import, while
   showcase scene/item references resolve against the catalog.
5. Run `pnpm typecheck`, focused web/storage tests, backend seed tests,
   `pnpm check:desktop`, and `pnpm build:desktop`.

## Out of Scope

- The short tutorial and 15–30 minute long story; those belong to
  `demo-stories`.
- Rewriting/deleting existing showcase projects or personal assets.
- Changing the locked prose-to-AXS prompt.
