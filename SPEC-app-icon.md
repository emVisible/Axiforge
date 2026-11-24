# Spec: App Icon

## Objective

Replace the old Tauri application icon with the existing Axiforge brand mark used by the web `AppIcon`. The icon must be visible when running the root `pnpm dev` command and remain consistent with the web favicon. Do not introduce a new mark or character portrait.

## Tech Stack

- Tauri 2 desktop shell
- React, TypeScript, and Vite web application
- Existing SVG brand artwork in `apps/web/public/brand-mark.svg` and `apps/web/public/favicon.svg`
- Existing `AppIcon` / `BrandIconConure` implementation
- No new dependency

## Commands

- Dev: `pnpm dev` (starts `@axiforge/desktop`, whose Tauri config starts the web dev server)
- Desktop validation: `pnpm check:desktop`
- Desktop bundle: `pnpm build:desktop`
- Web validation: `pnpm --filter @axiforge/web exec vitest run`

## Project Structure

- `apps/web/src/shared/components/AppIcon.tsx` — web application brand icon component
- `apps/web/src/shared/components/brand-icons/BrandIconConure.tsx` — current default glyph paths
- `apps/web/public/favicon.svg` — web favicon
- `apps/web/public/brand-mark.svg` — static brand mark
- `apps/desktop/src-tauri/icons/` — Tauri raster and platform icon assets
- `apps/desktop/src-tauri/tauri.conf.json` — Tauri bundle icon list

## Code Style

Reuse the current component's defaults and brand-mark conventions rather than adding a second logo definition:

```tsx
<AppIcon size="md" variant="light" direction="conure" />
```

The desktop artwork uses the same Conure paths, the default `#3B3473` mark color, and a transparent canvas. Keep the existing paths and theme colors in the web favicon aligned.

## Testing Strategy

- Verify generated desktop icon files visually at representative small and large sizes.
- Verify every icon path listed in `tauri.conf.json` exists and represents the same mark.
- Run `pnpm check:desktop` and `pnpm --filter @axiforge/web exec vitest run`.
- Run `pnpm dev` and confirm the Tauri app icon no longer shows the old yellow/cyan artwork.
- Confirm `apps/web/public/favicon.svg` remains the same mark as `AppIcon`.

## Boundaries

- Always: reuse the existing Conure geometry and colors; update every icon asset referenced by Tauri; keep the transparent background; validate the `pnpm dev` path.
- Ask first: changing the mark, introducing a background treatment, adding a dependency, changing supported Tauri bundle targets, or adding PWA support.
- Never: use the Yansha portrait as the application icon or leave a configured platform icon on the old artwork.

## Success Criteria

- The Tauri icon shown by root `pnpm dev` matches the `AppIcon` Conure glyph.
- All configured Tauri icon formats and sizes use that mark.
- The web favicon and in-app icon remain visually consistent.
- No PWA behavior, new logo, unrelated app behavior, or user content is changed.

## Open Questions

None for this module. The separately approved `starter-assets` and `demo-stories` modules have their own specifications.
