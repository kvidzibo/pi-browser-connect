# Pi Browser Connect

Connect [Pi](https://pi.dev) to **one explicitly shared tab in your everyday browser**, with your existing login. No cookie copying, cloud relay, or remote-debugging port.

[npm](https://www.npmjs.com/package/@kvidzibo/pi-browser-connect) · [Pi package catalog](https://pi.dev/packages)

## Requirements

Linux, Node **22.19+**, Pi **1.5.2+**, and desktop Chrome/Chromium **125+**. Not Firefox, Windows, macOS, incognito, or sandbox-packaged browsers (Snap/Flatpak).

## Install

```bash
pi install npm:@kvidzibo/pi-browser-connect
```

1. In Pi, run `/reload`, then `/pi-browser-connect`.
2. Choose **Chromium** or **Google Chrome**. Pi registers the local bridge and prints the browser-extension folder—no terminal setup command or extension ID needed.
3. Open `chrome://extensions`, enable **Developer mode**, and **Load unpacked** that folder.
4. On the tab you want to share, click **Pi Browser Connect** in your browser toolbar (or **Ctrl+Shift+Y**). The bridge starts and the popup updates automatically.
5. Compare the pairing code with Pi and click **Share this tab with Pi**. A new or blank tab works too: sharing loads a blank page that Pi can navigate.

Pi waits up to two minutes for the popup. If setup takes longer, run `/pi-browser-connect` again and choose **Already registered**. Once installed, open the popup, run `/pi-browser-connect`, and share; no setup is needed again.

Only the browser popup can grant access. Installation never enables sharing automatically.

This package is not a Chrome Web Store listing: Chromium requires you to load the unpacked extension yourself. After an update, reload the browser extension and Pi. If Node or the package moves, run `/pi-browser-connect setup chromium` (or `setup chrome`), then reload the extension from the current folder Pi prints.

### Install from source

Keep the checkout at a stable path: the native launcher points to it.

```bash
git clone https://github.com/kvidzibo/pi-browser-connect.git
cd pi-browser-connect
npm ci --ignore-scripts
pi install "$PWD"
```

Follow the guided setup above. The standalone CLI remains available for manual setup: `node native-host/install.mjs setup chromium` (or `chrome`); `node native-host/install.mjs path` prints the browser-extension folder.

## Use

Ask Pi, for example:

> Use browser_connect to inspect the tab I shared. Summarize it without changing anything.

By default, the `browser_connect` tool is declared to the model only after you connect: `/pi-browser-connect` adds it to the running session. Until you connect, it and its rules take no context. Once added, it stays declared after disconnecting, so disconnecting and reconnecting do not invalidate the prompt cache; calls fail as not connected until you connect again. It supports `tabs`, `snapshot`, `inspect`, `click`, `type`, `press`, `scroll`, `navigate`, `screenshot`, and `evaluate`. Snapshots list links, buttons, form fields, rich-text editors, common ARIA controls (tabs, menu items, checkboxes, radios, switches, options), and other elements that show a pointer cursor, such as clickable cards. Typing **replaces** the text of an input, textarea, or rich-text editor. Unrelated page changes, such as a ticking clock, do not invalidate references; each interaction and navigation does, and so does a change to or removal of the referenced element. Clicks, typing, keypresses, navigation, and scripts open Pi's native approval menu: **Deny**, **Approve once**, or **Approve all for this session**. Session approval skips further action prompts until disconnect, session/branch change, or `/reload`; it is never saved. It does not grant tab access or bypass shared-tab or reference checks. Scripts can access sensitive DOM data; the element-level exclusions for inspection and reference-based actions do not sandbox scripts. Noninteractive mutations still fail closed.

While Pi clicks, types, or presses a key, the target element is highlighted in blue in the shared tab for about 0.4 seconds, so you can see what Pi is doing. The highlight is drawn by the browser, not added to the page: pages cannot detect it, and it never appears in Pi's snapshots or screenshots. `scroll`, `navigate`, and `evaluate` have no target element and show no highlight. Each highlighted action takes about 0.4 seconds longer.

In Pi's `codemode` scripts, every action returns an object, with an untrusted-data warning in `note`: `image(await tools.browser_connect({action:"screenshot"}))` shows a screenshot, and `(await tools.browser_connect({action:"snapshot"})).elements` lists the controls.

For image blur or layout debugging, use `{"action":"inspect","selector":"img"}`. Inspection returns each match's CSS classes, sanitized opening HTML tag, fixed computed styles (including `filter` and `backdrop-filter`), and up to five ancestors. It is read-only, needs no action confirmation, and preserves existing snapshot references.

Selectors support tags, IDs, classes, lists, and basic combinators only; attribute selectors, pseudo-classes, and escapes are rejected to prevent probing excluded fields. Results cover at most ten matches in the main document; narrow the selector if truncated. HTML includes only bounded `id`, `class`, and `role` attributes—not full HTML, text, descendants, URLs, values, or event handlers. Forms and their descendants, form controls, editable regions, scripts, styles, and embedded documents are excluded. Computed styles use a fixed property list, capped at 200 characters each, with any URL-bearing style value omitted. Classes and IDs can still contain sensitive page data; this is not complete secret detection. These inspection restrictions do not apply to explicitly approved scripts.

### JavaScript and CSS changes

Use `evaluate` only when you explicitly want scripting. Choose **Approve once** for one script or **Approve all for this session** to allow scripts and other mutations without further prompts until disconnect, session/branch change, or `/reload`. Session approval granted by another mutation also covers scripts. Noninteractive calls still fail closed. The approval menu shows a bounded preview; inspect the full tool call before approving longer scripts.

For example, to remove a CSS blur overlay:

```json
{"action":"evaluate","expression":"(() => { document.querySelectorAll('.backdrop-blur-xl').forEach(el => el.style.backdropFilter = 'none'); return 'CSS blur removed'; })()"}
```

Scripts run synchronously in a fresh isolated JavaScript world in the shared main document: DOM APIs work, but the page's JavaScript variables are unavailable. Expressions are limited to 4,000 characters; use an IIFE for statements and return a JSON-serializable value. Results contain JSON text capped at 12,000 characters plus a truncation flag; codemode scripts get the parsed value unless it was cut off or is not JSON. Promises are not awaited; synchronous execution has a five-second CDP timeout. Take a fresh snapshot afterward, including after errors.

**Scripts are not sandboxed from the page's sensitive data or signed-in requests.** They bypass the element-level exclusions used by inspection and reference-based actions. Never request or return credentials, tokens, payment details, or other secrets. They can change the DOM, send requests, or schedule later work. Denial prevents dispatch, but failure, timeout, cancellation, or disconnect cannot undo changes or guarantee scheduled work stops. Do not automatically retry. Removing CSS cannot recover an image blurred on the server; local CSS changes normally disappear on reload.

### Navigation and background work

Sharing follows the tab, not a site. Pi can `navigate` the shared tab to any HTTP(S) URL and click any link, including ones that cross sites; your own navigation in that tab keeps it shared too. Each `navigate` call asks for approval and shows the destination site, unless you chose **Approve all for this session**. Redirects, links, and page scripts can move the tab to another site without a separate prompt. A click can also follow a non-web link such as `mailto:` or an app link, which the browser may hand to another program; the approval prompt does not show link targets. A link that loads a non-web document in the tab, such as a `blob:` page, ends sharing: only HTTP(S) and blank pages stay shared. Share a dedicated tab or window rather than one you are using.

The shared tab does not need focus. Put it in its own window and keep working elsewhere: Pi can navigate, read, click, type, press keys, and take screenshots while the window is unfocused, covered, on another workspace, or while the tab is in the background. The extension enables Chromium's focus emulation for the shared tab, so the page sees itself as visible and focused and its timers are not throttled. Pi's actions do not raise the window or take keyboard focus.

Chromium opens links from other apps in the browser window you used last, and raises it. To keep those links out of Pi's window, choose **Share in a separate window** instead of **Share this tab with Pi**: the tab moves to its own window with no tab strip or toolbar, which Chromium never picks for outside links. To stop sharing, click **Disconnect** in the popup of any other window, or close the separate window. The tab stays in that window after disconnecting. Tabs opened by the page itself, including by links Pi clicks, still open in one of your normal windows and are not shared.

Tabs or windows opened by a page are not shared. A page dialog (`alert`, `confirm`, print) blocks the tab until you dismiss it. A minimized window is untested.

### Commands

- `/pi-browser-connect` (or `/pi-browser-connect connect`) — connect, with guided setup when no bridge is running.
- `/pi-browser-connect setup chromium` (or `setup chrome`) — register/repair the bridge and show the extension folder without connecting.
- `/pi-browser-connect status` — bridge connection status and pairing code.
- `/pi-browser-connect disconnect` — revoke access.
- Browser popup **Disconnect** — revoke immediately, including pending actions.

The toolbar icon shows a **red dot** on every tab until you share one. Only the shared tab shows a **green dot** and the “Tab shared” tooltip; other tabs and windows stay red. A ready bridge or pending pairing alone stays red. Chrome also shows “started debugging this browser” on every window while a tab is shared. That bar belongs to the browser and cannot be limited to one tab or window.

Closing the shared tab, opening an internal browser page in it, detaching debugging, closing Pi, switching sessions/branches, or `/reload` revokes sharing. There is no automatic Pi reconnection or tab sharing. Opening the popup starts only the local transport. A cancelled or timed-out action may already have run; never blindly retry it.

## Privacy and limitations

**This controls your real, signed-in browser. It is not a sandbox.** Shared page content and unredacted screenshots can reach your model provider and remain in Pi transcripts. Avoid sensitive pages.

The browser extension has a powerful `debugger` permission, but its code restricts requests to the shared tab. The pairing code identifies the session; it is not a password. Private Unix socket permissions protect against other OS users, **not malicious code running as you**. Pi approval is enforced by the Pi tool, not a security boundary against other same-user programs.

Snapshots cover the main document only, not iframe or shadow-root controls, and omit input values except button captions. Controls show `checked` (`true`, `false`, or `mixed`), `selected`, and `expanded` where that state exists, from native controls or ARIA attributes, which a page can set wrongly. A select's chosen option counts as an input value and is omitted. If a page turned a text field into a button, its caption can be typed text: it is withheld when an earlier snapshot since you last shared the tab saw the field, or when it still has text-field attributes such as `placeholder`, but otherwise cannot be told apart from an ordinary button. A rich-text editor is labelled only by its `aria-label`, `aria-placeholder`, `data-placeholder`, or `title` attribute, not its text. Elements are found by markup and the pointer cursor, so a clickable element without either is missed. Password, file, OTP, and payment-autocomplete fields are excluded from reference-based actions; this is not complete secret detection. Screenshots remain unredacted. Clicks and text replacement use DOM events (rich-text editors use the browser's editing commands); applications requiring trusted pointer/input events may not accept them. Keyboard events use Chromium input dispatch.

**A shared tab is not limited to one site.** Pi, an approved script, or the page itself can take it to any website where you are signed in; with session approval, no further prompt appears. This is **not a network firewall**: the page can load resources, submit requests, or open unshared tabs. Internal browser pages and `file:` URLs are unsupported; opening one ends sharing. A new-tab or internal page can be shared only by replacing it with a blank page.

## Development

```bash
npm ci --ignore-scripts
npm run typecheck
npm test
npx playwright-core install --with-deps chromium
# Also install xvfb, dbus-x11, xdotool, and i3 with your system package manager.
xvfb-run -a dbus-run-session -- npm run test:integration
npm pack --dry-run
```

To regenerate the toolbar icons from `browser-extension/icons/icon.svg`, install `rsvg-convert` (Debian: `librsvg2-bin`) and run `node scripts/generate-icons.mjs`.

Integration uses a temporary HOME/profile, synthetic local pages, the real native host, Pi's loader, and a private i3 for the background-work test—never your normal browser, window manager, or a model request. Set `BROWSER_CONNECT_CHROMIUM=/usr/bin/chromium` to use a system browser. Screenshots can be saved under `/tmp/` with `BROWSER_CONNECT_SCREENSHOTS=/tmp/browser-connect-captures`; toolbar captures also require ImageMagick's `import` command.

[Architecture and troubleshooting](docs/architecture.md) · [Publishing](docs/publishing.md) · [MIT](LICENSE)
