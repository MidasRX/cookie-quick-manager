# Changelog

All notable changes to Cookie Quick Manager (Chromium Edition) are documented in this file.

## [1.0.0-chromium] - 2026-02-08

### 🚀 Initial Chromium Port

This release marks the first version of Cookie Quick Manager ported to work with Chromium-based browsers (Chrome, Brave, Edge, Vivaldi, Opera).

---

### ✨ Added

#### New Features
- **Multi-Format JSON Import**: Automatically detects and imports cookies from:
  - Cookie Quick Manager native format
  - Standard JSON array format `[{domain, name, value, ...}]`
  - EditThisCookie extension format
  - Generic browser export formats
- **JSON Simple Export Template**: New universal JSON export format for better interoperability
- **Enhanced Error Messages**: More descriptive error feedback for import/export operations
- **Timestamp Normalization**: Handles both millisecond and second-based timestamps during import

#### Chromium Support
- Full **Manifest V3** compliance
- Service worker background script (replaces persistent background page)
- Chrome Promise-based API wrappers
- Support for all Chromium-based browsers (Chrome 102+, Brave, Edge, Vivaldi, Opera)

---

### 🔄 Changed

#### API Migrations
| Firefox API | Chromium Implementation |
|-------------|------------------------|
| `browser.*` APIs | Polyfill to `chrome.*` APIs |
| Background scripts | Service worker (`background.js`) |
| `browser_action` | `action` (MV3 syntax) |
| Promise APIs | Callback → Promise wrappers |

#### Manifest Changes
- Updated to Manifest V3 structure
- Moved `<all_urls>` to `host_permissions`
- Changed `browser_action` to `action`
- Added `minimum_chrome_version: "102"`
- Configured service worker for background

#### Code Improvements
- Modernized JavaScript with async/await patterns
- Improved error handling throughout
- Better code organization and comments
- Simplified cookie store handling (single store vs. Firefox containers)

---

### ❌ Removed

These Firefox-specific features are not available in Chromium and were removed:

| Feature | Reason |
|---------|--------|
| **Contextual Identities** | Container tabs are Firefox-only |
| **First-Party Isolation (FPI)** | Firefox privacy feature, not in Chromium |
| **Privacy API (`firstPartyIsolate`)** | Not supported in Chrome |
| **Multi-Account Containers** | Firefox-specific feature |
| **Android Support** | This port targets desktop browsers only |

---

### 🔧 Technical Details

#### Files Created
- `browser-polyfill.js` - Compatibility layer for Firefox → Chrome API
- `internationalization.js` - i18n helper functions

#### Files Significantly Modified
- `manifest.json` - Complete rewrite for MV3
- `background.js` - Converted to service worker
- `api.js` - Removed FPI, adapted for Chrome cookies API
- `export.js` - Enhanced with multi-format import support
- `cookies.js` - Updated event listeners and API calls
- `options.js` - Removed container-related options
- `menu.js` - Simplified for single cookie store

#### Dependencies (Unchanged)
- jQuery 3.4.1
- Bootstrap 3.3.7
- Moment.js 2.19.3
- Bootstrap DateTimePicker 4.17.47
- jQuery ContextMenu 3.0.0-beta.1
- Bootstrap TreeView 1.2.0

---

### 📋 Migration Notes

If you're migrating from the Firefox version:

1. **Cookie backups are compatible** - Export from Firefox and import into Chromium
2. **Settings need to be reconfigured** - Extension settings don't transfer
3. **Protected cookies need to be re-protected** - Protection list starts empty

---

### 🙏 Credits

- Original Firefox extension by [Ysard](https://github.com/ysard/cookie-quick-manager)
- Chromium port by [MidasRX](https://github.com/MidasRX)

---

## Previous Versions (Firefox)

For the changelog of the original Firefox extension, see:
https://github.com/ysard/cookie-quick-manager/releases
