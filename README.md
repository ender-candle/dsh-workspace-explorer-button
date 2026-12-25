# Workspace explorer button

Restores a direct **open the current workspace folder** control to the top-right
of the Session header, next to the header's More button.

## Why

`@deepseek-ai/dsh-client-ui-open-in-app` now contributes its directory opener as
menu rows only ("Open in → File Explorer" under the header's More menu). This
bundle adds the missing one-click button back without patching any shipped
package, so DSH upgrades cannot overwrite it.

## Behavior

- One 28px icon button in `conversation.session.header.utilities`, immediately
  left of the More button. It is hidden while the Session has no workspace
  directory (the button also disables itself in that state).
- A click opens the Session's workspace directory in the desktop file manager
  through the Host's own open-in-app route (`POST open-in-app/open`), the same
  request the More menu's **File Explorer** row sends. The Host therefore
  performs the same path validation and the same native handoff.
- The file manager is the first installed entry of `explorer`, `finder`,
  `filemanager` from `GET open-in-app/apps`; `explorer` is the fallback.
- Failures turn the icon red for 2.5 s and the tooltip reports the failure; the
  tooltip always carries the target directory.
- The tooltip and accessible label follow the page language (Chinese, English).

## Limits

- Desktop only: the button needs a Host that can hand a path to a native
  application. In a browser-only deployment the POST fails and the button
  reports the failure.
- It opens the Session's workspace directory; Sessions that share one workspace
  open the same folder.
- Installing this bundle links its directory. Moving or deleting
  `dsh-workspace-explorer-button/` disables the button.
