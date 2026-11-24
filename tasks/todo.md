> 执行路线与进度台账：`docs/PLAN-core-experience.md`。本文件只记录已完成的实现任务，不作为路线图。

# Tasks: App Icon

- [x] Regenerate Tauri desktop icon assets from the existing Conure SVG.
  - Acceptance: every current desktop/Windows icon asset uses the approved `#3B3473` mark on transparency; unrelated iOS/Android assets are not added.
  - Verify: inspect output files, dimensions, and representative renders.
  - Files: `apps/desktop/src-tauri/icons/*`
- [x] Validate Tauri configuration and desktop build.
  - Acceptance: all configured icon paths resolve and Tauri checks/build pass.
  - Verify: `pnpm check:desktop` and `pnpm build:desktop`.
  - Files: `apps/desktop/src-tauri/tauri.conf.json` (read-only unless a mismatch is found)
- [x] Confirm the Dock displays the rebuilt development icon.
  - Acceptance: after `pnpm dev` recompiles `target/debug/axiforge-desktop`, the Dock icon visually matches the web `AppIcon`; favicon remains aligned.
  - Verify: user confirmed the Dock icon is now correct on 2026-11-22.
  - Files: `apps/web/public/favicon.svg` (read-only unless a mismatch is found)
- [ ] Keep future icon edits consistent across the repository.
  - Acceptance: one authoritative icon source generates or validates the web glyph/SVGs and every Tauri platform/size asset.
  - Verify: changing the source and running the generator/check leaves no stale icon files; Tauri config paths resolve.
  - Files: `apps/web/src/shared/components/brand-icons/BrandIconConure.tsx`, `apps/web/public/brand-mark.svg`, `apps/web/public/favicon.svg`, `apps/desktop/src-tauri/icons/*`, generator/check to be added when icon artwork is next changed.

# Tasks: Official Tutorial & Sprite Viewer

- [x] Task: Ship one official tutorial story for first launch.
  - Acceptance: a playable `.axsp` tutorial uses Yansha, the official repair-shop scene, and the three starter items; it teaches dialogue, narration, choices, sprite show/hide, and endings.
  - Verify: `pnpm --filter @axiforge/web exec vitest run src/shared/storage/seedPlayable.test.ts` covers the tutorial's scenes, beats, endings, portrait bytes, actors, and choice targets.
  - Files: `apps/web/public/seeds/tutorial-echo.axsp`, `apps/web/public/seeds/manifest.json`, `apps/web/src/shared/storage/seedTutorial.test.ts`.
  - Done: the source AXS is the single input; the build tool parses it into the package (`axsSource` included) with Yansha embedded and the portrait asset. The manifest lists the tutorial first for new installs. Cloud seed parity is not part of this task (desktop starter catalog).
  - Depends on: Wiring Yansha's portrait into starter projects.
- [x] Task: Make sprite variants viewable at full size.
  - Acceptance: every sprite thumbnail, and every official catalog image, opens a large preview; the gallery card grows with the image instead of cropping it; Esc/backdrop closes.
  - Verify: component test asserts the view affordance and empty state; `pnpm gates` and `pnpm e2e:desktop` stay green.
  - Files: `apps/web/src/features/character/components/CharacterSpriteGallery.tsx`, `apps/web/src/shared/components/ImageLightbox.tsx`, `apps/web/src/shared/components/starter/StarterCatalogSection.tsx`.
- [x] Task: Let users pick and crop the character avatar from a sprite.
  - Acceptance: card/detail avatars fall back from main portrait to `sprites.neutral`/any sprite; uploading only a sprite no longer leaves the avatar empty; a visible "调整头像" entry opens source/focus/zoom controls.
  - Verify: `CharacterAvatar.test.ts`; E49 clicks 调整头像 into the avatar editor and deletes the personal character.
  - Files: `apps/web/src/features/character/components/CharacterAvatar.tsx`, `apps/web/src/features/character/components/editor/SpriteEditor.tsx`, `apps/web/src/features/character/pages/CharacterDetailPage.tsx`, `apps/web/src/features/character/pages/EditCharacterPage.tsx`, `backend/app/domains/character/schemas.py`.
