# Dockit v0.9.9 ⚡

Dockit **v0.9.9** delivers **1-Click Interactive Shell Exec** directly from running container rows, **Dangling / Tagged Image Filters** in the Images view, and upgrades core Go and frontend dependencies (`moby/client` v0.6.4, `moby/api` v1.57.1, `wails` v2.17.3, `vite` v8.4.4, `lucide-react` v1.94.0, and `marked` v18.4.2).

---

### ✨ What's New & Highlights

#### ✨ "What's New" Release Notes Notification & Modal
- **Post-Update Notification**: Automatically displays a non-intrusive bottom-right **"Updated to Dockit v0.9.9"** notification on first launch after upgrading.
- **In-App Release Notes Modal**: Opens a clean, categorized changelog modal highlighting new features and upgrades — also accessible anytime from **Settings → About ("What's New")** or via the **Command Palette (`Ctrl+K`)**.

#### 💻 1-Click Interactive Shell (Exec) on Container Rows
- **Direct Terminal Jump**: Running container rows in the **Containers** table now feature a quick **`>_` Shell** action button alongside Logs and Inspect.
- **Instant Attachment**: Clicking it navigates straight into the container's interactive PTY shell session without extra clicks.

#### 🏷️ Images View: Tagged & Dangling Filter Bar
- **Instant Filter Pills**: Filter local images between **All**, **Tagged**, and **Dangling** (`<untagged>`) layers with one click.
- **Dangling Count Badge**: Automatically highlights how many untagged dangling images are taking up disk space so you can select and clean them up quickly.

#### 📦 Upstream Dependabot & Ecosystem Upgrades
- **Docker/Moby Client**: Upgraded `github.com/moby/moby/client` from `0.6.3` to `0.6.4` (resolves #56).
- **Docker/Moby API**: Upgraded `github.com/moby/moby/api` from `1.57.0` to `1.57.1` (resolves #55).
- **Wails Framework**: Upgraded `github.com/wailsapp/wails/v2` from `2.17.1` to `2.17.3` (resolves #54).
- **Vite & React Plugin**: Upgraded `vite` to `8.4.4` (resolves #52) and `@vitejs/plugin-react` to `6.3.1` (resolves #53).
- **UI & Markdown**: Upgraded `lucide-react` to `1.94.0` (resolves #50), `marked` to `18.4.2` (resolves #49), `tailwind-merge` to `3.7.3` (resolves #51), `shadcn` to `4.24.1`, `@hugeicons/react` to `1.1.11`, `@hugeicons/core-free-icons` to `4.5.0`, `@fontsource-variable/figtree` to `5.3.1`, and `tw-animate-css` to `1.5.0`.
- **TypeScript Definitions**: Upgraded `@types/node` to `26.6.12` and `@types/react` to `19.3.4`.

#### 🛡️ Snap Packaging Maintenance
- Bumped snapcraft version configuration to `v0.9.9` and Wails CLI builder to `v2.17.3`.

---

### 📥 Install & Update

#### Snap Store (Ubuntu / Debian / Fedora)
```bash
sudo snap install dockit
sudo snap connect dockit:docker
```

#### GitHub Releases
Download prebuilt binaries and installers from the [Releases page](https://github.com/Amanbig/dockit/releases/latest):
- **Linux**: `.deb`, `.rpm`, `.tar.gz`, `.snap`
- **Windows**: NSIS setup wizard installer `.exe`, portable `.zip`
- **macOS**: Apple Silicon & Intel Universal `.dmg`, portable `.zip`
