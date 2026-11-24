# Capability Map: Axiforge Starter Experience

| Module id | Responsibility | Depends on |
|---|---|---|
| `app-icon` | Make the Tauri desktop app/bundle icon use the same brand mark as the web `AppIcon`, and keep the web favicon aligned | — |
| `starter-assets` | Provide every user with the system-managed Yansha character and portrait, starter scene, and props; refresh only system-managed defaults while preserving user-created content | — |
| `demo-stories` | Provide a short tutorial story and a 15–30 minute, 4–6 scene long story that enrich Yansha's mascot profile and demonstrate Studio's core mechanisms | `starter-assets` |

Build order: `app-icon` and `starter-assets` can proceed independently; build `demo-stories` after `starter-assets`.

The starter experience must be safe to repeat: refreshing system-managed defaults must not delete, overwrite, or reclassify user-authored projects, characters, scenes, props, or media.
