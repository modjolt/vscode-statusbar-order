# VS Code, with status bar items you can drag to another place

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![The VS Code status bar three times: the cursor position on the right; the same item being dragged, with a blue line next to the problems count on the left; the cursor position dropped next to the problems count](images/statusbar-order.png)

Rearrange the status bar of [VS Code](https://github.com/microsoft/vscode) **1.151.0**: drag an item with the mouse to another place, on its side or to the other side. The order is saved in your settings, so it stays after a restart and you can also write it by hand:

```json
"workbench.statusBar.itemOrder": {
  "left": ["status.problems", "status.editor.selection"],
  "right": ["status.editor.encoding"]
}
```

[726 people asked for this](https://github.com/microsoft/vscode/issues/35744), and the request has been open since October 2017 (counted on 2026-12-19).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-statusbar-order/releases/download/v1/code-oss-statusbar-order-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

[All downloads](https://github.com/modjolt/vscode-statusbar-order/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #35744](https://github.com/microsoft/vscode/issues/35744).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-statusbar-order/tree/c01fa5c2213ee7a5e40ecbae1305f1dfe902b23e/statusbar-order and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `c01fa5c2213ee7a5e40ecbae1305f1dfe902b23e`.

## What it does and does not do

**Drag.** Press on an item and move the mouse: the item fades and a line shows where it will go. Drop it before, between or after the items of either side. A plain click still runs the item's command; only a drag of a few pixels or more moves it.

**Saved.** A drop writes the visible items of both sides, in their new order, to `workbench.statusBar.itemOrder` in your user settings. Each list reads left to right. Items you list gather at the outer edge of their side; items not listed, such as one an extension adds later, keep their usual place. An item's identifier is the `id` of its element, such as `status.editor.selection` for the cursor position or `status.problems` for the problems count.

**Reset.** Right-click the status bar and choose **Reset Status Bar Item Order**, or remove the setting.

**Limits.** Items keep their own colours and commands; only their place changes. Several items an extension adds under one identifier move together. Dragging needs a mouse: there is no keyboard way to move an item yet, but the setting can be edited by hand. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-statusbar-order-app
cd vscode-statusbar-order-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-statusbar-order/main/statusbar-order/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

**Until now** people injected CSS `order` rules with the [Customize UI](https://marketplace.visualstudio.com/items?itemName=iocave.customize-ui) extension, as narze shows in the request, or used robertlong's [status-bar-reorder](https://github.com/robertlong/status-bar-reorder), which patches VS Code's HTML file. Both change the installed app's files from outside, and VS Code reports the installation as corrupt after such a change.

**Tests.** The checks start VS Code's own server, open it in Chrome and use real mouse events. With `workbench.statusBar.itemOrder` set, the cursor position shows on the left and the problems count is the rightmost item, while an item not listed stays on its side. Dragging the indentation item from the right to just after the problems count moves it there, does not open its menu, and it is still there after the window reloads. A guard checks that without the setting the items keep their sides and a click on an item still runs its command. VS Code's type check and its linter (oxlint) pass, and the six other VS Code mods' checks still pass with this one.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-19, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-19. Code: VS Code 1.151.0, mod tree `c01fa5c2213ee7a5e40ecbae1305f1dfe902b23e`. Evidence: `statusbar-order/images/statusbar-order.png` in that tree. Checks: `setting`, `drag` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](statusbar-order/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
