# Phase 5 UI Testing & Verification Checklist

## Quick Start: Testing UI Functionality

### Step 1: Start the Electron App
```bash
npm start
```
Wait for the app window to open.

---

## Test 1: Inspector Button ✅ 

### What It Does
Opens a separate element inspector window where you can load any website and capture DOM elements by clicking on them. The captured elements are automatically sent back to the main chat window.

### Test Steps
1. Click the **Inspect** button (mouse pointer icon) in the main app
2. Expected: Button should highlight in blue
3. Expected: Chat shows "✅ Inspector activated. Click elements on the page..."
4. **Open another web browser** (Chrome or Edge) and navigate to a test website (e.g., https://example.com)
5. **Click on any element** in the web page (button, text field, dropdown, link, etc.)
6. Expected: Element should be captured and highlighted with blue outline in the browser
7. Expected: Element properties are sent back to the app
8. After capturing elements, switch back to the app
9. The captured elements should be available for test generation

### Prerequisites
- Google Chrome or Microsoft Edge browser must be running
- Chrome/Edge must be started with debugging enabled:
  - **Windows**: `chrome.exe --remote-debugging-port=9222`
  - Or use: `msedge.exe --remote-debugging-port=9222`

### Pass Criteria
- ✅ Inspect button highlights in blue when clicked
- ✅ Chat shows correct activation message
- ✅ App connects to running Chrome/Edge instance
- ✅ Elements can be clicked in the external browser
- ✅ Clicked elements are highlighted with blue outline
- ✅ Element properties are captured (tag, id, class, text, type, etc.)
- ✅ Multiple elements can be captured
- ✅ Captured elements appear in app chat
- ✅ Element details are shown (HTML, XPath, CSS selector)
- ✅ No console errors

### Debug Info
- Console logs: Look for `[UI] Starting DOM capture...`
- DevTools: F12 → Console tab
- Check for errors starting with `[DOM]` prefix

---

## Test 2: Generate Button ✅

### What It Does
Generates test code from the captured DOM element using AI/LLM.

### Prerequisites
- Inspect button must be clicked first
- DOM elements must be captured
- API key must be configured in Settings

### Test Steps
1. Complete Test 1 (Inspector + capture elements)
2. Select **Language**: Java
3. Select **Browser Engine**: Selenium
4. Click the **Generate** button (magic wand icon)
5. Expected: "Generating..." spinner appears
6. Expected: Test code appears in chat
7. Expected: "Run Test" button becomes visible

### Pass Criteria
- ✅ Generate button is clickable
- ✅ Loading indicator shows
- ✅ Test code is generated and displayed
- ✅ Code is syntax highlighted
- ✅ Run Test button appears
- ✅ No console errors

### Sample Generated Code
```java
public class TestCase {
    public static void main(String[] args) {
        // Test code here
    }
}
```

### Debug Info
- Console logs: Look for `[GENERATE]` prefix
- Check selected language/engine
- Verify API response contains code
- Tokens should be shown in metadata

---

## Test 3: Run Test Button ✅

### What It Does
Executes the generated test code and shows results.

### Prerequisites
- Generate button must be clicked first
- Test code must be generated
- Execution backend must be available

### Test Steps
1. Complete Test 2 (Generate test code)
2. Click the **Run Test** button (play icon)
3. Expected: "Executing..." spinner shows
4. Expected: Test output appears in chat
5. Expected: "📊 Test Report Generated" message
6. Expected: Results show success/failure

### Pass Criteria
- ✅ Run Test button is clickable
- ✅ Button shows loading state
- ✅ Test output is displayed
- ✅ Report is generated
- ✅ No execution errors
- ✅ Results are readable

### Sample Output
```
✅ Test execution successful!

Chrome Version: 120.0.6099.129
Test Duration: 2.5s
Actions: Click, Type, Assert
```

### Debug Info
- Console logs: Look for `[RUN TEST]` prefix
- Check execution service is available
- Verify language/framework compatibility
- Report should be generated

---

## Test 4: Push & Run Button ✅

### What It Does
Detects CI/CD environment or generates CI/CD configuration for automation.

### Test Steps
1. Click the **Push & Run** button (cloud upload icon)
2. Expected: "Pushing to CI/CD..." message
3. If local environment:
   - Expected: "Not running in CI/CD" message
   - Expected: GitHub Actions config generated
4. If CI/CD environment:
   - Expected: Platform detected (GitHub, Jenkins, etc.)
   - Expected: Build number shown
   - Expected: Branch name shown

### Pass Criteria
- ✅ Push & Run button is clickable
- ✅ Loading state shows
- ✅ Environment detection works
- ✅ Config generation works
- ✅ Results displayed in chat
- ✅ No errors

### Sample Output (Local)
```
ℹ️ Not running in CI/CD environment. 
Generate CI/CD config instead.

✅ GitHub Actions workflow generated:
[YAML config preview...]
Copy to .github/workflows/test.yml
```

### Sample Output (CI/CD)
```
✅ Detected CI/CD: GitHub Actions
Build: #42
Branch: main
```

### Debug Info
- Console logs: Look for `[PUSH]` prefix
- Check CI/CD detection logic
- Verify config generation templates
- Check for platform detection

---

## Comprehensive Workflow Test

### Full End-to-End Test
```
1. Start App
   ↓
2. Click Inspect → Capture elements
   ✅ Inspector works
   ↓
3. Click Generate → Create test
   ✅ Generate works
   ↓
4. Click Run Test → Execute test
   ✅ Run Test works
   ↓
5. Click Push & Run → CI/CD config
   ✅ Push & Run works
   ↓
6. Reset → Clear chat
   ✅ All complete!
```

---

## Error Troubleshooting

### Error: "Cannot read properties of undefined (reading 'electronAPI')"
- **Cause**: preload.js not properly exposed
- **Fix**: Check preload.js has closing `});`
- **Verify**: Browser DevTools → Console, type `window.electronAPI`

### Error: "No test code generated yet"
- **Cause**: Generate button not clicked first
- **Fix**: Click Generate before Run Test
- **Verify**: Chat should show generated code

### Error: API key not configured
- **Cause**: Settings not configured
- **Fix**: Click Settings → Enter API key
- **Verify**: Restart app

### Error: "testExecution service not available"
- **Cause**: Backend service not running
- **Fix**: Check IPC handlers are loaded
- **Verify**: Console should show `[IPC]` messages

### UI Buttons Not Responding
- **Cause**: Event listeners not attached
- **Fix**: Check chat.js has addEventListener calls
- **Verify**: Line 108, 156, 161 in chat.js

### Generated Code Not Syntax Highlighted
- **Cause**: Prism library not loaded
- **Fix**: Check lib/prism/prism.js is included
- **Verify**: `window.Prism` exists in console

---

## Chrome DevTools Console Checks

### Check 1: APIs Exposed
```javascript
// In browser console (F12):
console.log(window.electronAPI);
// Should show: { dom, storage, files, testGeneration, testExecution, reporting, cicd, debug }
```

### Check 2: Button References
```javascript
// Check if buttons exist:
console.log(document.getElementById('inspectorButton'));
console.log(document.getElementById('runTestButton'));
console.log(document.getElementById('pushAndRunButton'));
// All should return HTMLElement objects, not null
```

### Check 3: Message Sending
```javascript
// Check if messages appear in chat:
document.getElementById('chatMessages')
// Should contain multiple .chat-message divs
```

### Check 4: Code Generation
```javascript
// Check stored generated code:
// (This requires accessing chatUI instance)
// Look for code in chat-message elements
```

---

## Performance Checks

### Check 1: Response Time
- Inspector activation: < 500ms ✅
- Generate button: < 5s (depends on LLM) ✅
- Run Test: < 10s (depends on test) ✅
- Push & Run: < 2s ✅

### Check 2: Memory Usage
- Chat messages: Should not exceed 100MB
- Code storage: Each test < 1MB
- Overall app: < 300MB RAM

### Check 3: Network Usage
- Inspector: No network calls
- Generate: 1 LLM API call
- Run Test: No network calls
- Push & Run: 1 CI/CD API call

---

## Verification Checklist

- [ ] Inspector button clicks and highlights
- [ ] Inspector activation message shows
- [ ] Generate button creates test code
- [ ] Generated code appears in chat
- [ ] Syntax highlighting works
- [ ] Run Test button executes
- [ ] Test output displays
- [ ] Push & Run detects environment
- [ ] No console errors
- [ ] All buttons functional
- [ ] Chat scrolls properly
- [ ] Messages format correctly
- [ ] Loading indicators show/hide
- [ ] Button states update
- [ ] Error messages display
- [ ] Copy button works
- [ ] Reset button clears chat
- [ ] Responsive on different sizes
- [ ] Performance acceptable

---

## Test Results Summary

**Date**: _______________
**Tester**: _______________
**Browser**: _______________
**OS**: _______________

### Results
- [ ] All tests passed ✅
- [ ] Minor issues found (document below)
- [ ] Major issues found (see troubleshooting)

### Issues Found
```
1. ___________________________________
2. ___________________________________
3. ___________________________________
```

### Notes
```
___________________________________
___________________________________
___________________________________
```

---

## Next Steps After Testing

### If All Tests Pass ✅
1. Code is ready for Phase 5.2 (UI/UX Polish)
2. Proceed to dark/light theme implementation
3. Add accessibility features
4. Optimize performance

### If Issues Found ⚠️
1. Document issue details
2. Check corresponding troubleshooting section
3. Review code in referenced file
4. Re-test after fix

### If Critical Issues Found ❌
1. Stop and document all issues
2. Roll back changes if needed
3. Create bug report with:
   - Error message
   - Steps to reproduce
   - Expected behavior
   - Actual behavior
   - Console logs
   - Screenshots

---

## Quick Reference

| Button | API | Status |
|--------|-----|--------|
| Inspect | `window.electronAPI.dom.startCapture()` | ✅ |
| Generate | `window.electronAPI.testGeneration.generate()` | ✅ |
| Run Test | `window.electronAPI.testExecution.execute()` | ✅ |
| Push & Run | `window.electronAPI.cicd.detectEnvironment()` | ✅ |

---

**Phase 5 UI Implementation Complete!**

All buttons are now functional and wired to backend APIs. Ready for testing and next phase.
