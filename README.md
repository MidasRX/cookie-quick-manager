<p align="center">
  <img src="static/icons/cookie_128.png" alt="Cookie Quick Manager Logo" width="128" height="128">
</p>

<h1 align="center">🍪 Cookie Quick Manager</h1>
<h3 align="center">Chromium Edition (Chrome • Brave • Edge • Vivaldi • Opera)</h3>

<p align="center">
  <strong>A complete manager for cookies accumulated during browsing</strong>
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-installation">Installation</a> •
  <a href="#-whats-new-in-chromium-edition">What's New</a> •
  <a href="#-technical-changes">Technical Changes</a> •
  <a href="#-usage">Usage</a> •
  <a href="#-license">License</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-blue?style=flat-square" alt="Manifest V3">
  <img src="https://img.shields.io/badge/Chrome-102+-green?style=flat-square&logo=googlechrome" alt="Chrome 102+">
  <img src="https://img.shields.io/badge/Brave-Supported-orange?style=flat-square&logo=brave" alt="Brave">
  <img src="https://img.shields.io/badge/Edge-Supported-blue?style=flat-square&logo=microsoftedge" alt="Edge">
  <img src="https://img.shields.io/badge/License-GPLv3-red?style=flat-square" alt="GPLv3">
</p>

---

## 📖 About

