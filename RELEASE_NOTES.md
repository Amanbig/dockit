# Dockit v0.9.8 🚀

Dockit **v0.9.8** adds **1-Click "Run Container from Image"** directly from the Images view, **Export Logs (`.log`)** from the Logs modal, and upgrades upstream frontend tooling and UI dependencies (`vite` 8.4.0, `lucide-react` 1.84.0, `shadcn` 4.23.1, `marked` 18.3.0, `@types/node` 26.6.11, and `@types/react` 19.3.3).

---

### ✨ What's New & Highlights

#### ▶️ 1-Click "Run Container from Image"
- **Direct Launch from Images View**: Every image row in the **Images** view now features a quick **▶ Run** button.
- **Pre-Filled Creation Modal**: Clicking **▶ Run** automatically switches to the **Containers** view and opens the **Create Container** modal with the selected image tag pre-populated, eliminating manual copy-pasting.

#### 📥 Export & Download Container Logs (`.log`)
- **Save Logs to Disk**: Added a **Download Logs (`.log`)** button in the **Logs Modal** header.
- **Smart Export**: Saves either the full log stream or your currently filtered search/level results directly as `<container-name>-logs.log` for sharing or bug reports.

#### 📦 Upstream Dependabot & Ecosystem Upgrades
- **Vite Bundler**: Upgraded `vite` from `8.3.8` to `8.4.0` (resolves #41).
- **Lucide Icons**: Upgraded `lucide-react` from `1.78.0` to `1.84.0` (resolves #45).
- **UI Components**: Upgraded `shadcn` from `4.23.0` to `4.23.1` (resolves #43).
- **Markdown Renderer**: Upgraded `marked` from `18.2.1` to `18.3.0`.
- **TypeScript Definitions**: Upgraded `@types/node` to `26.6.11` (resolves #44) and `@types/react` to `19.3.3` (resolves #42).

#### 🛡️ Snap Packaging Security Maintenance
- Bumped snapcraft version configuration to `v0.9.8` for clean automated build & publish on Canonical's Launchpad / Snapcraft online builds.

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
