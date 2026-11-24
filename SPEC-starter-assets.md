# Spec: Starter Assets

## Objective

Give every Axiforge user the same offline-capable, read-only official starter
catalog, with a safe Fork path to editable personal copies. The initial catalog
contains:

- Yansha (晏纱), including the approved front portrait as the neutral sprite.
- One reusable official scene.
- Three reusable official items.

The official catalog is a source users can browse and fork, not editable
personal content silently inserted into their project library. Cloud users see
the current server catalog. Desktop users can browse and fork the catalog
without a network connection. Updating official content must not delete,
overwrite, or reclassify any user-created content, existing projects, or
previously imported showcase projects.

The separate `demo-stories` module will use these assets in a short tutorial
and a longer story; it owns the story content and its acceptance criteria.

## Tech Stack

- React and TypeScript in `apps/web`.
- Existing `StorageProvider` implementations: HTTP for cloud and SQLite for
  desktop.
- Existing public asset records for characters, scenes, and items.
- Existing backend narrative seed/export flow for official content.
- Existing `.axsp` v2 project container for story projects and character
  sprites.
- No new dependency.

## Commands

- Type check: `pnpm typecheck`
- Focused storage tests:
  `pnpm --filter @axiforge/web exec vitest run src/shared/storage/seedPlayable.test.ts src/shared/storage/axspRoundTrip.test.ts src/shared/storage/axspImport.rollback.test.ts`
- Backend seed tests:
  `cd backend && uv run pytest tests/test_seed_showcase.py -q`
- Documentation links: `pnpm check:citations`
- Desktop build check: `pnpm check:desktop`

## Project Structure

- `backend/app/domains/narrative/seed_showcase.py` — existing official Yansha
  and showcase seed flow; extend or reuse as the canonical source rather than
  maintaining a second hand-authored catalog.
- `backend/app/domains/character/` and `backend/app/domains/assets/` — cloud
  records and APIs for characters, scenes, and items.
- `packages/editor-core/src/storage/` — shared records and storage contract.
- `apps/web/src/shared/storage/desktopSeed.ts` — current one-time desktop
  showcase import; official-catalog reconciliation must not depend on the
  personal project library being empty.
- `apps/web/src/features/studio/` — template browsing, asset selection, and
  Fork entry points.
- `apps/web/public/seeds/` — current offline-distributed showcase packages.
- `docs/design/character-yansha.md`, `apps/web/public/media/characters/yansha/neutral.png`
  and `full_body.png` — approved character design and v2 portrait source
  (the v1 `docs/design/assets/yansha-front.png` is historical only).

## Code Style

Preserve the storage contract's explicit result semantics and the existing
stored-record shapes. Treat official origin as explicit catalog metadata; do
not infer it from a display name, author label, or project title.

```ts
const result = await provider.listCharacters({ includePublic: true });
if (!result.ok) {
  reportStorageError(result.error);
  return;
}

const official = result.data.filter(isOfficialCatalogRecord);
```

Use the repository's existing storage result and visibility conventions. A
Fork creates an editable user-owned record; it does not mutate or relabel the
official record.

## Testing Strategy

- Storage tests cover catalog installation/reconciliation with an empty and a
  non-empty personal library, repeat runs, catalog upgrades, and a user record
  that conflicts with an official identifier.
- Fork tests cover character, scene, and item copies: edits to a copy do not
  change the official source or unrelated user records.
- Character tests verify the portrait is present, locally readable offline,
  and referenced by `imagePath` and `sprites.neutral`.
- Cloud/API tests verify official records are discoverable and reject
  user-originated updates or deletes.
- Desktop tests verify official records remain available offline, are
  read-only until Fork, and reconcile after an app/catalog update even when
  the user's library already contains projects.
- Preserve existing seed/import and `.axsp` round-trip tests; strengthen
  `seedPlayable.test.ts` only for requirements introduced by this module.

## Boundaries

- Always:
  - Keep a single versioned official catalog source and derive the cloud seed
    and offline catalog package from it.
  - Give every official record a stable identity and explicit official
    ownership/origin, separate from user-owned records.
  - Make official records read-only in both the UI and write paths.
  - Let users Fork each asset type into an editable personal copy.
  - Reconcile official catalog versions idempotently, even when a desktop
    user's personal library is non-empty.
  - Preserve all existing personal content and legacy showcase projects.
  - Include the Yansha portrait bytes in offline distribution and ensure AXSP
    story exports can carry the character sprite bytes.
- Ask first:
  - Introducing dependencies, changing the AXSP format, or changing the
    approved initial catalog scope (Yansha, one scene, three items).
  - Changing the portrait or its approved visual design.
- Never:
  - Delete, overwrite, or reclassify user-authored projects, characters,
    scenes, items, or media while installing/updating official content.
  - Modify `packages/axs/prompts/prose-to-axs.json`; its hash is locked.
  - Treat a failed catalog write as a successful install or silently skip a
    conflict.

## Success Criteria

- Cloud and desktop users can find the same versioned official Yansha, scene,
  and three-item catalog.
- Desktop users can browse the catalog and Fork assets with no network
  connection.
- Official records cannot be edited or deleted by ordinary users; Forked
  copies are editable and independent.
- A catalog update reaches a desktop installation with an already-populated
  personal library, without changing any personal record or old showcase
  project.
- Repeating installation/reconciliation produces no duplicates.
- Yansha's portrait renders as the neutral sprite in cloud and offline flows,
  and is included when an AXSP story package is exported and re-imported.
- The short tutorial and long-form story remain scoped to `demo-stories`.

## Open Questions

None for this module. The initial catalog size is one character, one scene,
and three items. Story-specific additional scenes belong to `demo-stories`;
they do not expand the reusable official catalog without a separate scope
change.
