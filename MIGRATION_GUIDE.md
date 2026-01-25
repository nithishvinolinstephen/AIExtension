# Chrome Extension → Windows App Migration Guide

## Quick Reference: Chrome API to Electron API

### Storage

#### Chrome Extension (OLD)
```javascript
// Get value
chrome.storage.sync.get('selectedModel', (result) => {
    const model = result.selectedModel;
});

// Set value
chrome.storage.sync.set({ selectedModel: 'gpt-4' });

// Listen for changes
chrome.storage.onChanged.addListener((changes) => {
    if (changes.selectedModel) {
        console.log(changes.selectedModel.newValue);
    }
});
```

#### Electron App (NEW)
```javascript
// Get value
const model = await window.electronAPI.getStorage('selectedModel');

// Set value
await window.electronAPI.setStorage('selectedModel', 'gpt-4');

// Listen for changes
window.electronAPI.onStorageChange((data) => {
    console.log(data.key, data.value);
});
```

### Messaging

#### Chrome Extension (OLD)
```javascript
// Send message
chrome.runtime.sendMessage({ type: 'SELECTED_DOM_CONTENT', content: html });

// Listen for messages
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'SELECTED_DOM_CONTENT') {
        this.selectedDomContent = msg.content;
    }
});

// Tab messaging
chrome.tabs.sendMessage(tabId, { type: 'CLEAR_SELECTION' });
```

#### Electron App (NEW)
```javascript
// IPC events (one-way or request-response)
window.electronAPI.onDOMCaptured((data) => {
    this.selectedDomContent = data;
});

// For clearing selection - can use storage or direct call
// (Phase 3 will implement DOM capture properly)
```

### File Operations

#### Chrome Extension (OLD)
```javascript
// Download file (limited, filename only)
const link = document.createElement('a');
link.href = URL.createObjectURL(blob);
link.download = 'test_script.java';
link.click();
```

#### Electron App (NEW)
```javascript
// Save file with full path control
const result = await window.electronAPI.saveFile(content, 'java', 'test_script');
if (result.success) {
    console.log('Saved to:', result.path);
}

// Open file
const file = await window.electronAPI.openFile();
if (file) {
    console.log(file.content, file.path);
}

// Choose directory
const dir = await window.electronAPI.openDirectory();
```

### Window/UI

#### Chrome Extension (OLD)
```javascript
// Settings in popup.html
// Limited to 800x600 max
```

#### Electron App (NEW)
```javascript
// Open settings window
await window.electronAPI.openSettings();

// Window controls
window.electronAPI.minimizeWindow();
window.electronAPI.maximizeWindow();
window.electronAPI.closeWindow();
```

### Tab Management

#### Chrome Extension (OLD)
```javascript
// Query active tab
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const pageUrl = tab.url;

// Execute script in tab
await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['src/content/content.js']
});
```

#### Electron App (NEW)
```javascript
// Not needed - single window app
// Page URL can be stored in app state or via user input
// DOM capture handled through Phase 3 implementation

// Could use Puppeteer/Playwright to navigate URLs
const { captureDOM } = window.electronAPI;
```

## Migration Checklist

### chat.js Updates Required
- [ ] Remove `chrome.storage.sync.get` → Use `window.electronAPI.getStorage`
- [ ] Remove `chrome.storage.sync.set` → Use `window.electronAPI.setStorage`
- [ ] Remove `chrome.storage.onChanged.addListener` → Use `window.electronAPI.onStorageChange`
- [ ] Remove `chrome.runtime.onMessage.addListener` → Use `window.electronAPI.onDOMCaptured`
- [ ] Remove `chrome.tabs.query` → Remove or stub (no tabs in desktop app)
- [ ] Remove `chrome.scripting.executeScript` → Remove (handled in Phase 3)
- [ ] Remove `chrome.tabs.sendMessage` → Remove or replace with new mechanism

### popup.js Updates Required
- [ ] Create `public/settings.html` (separate window)
- [ ] Move settings UI logic to new window
- [ ] Use `window.electronAPI` for storage instead of `chrome.storage`

### content.js Updates Required
- [ ] Refactor as `dom-capture-service.js` (Phase 3)
- [ ] Implement Puppeteer or BrowserView-based DOM capture
- [ ] Return DOM via IPC instead of content script

## File Structure Changes

```
BEFORE (Chrome Extension):
manifest.json
popup.html
panel.html
bg.js
content/
  content.js

AFTER (Electron App):
src/main/main.js
src/main/preload.js
src/main/ipc-handlers.js
src/main/services/
  storage-service.js
  file-service.js
  dom-capture-service.js (Phase 3)
public/
  index.html (main window)
  settings.html (settings window)
```

## Key Differences

| Feature | Chrome Extension | Windows App |
|---------|-----------------|-------------|
| **Storage** | Limited to 10MB, sync | File-based, unlimited* |
| **File Access** | Downloads folder only | Any user location |
| **Security** | Content script isolation | IPC bridge, context isolation |
| **Window Size** | Limited 800x600 max | Full desktop window (1400x900) |
| **APIs** | Chrome extension APIs | Electron APIs + Node.js |
| **Packaging** | .zip or Chrome Web Store | .exe installer or portable |
| **Deployment** | Manual upload to store | Direct Windows installer |

## Testing the Migration

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run in development:
   ```bash
   npm start
   ```

3. Check browser console (F12) for errors

4. Test storage operations:
   ```javascript
   // In DevTools console
   await window.electronAPI.setStorage('test', 'value123');
   await window.electronAPI.getStorage('test'); // Should return 'value123'
   ```

5. Test file save:
   ```javascript
   await window.electronAPI.saveFile('console.log("test")', 'typescript', 'test_file');
   ```

---

**Next:** Update [src/scripts/chat.js](../src/scripts/chat.js) to use new Electron API