- [x] Task: Allow deleting personal characters on desktop.
  - Acceptance: personal characters can be deleted from the detail page in both desktop and cloud; official records stay read-only.
  - Verify: storage contract delete case; E49 deletes a real local character and returns to an empty list with zero `/api/v1`.
  - Files: `packages/editor-core/src/storage/types.ts`, `memory.ts`, `sqlite/sqliteProvider.ts`, `apps/web/src/shared/storage/httpStorageProvider.ts`, `apps/web/src/shared/hooks/useCharacters.ts`.
- [x] Task: Add scene states/sub-scene images.
  - Acceptance: a scene asset can carry multiple named states with images; official echo-shop scene ships four states; the detail page shows/preview them and the editor manages them.
  - Verify: SQLite asset-pool round-trip test; backend starter-catalog seed test; `starterCatalog` desktop sync test; `pnpm gates`.
  - Files: `backend/app/domains/assets/{models,schemas}.py`, `backend/alembic/versions/20261122_006_scene_states.py`, `packages/editor-core/src/storage/{records.ts,sqlite/assetPool.ts,sqlite/backend.ts}`, `apps/web/src/features/studio/pages/SceneAssetDetailPage.tsx`, `apps/web/public/media/scenes/*.jpg`.
- [x] Task: Make the official story openable as a script (and keep a presentation page in docs).
  - Acceptance: the tutorial exists as an official script in the 剧本 page and imports a bundled copy on first open; the docs page presents the work without paste instructions; both entry points reuse the same package.
  - Verify: `pnpm e2e:desktop` E66 walks docs → 打开官方剧本 and 剧本页官方区 → editor with zero `/api/v1`; `officialStories.test.ts` pins titles and the seed-manifest set; `pnpm check:citations`.
  - Files: `apps/web/src/shared/storage/officialStories.ts`, `apps/web/src/features/studio/components/OfficialStoriesSection.tsx`, `content/tutorials/echo-first-relic.axs`, `docs/user/tutorials/echo-first-relic.md`, `apps/web/src/features/tutorial/pages/TutorialStartPage.tsx`, `e2e/desktop-http.spec.ts`.
- [x] Task: Keep imported choices pointing at the remapped nodes.
  - Acceptance: `.axsp` import rewrites choice `to` and legacy `target_node_id` together with node ids.
  - Verify: `packages/editor-core/src/axspReimport.test.ts` covers both forms; `seedPlayable` checks every imported choice target exists.
  - Files: `packages/editor-core/src/axspRemap.ts`, `packages/editor-core/src/axspReimport.test.ts`, `apps/web/src/shared/storage/seedPlayable.test.ts`.

# Tasks: SuperCard UI System

- [x] Task: Consolidate every list/detail card onto one configurable primitive.
  - Acceptance: one `SuperCard` owns cover/leading media, title, subtitle, description, badges, meta, actions, delete, link/button semantics and motion; `EntityCard` and `CoverCard` are removed; character/project/item/scene/official-story/template cards are thin adapters.
  - Verify: `SuperCard.test.ts` covers link cards, clickable cover cards and conditional delete; `pnpm typecheck`/`lint`/`check:size`.
  - Files: `packages/ui/src/components/SuperCard.tsx`, `packages/ui/src/components/index.ts`, `apps/web/src/features/character/components/CharacterCard.tsx`, `apps/web/src/features/studio/components/{ProjectCard,ItemCard,SceneCard,OfficialStoryCards,TemplateProjectGrid}.tsx`, discover tabs/pages.
- [x] Task: Reuse the same card language on detail pages and polish interactions.
  - Acceptance: `DetailPanel` accepts leading/badges/actions and scene/item details use the same icon + official badge; grids stagger in, covers zoom on hover, cards lift/focus-ring, images lazy-load.
  - Verify: `pnpm e2e:desktop` walks lists, detail pages, official stories and discover card menus.
  - Files: `packages/ui/src/components/{DetailPanel,SuperCard}.tsx`, `features/studio/pages/{SceneAssetDetailPage,ItemDetailPage}.tsx`, `features/character/components/CharacterAvatar.tsx`.

# Tasks: Library Layout, Docs Nav & Official Story Import

