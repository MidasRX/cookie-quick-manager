# Contributing to Cookie Quick Manager (Chromium Edition)

Thank you for your interest in contributing to Cookie Quick Manager! 🍪

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Testing](#testing)
- [Submitting Changes](#submitting-changes)
- [Style Guidelines](#style-guidelines)

---

## Code of Conduct

Please be respectful and constructive in all interactions. We're all here to make a great extension!

---

## Getting Started

### Prerequisites

- A Chromium-based browser (Chrome, Brave, Edge, etc.)
- Basic knowledge of JavaScript and browser extension development
- Git for version control

### Understanding the Codebase

```
cookie-quick-manager-chromium/
├── manifest.json          # Extension manifest (MV3)
├── background.js          # Service worker
├── browser-polyfill.js    # Firefox → Chrome API compatibility
├── api.js                 # Core cookie operations
├── cookies.js             # Main UI logic
├── export.js              # Import/export functionality
├── menu.js                # Popup menu
├── options.js             # Options page
├── internationalization.js # i18n helper
├── *.html                 # UI pages
├── static/                # CSS, JS libraries, icons
└── _locales/              # Translations
```

---

## Development Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/MidasRX/cookie-quick-manager.git
   cd cookie-quick-manager
   ```

2. **Load the extension**
   - Open `chrome://extensions/` (or equivalent)
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `cookie-quick-manager-chromium` folder

3. **Make changes and reload**
   - After editing files, click the refresh icon on the extension card
   - For service worker changes, you may need to remove and re-add the extension

---

## Making Changes

### Types of Contributions

| Type | Description |
|------|-------------|
| 🐛 **Bug fixes** | Fix issues or unexpected behavior |
| ✨ **Features** | Add new functionality |
| 📝 **Documentation** | Improve README, comments, or guides |
| 🌐 **Translations** | Add or improve language support |
| 🎨 **UI/UX** | Improve the user interface |

### Before You Start

1. Check existing [issues](https://github.com/MidasRX/cookie-quick-manager/issues) to avoid duplicates
2. For large changes, open an issue first to discuss
3. Make sure your change aligns with the project goals

---

## Testing

### Manual Testing Checklist

Before submitting, please test:

- [ ] Extension loads without errors
- [ ] Popup menu opens correctly
- [ ] Cookie manager displays cookies
- [ ] Creating a new cookie works
- [ ] Editing a cookie saves changes
- [ ] Deleting cookies works
- [ ] Export to JSON works
- [ ] Export to Netscape works
- [ ] Import from JSON works
- [ ] Import from Netscape works
- [ ] Cookie protection works
- [ ] Options page saves settings
- [ ] Theme switching works

### Browser Testing

Test on at least one of:
- [ ] Google Chrome
- [ ] Brave Browser
- [ ] Microsoft Edge

---

## Submitting Changes

### Pull Request Process

1. **Fork the repository** and create a new branch
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes** with clear, atomic commits
   ```bash
   git commit -m "feat: add awesome new feature"
   ```

3. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

4. **Open a Pull Request** with:
   - Clear title describing the change
   - Description of what was changed and why
   - Screenshots for UI changes
   - Reference any related issues

### Commit Message Format

We follow conventional commits:

```
type(scope): description

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting, no code change
- `refactor`: Code restructuring
- `test`: Adding tests
- `chore`: Maintenance tasks

---

## Style Guidelines

### JavaScript

- Use ES6+ features (const/let, arrow functions, async/await)
- Use meaningful variable and function names
- Add comments for complex logic
- Keep functions small and focused

### HTML/CSS

- Use semantic HTML elements
- Follow Bootstrap conventions where applicable
- Keep CSS organized and minimal

### Example Code Style

```javascript
// Good
async function getCookiesForDomain(domain) {
    try {
        const cookies = await chrome.cookies.getAll({ domain });
        return cookies.filter(cookie => !cookie.session);
    } catch (error) {
        console.error('Failed to get cookies:', error);
        return [];
    }
}

// Avoid
function getCookies(d) {
    return new Promise((res, rej) => {
        chrome.cookies.getAll({domain: d}, (c) => {
            res(c.filter(x => !x.session))
        })
    })
}
```

---

## Questions?

Feel free to open an issue for any questions about contributing!

---

Thank you for helping improve Cookie Quick Manager! 🎉
