# Changelog

## 0.13.0

Snapshots now show whether checkboxes, radio buttons, switches, tabs, and expandable controls are checked, selected, or expanded, so Pi no longer has to toggle a setting without knowing its state. A click is rejected as stale if that state changed since the snapshot. A select's chosen option is still omitted, like other input values. Reload the browser extension and share the tab again. Browser extension version: 0.10.0.

## 0.12.1

Approval prompts and snapshots now name more controls: button inputs (such as `<input type="submit" value="Delete account">`) by their caption, and links and buttons containing only images by the images' alt text. A text field that a page turned into a button can hold typed text as its caption; when Pi can tell, that caption is withheld. Clicking a link that opens a new tab now opens it instead of being silently stopped by the popup blocker; the new tab is not shared. Reload the browser extension and share the tab again. Browser extension version: 0.9.2.

## 0.12.0

Codemode scripts can use screenshots. `tools.browser_connect({action:"screenshot"})` returned only a sentence inside a script and dropped the image; it now returns an image object that `image()` accepts. Every other action returns an object instead of text to parse, and `evaluate` returns the script's value in `result` (text if it is cut off or not JSON). **Scripts that parsed the old text must read the object instead.** Each object carries the untrusted-data warning in `note`. Direct tool calls are unchanged, and so is the browser extension.

## 0.11.1

Disconnecting no longer removes the `browser_connect` tool from the session, whether you disconnect in Pi, the browser ends the connection, or a call fails as not connected. Changing the tool list could invalidate the prompt cache. Access is still revoked immediately, and calls fail until you connect and share a tab again. The browser extension is unchanged.

## 0.11.0

**Breaking:** the command is now `/pi-browser-connect`; `/browser-connect` is removed. The `browser_connect` tool and its rules are no longer part of every session's initial context: connecting adds the tool to the running session, and disconnecting in Pi or the browser removes it, normally from Pi's next request. After `/reload`, a branch change, or resuming a session that had it, the first call that fails as not connected removes it. Its rules moved from the system prompt into the tool description, so connecting does not rewrite the system prompt; whether the prompt cache survives the added tool depends on the provider (see `docs/architecture.md`). The browser popup names the new command; reload the browser extension. Browser extension version: 0.9.1.

## 0.10.0

Pi can act on more pages. Pages that keep changing, such as ones with a ticking clock or live updates, no longer make every click fail with "Stale snapshot": references are still consumed by each interaction and invalidated by navigation, but otherwise fail only when their own element changed or was removed. Pi can type into rich-text editors (`contenteditable`); typing replaces the editor's text, and snapshots label an editor by its name or placeholder, not its contents. Snapshots also list disclosure toggles, tabs, menu items, checkboxes, radios, switches, options, and elements with a click handler or pointer cursor, such as clickable cards. Reload the browser extension and share the tab again. Browser extension version: 0.9.0.

## 0.9.0

Pi can click any link, not only HTTP(S) ones. Script-driven links (`javascript:`) now work. Links to other programs, such as `mailto:`, are no longer refused: the browser decides whether to open them. Reload the browser extension and share the tab again. Browser extension version: 0.8.0.

## 0.8.0

Add **Share in a separate window** to the browser popup. It moves the shared tab to its own window without a tab strip or toolbar, so links opened from other apps no longer land in—or raise—the window Pi is working in. Disconnect from the popup in any other window, or close the separate window. Reload the browser extension. Browser extension version: 0.7.0.

## 0.7.0

Show what Pi is doing: the element Pi clicks, types into, or sends a key to is highlighted in the shared tab for about 0.4 seconds. The highlight is drawn by the browser's debugging overlay, not added to the page, so pages cannot see it and it never appears in Pi's snapshots or screenshots. Each highlighted action takes about 0.4 seconds longer. Reload the browser extension and share the tab again. Browser extension version: 0.6.0.

## 0.6.0

Sharing now follows the tab instead of one origin: Pi can navigate the shared tab to any HTTP(S) site and follow cross-site links, under the same per-action or session approval. New and blank tabs can be shared. The shared tab works without focus—in an unfocused or covered window, on another workspace, or as a background tab—through Chromium focus emulation. Failed navigations are reported, and the green indicator survives navigation. Internal browser pages still end sharing. Browser extension version: 0.5.0.

## 0.5.1

Limit the shared indicator to the tab that was shared. Other tabs and browser windows keep the red icon and not-sharing tooltip; their popups no longer say that tab is shared. Chrome’s debugging bar still appears in every window. Browser extension version: 0.4.1.

## 0.5.0

Add `evaluate` for synchronous JavaScript and DOM/CSS changes in the shared main document. Allow one-call approval or session-wide approval shared with other browser mutations, with an explicit script-risk warning. Bound results, invalidate references, and document sensitive-data/network access and non-rollback limitations. Browser extension version: 0.4.0.

## 0.4.0

Add read-only CSS-selector inspection: sanitized opening HTML tags, classes, fixed computed styles and ancestor styles for tracing image blur and layout. Preserve shared-tab safeguards and snapshot references; arbitrary JavaScript remains unsupported. Browser extension version: 0.3.0.

## 0.3.0

Add **Approve all for this session** to the native action approval menu, alongside **Approve once** and **Deny**. Approval resets on disconnect, session/branch change, or reload; browser sharing and safety restrictions remain unchanged. Version affected components independently; this Pi-only change leaves the browser extension at 0.2.2.

## 0.2.2

Make the toolbar artwork larger and bolder, with a red dot when no tab is shared and a green dot while sharing. Reset the indicator after disconnection or worker restart; replace the old ON badge.

## 0.2.1

Enlarge the browser-window artwork by 35% within Chromium's fixed icon slot, reducing padding and improving toolbar legibility.

## 0.2.0

Guided `/browser-connect` setup registers the browser bridge from Pi and shows the extension folder. Install directly with `pi install npm:@kvidzibo/pi-browser-connect`; no global npm install or extension ID is needed. The browser popup starts the bridge and updates pairing automatically. Loading the unpacked extension and sharing a tab still require your approval.

## 0.1.2

Add the Pi browser-window icon to the browser toolbar and extension manager.

## 0.1.1

Document the published npm installation and prepare the first trusted-publisher release. Browser and Pi behavior are unchanged.

## 0.1.0

Initial Linux/Chromium release: explicit single-tab sharing, native messaging bridge, Pi browser tools with action approvals, isolated integration tests, and GitHub/npm release automation.