- [x] Task: Stop official story imports from depending on local asset writes.
  - Acceptance: bundled official packages reference `/media/...` directly and carry no orphan asset bytes; opening a copy performs no `saveAsset`; failure messages include the storage detail.
  - Verify: tutorial package ~5 KB, showcase packages ~4 KB; `seedPlayable` checks the `/media` ref resolves on disk; SQLite debug import succeeds.
  - Files: `apps/web/src/shared/storage/{seedTutorial.test.ts,exportSeeds.test.ts,seedPlayable.test.ts,officialStories.ts}`, `apps/web/public/seeds/*.axsp`.
- [x] Task: Turn the four creation lists into a consistent repository layout.
  - Acceptance: official items use the same cards as personal items with only an `OfficialDivider` between groups; each list paginates personal content and shows personal/official counts in the header.
  - Verify: `pnpm typecheck`, `pnpm lint`, `pnpm check:size`, E17/E18/E66 rewritten for the official-first grid.
  - Files: `shared/components/{Pagination.tsx,starter/OfficialDivider.tsx}`, `shared/hooks/usePagedList.ts`, `features/character/{components/CharacterCard.tsx,pages/MyCharactersPage.tsx}`, `features/studio/{components/ItemCard.tsx,pages/ItemsPage.tsx}`, `features/studio/pages/SceneAssetsPage.tsx`, `features/studio/{components/ProjectLibraryGrid.tsx,components/OfficialStoryCards.tsx,components/NewProjectDialog.tsx,pages/ProjectListPage.tsx}`, `packages/ui/src/components/EntityCard.tsx`.
- [x] Task: Give the docs sidebar its own scroll context.
  - Acceptance: desktop sidebar sticks and scrolls independently of article content; mobile drawer scrolls too.
  - Verify: manual layout read; `pnpm typecheck`.
  - Files: `apps/web/src/features/docs/layouts/DocsLayout.tsx`.

# Tasks: Official Browsing, Fork Fix & Docs

- [x] Task: Make official character/scene/item forks work with direct media refs.
  - Acceptance: `/media/...`, `https://`, and `data:` refs are kept as-is when the provider cannot read them; provider-local refs are still copied byte-for-byte; scene state images are copied too.
  - Verify: `starterCatalogFork.test.ts` covers a direct-ref character and scene states.
  - Files: `apps/web/src/shared/storage/starterCatalogFork.ts`, `starterCatalogFork.test.ts`.
- [x] Task: Let official assets open in read-only detail pages.
  - Acceptance: official cards expose a 查看 link; character/scene/item detail pages hide edit/delete for official rows while keeping content and scene-state previews.
  - Verify: `StarterCatalogSection.test.ts` pins the href entry; manual read of the three detail pages.
  - Files: `apps/web/src/shared/components/starter/StarterCatalogSection.tsx`, `features/character/pages/MyCharactersPage.tsx`, `studio/pages/{SceneAssetsPage,ItemsPage,SceneAssetDetailPage,ItemDetailPage}.tsx`.
- [x] Task: Rebuild the user docs into a systematic hierarchy.
  - Acceptance: nav has 开始使用 / 工作台 / 写作 / 分享与发布 / 参考; new pages cover quick start, workspace views, asset library, sprite guide, sharing, FAQ; the old tutorial page becomes an official-script dossier.
  - Verify: `pnpm check:citations` (dead links 0), `pnpm gates`, docs nav integrity at import.
  - Files: `docs/user/_nav.json`, `docs/user/README.md`, `docs/user/getting-started/quick-start.md`, `docs/user/studio/{workspace,assets}.md`, `docs/user/characters/sprite-guide.md`, `docs/user/publish/discover-and-sharing.md`, `docs/user/reference/faq.md`, `docs/user/tutorials/echo-first-relic.md`.

# Tasks: Yansha v2 Sprite Set

- [x] Task: Replace the old Yansha sprites with one consistent transparent set.
  - Acceptance: `full_body.png` plus eight expressions (`neutral`, `calm`, `smile`, `shy`, `nervous`, `relieved`, `disappointed`, `sad`) share one 1024×1536 canvas and anchor, are true RGBA with transparent backgrounds, keep the same face/outfit/proportions, and show both feet on the full body.
  - Verify: visual contact-sheet comparison on a dark background; alpha coverage ~71–78%; `starterCatalog.test.ts` expects the nine sprite keys.
  - Files: `apps/web/public/media/characters/yansha/*.png`, `content/starter-catalog/manifest.json`.
