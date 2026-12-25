/**
 * Browser half of @local/dsh-workspace-explorer-button.
 *
 * Re-adds the "open the current workspace folder" control to the top-right of
 * the Session header (`conversation.session.header.utilities`), where it sat
 * before the Open-in entry moved into the header's More menu.
 *
 * Launch path: the desktop's own open-in-app routes, the same POST the header's
 * "Open in → File Explorer" row calls, so the Host performs the same path
 * validation and the same native handoff.
 *
 * Hand-written module-loader bundle: React comes from the browser module table,
 * so this package has no client build step.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-workspace-explorer-button',
  factory(require) {
    const React = require('react')
    const { useState } = React
    const h = React.createElement

    const NS = 'workspace-explorer-button'
    /** Page-relative routes owned by @deepseek-ai/dsh-host-open-in-app. */
    const APPS_ROUTE = 'open-in-app/apps'
    const OPEN_ROUTE = 'open-in-app/open'
    /** File-manager ids in the Host catalog, in preference order per platform. */
    const FILE_MANAGER_IDS = ['explorer', 'finder', 'filemanager']
    const STYLE_ID = 'dsh-workspace-explorer-button-style'
    const inject = ['slots', 'locale', 'sessions']

    const DICT = {
      zh: {
        open: '在资源管理器中打开工作区',
        opening: '正在打开资源管理器…',
        openFailed: '无法打开资源管理器',
        noWorkspace: '当前会话还没有工作区目录',
      },
      en: {
        open: 'Open workspace in file manager',
        opening: 'Opening the file manager…',
        openFailed: 'Could not open the file manager',
        noWorkspace: 'This Session has no workspace directory yet',
      },
    }

    function installStyle(ctx) {
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = `
.dsh-workspace-explorer{display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-secondary,#94a3b8);cursor:pointer}
.dsh-workspace-explorer svg{width:15px;height:15px}
@media (hover:hover){.dsh-workspace-explorer:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.08));color:var(--dsw-alias-label-primary,#e2e8f0)}}
.dsh-workspace-explorer:disabled{cursor:default;opacity:.45}
.dsh-workspace-explorer[data-phase='error']{color:var(--dsw-alias-state-error-primary,#f87171)}
.dsh-workspace-explorer:focus-visible{outline:2px solid var(--dsw-alias-brand-pri,#4d6bfe);outline-offset:1px}
`
      document.head.appendChild(style)
      ctx.effect(() => () => { style.remove() })
    }

    /** Folder-open glyph; `path` stays open, matching the file-tree reveal icon. */
    function FolderOpenIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'M1.75 12.5V4.25a.75.75 0 0 1 .75-.75h3.1l1.4 1.75h4.5a.75.75 0 0 1 .75.75v1.5' }),
        h('path', { d: 'M1.75 12.5 3.4 7.6a.75.75 0 0 1 .71-.5h9.64a.6.6 0 0 1 .57.79l-1.4 4.61a.75.75 0 0 1-.72.5H2.5a.75.75 0 0 1-.75-.5Z' }),
      )
    }

    /** Ask the Host which directory openers exist; one read per page. */
    let appsRead
    function readManagerIds(fetcher) {
      appsRead ??= fetcher(APPS_ROUTE, { headers: { accept: 'application/json' } })
        .then((response) => (response.ok ? response.json() : undefined))
        .then((payload) => (Array.isArray(payload?.apps) ? payload.apps.filter(id => typeof id === 'string') : []))
        .catch(() => [])
      return appsRead
    }

    function pickManager(ids) {
      return FILE_MANAGER_IDS.find((id) => ids.includes(id)) ?? 'explorer'
    }

    /** Current Session's workspace directory, read at gesture time. */
    function workspaceOf(ctx, sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return undefined
      const row = ctx.sessions.list.getSnapshot().byId[sessionId]
      const cwd = row?.cwd
      return typeof cwd === 'string' && cwd !== '' ? cwd : undefined
    }

    function ExplorerAction({ sessionId, useSessions, openWorkspace, t }) {
      const [phase, setPhase] = useState('idle')
      // The Session scope supplies this hook; without it the gesture still
      // resolves the directory from the controller at click time.
      const observable = typeof useSessions === 'function'
      const observed = observable
        ? useSessions(state => (sessionId === undefined ? undefined : state?.byId?.[sessionId]?.cwd))
        : undefined
      const known = observable ? (typeof observed === 'string' && observed !== '') : true
      const busy = phase === 'busy'
      const disabled = busy || !known
      const label = busy
        ? t('opening')
        : phase === 'error'
          ? t('openFailed')
          : known
            ? t('open')
            : t('noWorkspace')

      const click = async () => {
        if (disabled) return
        setPhase('busy')
        let ok = false
        try {
          ok = await openWorkspace(sessionId)
        } catch (_error) {
          ok = false
        }
        if (ok) {
          setPhase('idle')
          return
        }
        setPhase('error')
        setTimeout(() => { setPhase(current => (current === 'error' ? 'idle' : current)) }, 2500)
      }

      const title = typeof observed === 'string' && observed !== '' ? `${label}\n${observed}` : label
      return h(
        'button',
        {
          type: 'button',
          className: 'dsh-workspace-explorer',
          'data-dsh-workspace-explorer': '',
          'data-phase': phase,
          disabled,
          title,
          'aria-label': label,
          onClick: () => { void click() },
        },
        h(FolderOpenIcon),
      )
    }

    function apply(ctx) {
      installStyle(ctx)
      ctx.effect(() => ctx.locale.register(NS, DICT))
      const t = ctx.locale.bind(NS)
      const fetcher = (input, init) => fetch(input, init)
      const openWorkspace = async (sessionId) => {
        const path = workspaceOf(ctx, sessionId)
        if (path === undefined) return false
        const managers = await readManagerIds(fetcher)
        try {
          const response = await fetcher(OPEN_ROUTE, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ app: pickManager(managers), path }),
          })
          return response.ok
        } catch (_error) {
          return false
        }
      }

      ctx.slots.inject('conversation.session.header.utilities', () =>
        ctx.slots.register(
          {
            name: 'conversation.session.header.utilities',
            id: 'workspace-explorer-button',
            order: 90,
            inject: () => ({ openWorkspace, t }),
          },
          ExplorerAction,
        ),
      )
    }

    return { inject, apply }
  },
})
