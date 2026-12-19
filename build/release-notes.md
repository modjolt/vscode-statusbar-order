Code - OSS 1.151.0, the open-source build of VS Code, with one patch: [`statusbar-order/patch.diff`](https://github.com/modjolt/vscode-statusbar-order/blob/main/statusbar-order/patch.diff). Drag a status bar item with the mouse to another place, on its side or to the other side; the order is kept in `"workbench.statusBar.itemOrder"`.

Built from VS Code's source at commit `b0a88f1ae0e77a6c2f8c67a67ff4f514ab307a97` (1.151.0) by [the workflow in this repository](https://github.com/modjolt/vscode-statusbar-order/blob/main/.github/workflows/release.yml). Before the release, the mod's own checks ran in Chrome against the same source, and each download was started on its own system. Check a file with `gh attestation verify <file> -R modjolt/vscode-statusbar-order`, or with `SHA256SUMS.txt`.

| File | For |
|---|---|
| `code-oss-statusbar-order-linux-x64.tar.gz` | Linux, x64. Run `VSCode-linux-x64/code-oss` |
| `code-oss-statusbar-order-macos-x64.zip` | macOS, Intel. On Apple silicon it runs through Rosetta 2 |
| `code-oss-statusbar-order-windows-x64.zip` | Windows, x64. Run `Code - OSS.exe` |

This is Code - OSS, not Microsoft's Visual Studio Code: it has no Microsoft branding, telemetry or extension marketplace. Extensions come from [Open VSX](https://open-vsx.org) if you set it up, or from `.vsix` files. Your VS Code settings and extensions are not touched; it keeps its own.

On macOS the app is not signed by a developer. After unzipping, run `xattr -dr com.apple.quarantine "Code - OSS.app"` once, or macOS will say it is damaged.

Not made or endorsed by Microsoft.

Made with [ModJolt](https://github.com/modjolt/modjolt), an open-source tool: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. [More mods like this one](https://github.com/modjolt/modjolt#real-requests-working-solutions).