- [x] Task: Ship an independent lavender-thread A brand symbol.
  - Acceptance: a standalone transparent PNG thread-A mark exists and does not replace the Tauri Conure app icon.
  - Verify: rendered on dark background; `SPEC-app-icon.md` rule about not using Yansha as the app icon remains satisfied.
  - Files: `apps/web/public/media/characters/yansha/yansha_symbol.png`, `docs/design/character-yansha.md`.
- [x] Task: Rebase the design doc and seed packages on the v2 masters.
  - Acceptance: docs point at `neutral.png` / `full_body.png`; appearance, accessories, prompts, and checklists match the new art; seeds embed the new neutral bytes; tutorial package carries the ninth sprite key.
  - Verify: `seedPlayable` (fast `Buffer.equals` comparisons), `exportSeeds` attach tool, backend starter-catalog seed tests, `pnpm gates`, `pnpm e2e:desktop`, `pnpm build`.
  - Files: `docs/design/character-yansha.md`, `SPEC-starter-assets.md`, `apps/web/src/shared/storage/starterCatalog.ts`, `seedPlayable.test.ts`, `apps/web/public/seeds/showcase-2.axsp`, `showcase-3.axsp`, `tutorial-echo.axsp`.

# Tasks: Starter Assets

- [x] Task: Creating the versioned official starter catalog.
  - Acceptance: one versioned source contains Yansha and her portrait reference, one reusable scene, and three reusable items, each with a stable official key.
  - Verify: `cd backend && uv run pytest tests/test_starter_catalog.py -q` validates the model shapes, exact counts, stable keys, and PNG bytes.
  - Files: `content/starter-catalog/manifest.json`, `backend/tests/test_starter_catalog.py`; portrait source: `docs/design/assets/yansha-front.png`.
  - Depends on: none.
- [x] Task: Adding official identity to backend and local records.
  - Acceptance: character, scene, and item records carry explicit official catalog identity; migration leaves existing records user-owned and unchanged.
  - Verify: backend migration tests and SQLite migration tests preserve pre-existing records without assigning official identity.
  - Files: `backend/app/domains/character/models.py`, `backend/app/domains/assets/models.py`, `backend/alembic/versions/20261122_005_official_asset_catalog.py`, `backend/tests/test_official_catalog_migration.py`, `packages/editor-core/src/storage/records.ts`, `packages/editor-core/src/storage/sqlite/backend.ts`, `packages/editor-core/src/storage/sqlite/sqlite.test.ts`.
  - Depends on: Creating the versioned official starter catalog.
- [x] Task: Exposing official identity through storage adapters.
  - Acceptance: HTTP and SQLite map official catalog keys/version into the shared record types; non-official records remain writable.
  - Verify: focused HTTP/SQLite storage tests cover round-trip and default-null provenance.
  - Files: `backend/app/domains/character/schemas.py`, `backend/app/domains/assets/schemas.py`, `apps/web/src/shared/types/character.ts`, `apps/web/src/shared/types/asset.ts`, `apps/web/src/shared/storage/httpDomains.ts`, `apps/web/src/shared/storage/httpCatalogIdentity.test.ts`, `apps/web/src/shared/storage/assetRecords.ts`, `packages/editor-core/src/storage/sqlite/assetPool.ts`, `packages/editor-core/src/storage/sqlite/sqliteProvider.ts`.
  - Depends on: Adding official identity to backend and local records.
- [x] Task: Seeding and protecting cloud catalog records.
  - Acceptance: cloud seed creates/updates only matching official keys idempotently; official records reject user edits/deletes while user records keep existing behavior.
  - Verify: backend tests cover first seed, repeat seed, catalog upgrade, collision, forbidden official writes, and allowed user writes.
  - Files: `backend/app/domains/narrative/seed_showcase.py`, `backend/app/database.py`, `backend/app/domains/character/service.py`, `backend/app/domains/character/router.py`, `backend/app/domains/assets/service.py`, `backend/app/domains/assets/router.py`, `backend/tests/test_starter_catalog_seed.py`.
  - Depends on: Creating the versioned official starter catalog; Exposing official identity through storage adapters.
