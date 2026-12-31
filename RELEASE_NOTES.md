# Dockit v0.9.10 🛡️

Dockit **v0.9.10** is a security and maintenance release that upgrades the **Wails** desktop runtime to **`v2.17.8`**, resolves **3 moderate frontend advisories**, and updates core tooling and UI dependencies (`vite` 8.4.6, `@vitejs/plugin-react` 6.4.0, `lucide-react` 1.98.0, `marked` 18.4.5, `@base-ui/react` 1.10.0, and `@hugeicons/core-free-icons` 4.5.2).

---

### ✨ What's New & Highlights

#### 🛡️ Security & Advisory Fixes
- **Wails Security Release (`v2.17.8`)**: Upgraded `github.com/wailsapp/wails/v2` from `2.17.3` to `2.17.8` (supersedes Dependabot #59 `2.17.4`), bringing upstream security dependency fixes including `github.com/labstack/echo/v4` `v4.16.1` ➔ `v4.16.3`.
- **Frontend Audit Clean-up (`0 vulnerabilities`)**: Resolved 3 moderate `npm audit` advisories affecting `minimatch`, `@isaacs/nonrecursive-glob-match`, `postcss-selector-parser`, and `brace-expansion`.

#### 📦 Dependabot & Ecosystem Upgrades
- **Vite & React Plugin**: Upgraded `vite` from `8.4.4` to `8.4.6` (resolves #64) and `@vitejs/plugin-react` from `6.3.1` to `6.4.0` (resolves #60).
- **Icons & Markdown**: Upgraded `lucide-react` from `1.94.0` to `1.98.0` (supersedes #63 `1.96.0`), `@hugeicons/core-free-icons` from `4.5.0` to `4.5.2` (supersedes #62 `4.5.1`), and `marked` from `18.4.2` to `18.4.5`.
- **UI Primitives**: Upgraded `@base-ui/react` from `1.9.0` to `1.10.0` (resolves #61).

#### 🔧 Snap Packaging Maintenance
- Synced `snap/snapcraft.yaml` fallback version to `0.9.10` and Wails CLI builder to `v2.17.8` for clean Launchpad / Snapcraft online builds against the latest Ubuntu `core24` archive.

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