This is a **Chromium port** of the excellent [Cookie Quick Manager](https://github.com/ysard/cookie-quick-manager) Firefox extension by [Ysard](https://github.com/ysard).

Cookie Quick Manager allows you to **view, edit, create, delete, backup, and restore** cookies with ease. It's designed for **developers, testers, and privacy-conscious users** who need fine-grained control over browser cookies.

> **Original Firefox Extension**: [addons.mozilla.org/firefox/addon/cookie-quick-manager](https://addons.mozilla.org/firefox/addon/cookie-quick-manager/)

---

## ✨ Features

### Core Functionality
| Feature | Description |
|---------|-------------|
| 🔍 **Search & Filter** | Search cookies by domain, name, or value with real-time filtering |
| ✏️ **Create & Edit** | Modify all cookie attributes: domain, path, name, value, expiration, flags |
| 🗑️ **Delete** | Remove individual cookies or bulk delete by domain |
| 💾 **Export** | Save cookies to JSON or Netscape format files |
| 📥 **Import** | Load cookies from multiple file formats |
| 🔒 **Protection** | Protect important cookies from being deleted by websites |
| 🧹 **LocalStorage** | Clear localStorage for the current site |

### Export/Import Formats

| Format | Export | Import | Description |
|--------|:------:|:------:|-------------|
| **JSON (Cookie Quick Manager)** | ✅ | ✅ | Full format with all properties |
| **JSON (Simple/Universal)** | ✅ | ✅ | Standard format, widely compatible |
| **JSON (EditThisCookie)** | ❌ | ✅ | Import from EditThisCookie exports |
| **Netscape** | ✅ | ✅ | Text format for curl, wget, etc. |

---

## 🆕 What's New in Chromium Edition

### New Features Added

| Feature | Description |
|---------|-------------|
| 🔄 **Multi-Format JSON Import** | Import cookies from various JSON formats automatically detected |
| 📋 **Universal JSON Export** | New "JSON Simple" template for maximum compatibility |
| ⚡ **Improved Error Handling** | Better feedback when operations fail |
| 🎨 **Enhanced UI** | Smoother interactions and better responsiveness |

### Firefox Features Removed (Not Supported in Chromium)

| Feature | Reason |
|---------|--------|
| 🐳 **Container Tabs** | Chromium doesn't support contextual identities |
| 🔐 **First-Party Isolation** | Firefox-specific privacy feature |
| 📱 **Android Support** | This port targets desktop Chromium browsers |

---

## 🔧 Technical Changes

This port required significant modifications to work with Chromium's extension architecture:

### Manifest V3 Migration

```diff
- "manifest_version": 2
+ "manifest_version": 3

- "background": { "scripts": ["background.js"] }
+ "background": { "service_worker": "background.js" }

- "browser_action": { ... }
+ "action": { ... }

- "permissions": ["<all_urls>", ...]
+ "permissions": ["cookies", "storage", ...]
+ "host_permissions": ["<all_urls>"]
```

### API Adaptations

| Firefox API | Chromium Adaptation |
|-------------|---------------------|
| `browser.*` | Created polyfill layer → `chrome.*` |
| `browser.contextualIdentities` | Removed (not available) |
| `browser.privacy.websites.firstPartyIsolate` | Removed (not available) |
| `browser.runtime.getBrowserInfo()` | Polyfilled with mock data |
| Promise-based APIs | Wrapped callback APIs with Promises |

### Files Modified/Created

| File | Changes |
|------|---------|
| `manifest.json` | Complete rewrite for MV3 |
| `background.js` | Converted to service worker |
| `browser-polyfill.js` | **New** - API compatibility layer |
| `api.js` | Adapted for Chrome APIs, removed FPI |
| `export.js` | **Enhanced** - Multi-format JSON import |
| `cookies.js` | Updated API calls and event listeners |
| `options.js` | Removed container/FPI options |
| `menu.js` | Simplified for single cookie store |

### Import Enhancement Details

The new import system (`export.js`) intelligently detects and parses multiple JSON formats:

```javascript
// Supported import formats:
// 1. Cookie Quick Manager format (with "Host raw" property)
// 2. Standard JSON array [{domain, name, value, ...}]
// 3. EditThisCookie format (with "id" and "storeId" properties)
// 4. Handles both millisecond and second timestamps
```

---

## 📦 Installation

### Method 1: Load Unpacked (Developer Mode)

1. **Download** or clone this repository
2. Open your browser and navigate to:
   - Chrome: `chrome://extensions/`
   - Brave: `brave://extensions/`
   - Edge: `edge://extensions/`
3. Enable **"Developer mode"** (toggle in top right)
4. Click **"Load unpacked"**
5. Select the `cookie-quick-manager-chromium` folder

### Method 2: Package as CRX (Advanced)

```bash
# In Chrome DevTools (chrome://extensions/)
# Click "Pack extension" and select the folder
```

### Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Google Chrome | 102+ | ✅ Fully Supported |
| Brave | Latest | ✅ Fully Supported |
| Microsoft Edge | 102+ | ✅ Fully Supported |
| Chromium | 102+ | ✅ Fully Supported |
| Opera | Latest | ✅ Fully Supported |
| Vivaldi | Latest | ✅ Fully Supported |

---

## 📖 Usage

### Quick Access Menu

Click the extension icon in your toolbar:

| Option | Action |
|--------|--------|
| 🍪 **Open Cookies Manager** | Full cookie management interface |
| 🗑️ **Delete Current Site Cookies** | Remove all cookies for current domain |
| 💾 **Delete Current Site LocalStorage** | Clear localStorage for current site |
| ⚠️ **Delete All Cookies** | Remove all cookies (with confirmation) |

### Full Cookie Manager

1. **Domain List** (left panel): Shows all domains with stored cookies
2. **Cookie List** (middle): Displays cookies for selected domain
3. **Details Panel** (right): View/edit cookie properties

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+F` | Focus search box |
| `Delete` | Delete selected cookie |
| `↑` / `↓` | Navigate cookie list |

### Context Menu (Right-Click)

Right-click on a domain for quick actions:
- Export cookies to file
- Copy cookies to clipboard
- Protect/Unprotect all cookies
- Delete all domain cookies

---

## 🔒 Cookie Protection

Protected cookies are **automatically restored** if a website attempts to delete them.

**Use cases:**
- Keep important login sessions active
- Preserve user preferences
- Maintain authentication tokens

**How to protect:**
1. Select a cookie or domain
2. Right-click → "Protect cookies"
3. Protected cookies show a 🔒 icon

---

## ⚙️ Options

Access via: Extension popup → "Options" or `chrome://extensions/` → Details → Extension options

| Setting | Description |
|---------|-------------|
| **Open in new tab** | Open manager in tab instead of popup |
| **Theme** | Light (default) or Hacker Style (dark) |
| **Confirm deletions** | Show warning before deleting cookies |
| **Default export format** | JSON or Netscape |
| **Protection behavior** | Auto-protect session cookies option |

---

## 🔐 Privacy & Permissions

This extension requires the following permissions:

| Permission | Reason |
|------------|--------|
| `cookies` | Read and modify browser cookies |
| `storage` | Save extension settings and protected cookie list |
| `browsingData` | Clear localStorage for sites |
| `tabs` | Get current tab URL for filtering |
| `activeTab` | Access current page domain |
| `clipboardWrite` | Copy cookies to clipboard |
| `<all_urls>` | Access cookies from any domain |

**This extension does NOT:**
- ❌ Send data to external servers
- ❌ Track your browsing
- ❌ Store personal information remotely

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

### Building from Source

```bash
# Clone the repository
git clone https://github.com/MidasRX/cookie-quick-manager.git
cd cookie-quick-manager/cookie-quick-manager-chromium

# Load in browser as unpacked extension (see Installation)
```

---

## 📄 License

This project is licensed under the **GNU General Public License v3.0** - see the [LICENSE](LICENSE) file for details.

**Original Work:** [Cookie Quick Manager](https://github.com/ysard/cookie-quick-manager) by [Ysard](https://github.com/ysard)

---

## 🙏 Credits

- **Original Author**: [Ysard](https://github.com/ysard) - Firefox extension
- **Chromium Port**: [MidasRX](https://github.com/MidasRX)
- **Inspired by**: Cookies Manager+, Advanced Cookie Manager

---

<p align="center">
  <sub>Made with ❤️ for the Chromium community</sub>
</p>

## Import Examples

### Standard JSON Format
```json
[
  {
    "domain": ".example.com",
    "name": "session_id",
    "value": "abc123",
    "path": "/",
    "secure": true,
    "httpOnly": true,
    "expirationDate": 1735689600
  }
]
```

### Netscape Format
```
.example.com	TRUE	/	TRUE	1735689600	session_id	abc123
```

## Privacy

This extension:
- Does NOT collect any data
- Does NOT send cookies anywhere
- All data stays in your browser
- Open source for full transparency

## License

GNU General Public License v3.0

Original Firefox extension: [Cookie Quick Manager](https://github.com/ysard/cookie-quick-manager) by Ysard

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Changelog

### v1.0.0 (Initial Chromium Port)
- Ported from Firefox to Chromium-based browsers
- Updated to Manifest V3
- Added support for multiple JSON import formats
- Enhanced error handling
- Improved UI/UX
- Added JSON Simple export format