- [x] Task: Reconciling the offline catalog without touching user projects.
  - Acceptance: desktop installs and upgrades official rows even when the project library is non-empty; retries are idempotent and conflicts never overwrite user rows.
  - Verify: desktop seed tests cover empty/non-empty libraries, repeat/update, partial failure, and conflicting IDs.
  - Files: `apps/web/src/shared/storage/index.ts`, `apps/web/src/shared/storage/desktopSmoke.ts`, `apps/web/src/shared/storage/starterCatalog.ts`, `apps/web/src/shared/storage/starterCatalog.test.ts`, `packages/editor-core/src/storage/sqlite/sqliteProvider.ts`, `packages/editor-core/src/storage/sqlite/assetPool.ts`, and their SQLite tests.
  - Depends on: Creating the versioned official starter catalog; Adding official identity to backend and local records.
- [x] Task: Browsing and forking official starter assets.
  - Acceptance: cloud and desktop show official character/scene/item as read-only; Fork creates a separately editable user-owned copy with a fresh ID and copied media.
  - Verify: UI/storage tests verify read-only actions, independent edits, and portrait copy for every asset type.
  - Files: `apps/web/src/shared/storage/starterCatalogFork.ts`, `apps/web/src/shared/hooks/useStarterCatalog.ts`, `apps/web/src/shared/components/starter/StarterCatalogSection.tsx`, `apps/web/src/features/character/pages/MyCharactersPage.tsx`, `apps/web/src/features/studio/pages/ItemsPage.tsx`, `apps/web/src/features/studio/pages/SceneAssetsPage.tsx`, `apps/web/src/shared/storage/assetPoolSaves.ts`.
  - Done: an "官方" section on each of the three pages lists only `catalogKey + axiforge-official` rows; cards are non-linked and only offer Fork. Fork copies image/sprite bytes through the active Provider, creates a private user-owned row with a fresh id and no catalog identity, then opens the copy. Local update/delete paths reject official rows even if called directly.
  - Depends on: Seeding and protecting cloud catalog records; Reconciling the offline catalog without touching user projects.
- [x] Task: Wiring Yansha's portrait into starter projects.
  - Acceptance: official character has `imagePath` and `sprites.neutral`; default story packages render her offline and AXSP export/import retains the image bytes and stable catalog references.
  - Verify: `pnpm --filter @axiforge/web exec vitest run src/shared/storage/seedPlayable.test.ts src/shared/storage/axspRoundTrip.test.ts` plus backend seed tests.
  - Files: `backend/app/domains/narrative/seed_showcase.py`, `apps/web/public/seeds/showcase-2.axsp`, `apps/web/public/seeds/showcase-3.axsp`, `apps/web/src/shared/storage/starterCatalog.ts`, `apps/web/src/shared/storage/axspImport.ts`, `apps/web/src/shared/storage/exportSeeds.test.ts`, `apps/web/src/shared/storage/seedPlayable.test.ts`.
  - Done: cloud seed serves `/uploads/starter-yansha-front.png`; desktop sync stores the catalog portrait as a local content-addressed ref; import remaps character asset refs to the receiving provider; seed packages carry the portrait bytes plus `catalogKey`/`catalogVersion`, so first launch and re-export stay offline-readable.
  - Depends on: Creating the versioned official starter catalog; Reconciling the offline catalog without touching user projects.
- [ ] Task: Verifying starter catalog safety across cloud and desktop.
  - Acceptance: full target flow proves the same official entries, read-only behavior, safe Fork, and no loss/reclassification of any pre-existing personal content.
  - Verify: `pnpm typecheck`, focused web/storage tests, `cd backend && uv run pytest tests/test_seed_showcase.py -q`, `pnpm check:desktop`, and `pnpm build:desktop`.
  - Files: relevant tests only; no unrelated product changes.
  - Depends on: Browsing and forking official starter assets; Wiring Yansha's portrait into starter projects.
