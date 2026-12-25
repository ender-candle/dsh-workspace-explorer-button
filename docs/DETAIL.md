# Workspace explorer button

## What it adds

A folder button in the Session header's right-hand utilities, immediately left of
the `...` More button:

```
[ title ......................... ]   [ 📂 ] [ ⋮ ]
```

Clicking it opens the current Session's workspace directory in the desktop file
manager (Windows File Explorer, macOS Finder, or the Linux file manager).

## How it launches

The button uses the Host routes that already back the header's
**More → Open in → File Explorer** row:

1. `GET open-in-app/apps` — the probed catalog of installed directory openers.
2. `POST open-in-app/open` with `{ app, path }` — the same request the menu row
   sends, so the Host applies the same path authorization and the same native
   launch.

The application is the first installed id among `explorer`, `finder`,
`filemanager`; `explorer` is tried when the catalog is unavailable.

## States

| State | Appearance |
| --- | --- |
| Ready | Folder icon, tooltip `在资源管理器中打开工作区` plus the target path |
| Launching | Reduced opacity until the Host answers |
| Failure | Red icon for 2.5 s, tooltip `无法打开资源管理器` |
| No workspace | Disabled, tooltip `当前会话还没有工作区目录` |

## Limitations

- Requires a Host desktop that can open workspace paths; a browser-only
  deployment reports a failure instead of opening anything.
- The target is the Session's workspace directory, so Sessions in one workspace
  open the same folder.
- The bundle is installed as a linked directory: keep
  `dsh-workspace-explorer-button/` in place.
