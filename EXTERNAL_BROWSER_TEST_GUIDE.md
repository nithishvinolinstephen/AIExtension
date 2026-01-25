# External Browser Inspector Guide

## Overview
The Inspector button allows you to capture HTML elements from an external browser (Chrome/Edge) and use them to generate test automation code.

## Quick Start (Recommended - Manual HTML Pasting)

### Step 1: Click Inspector Button
In the Test Script Generator app, click the **Inspect** button (mouse pointer icon).

### Step 2: Open Your Test Website
Open Chrome or Edge and navigate to the website you want to test:
- Open: https://example.com
- Or your own test website

### Step 3: Inspect Elements
For each element you want to test:

1. **Right-click on the element** (button, input field, link, etc.)
2. Select **Inspect** from the context menu
3. In the DevTools window (appears at bottom), find the HTML code
4. **Right-click the HTML code** → Select **Copy** → **Copy element**

### Step 4: Paste in Generator
1. Switch to the Test Script Generator app
2. Paste the HTML in the input field
3. Click **Generate** to create test code
4. Click **Run Test** to execute the test

## Advanced Option (Automatic Capture with Debugging)

If you want automatic element capture, start Chrome with remote debugging:

### Windows Command:
```powershell
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222
```

### Edge Command:
```powershell
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --remote-debugging-port=9222
```

Then:
1. Navigate to your website in the browser
2. Click Inspector button in the app
3. Click elements directly in the browser
4. Elements will be automatically captured and highlighted

## Example Elements to Capture

- **Buttons**: `<button>Click Me</button>`
- **Input Fields**: `<input type="text" name="username">`
- **Links**: `<a href="/page">Link Text</a>`
- **Dropdowns**: `<select><option>...</option></select>`
- **Text**: `<h1>Page Title</h1>`

## Generated Test Code

After capturing elements, the app will generate test code that includes:
- Element locators (CSS selector, XPath)
- Click actions
- Text input actions
- Assertions

## Troubleshooting

### "No Chrome/Edge browser found"
- **Solution**: This is normal. Just use the manual method above - right-click and copy HTML elements.

### Can't find the DevTools option
- **Windows/Edge**: Right-click → **Inspect**
- **Chrome**: Right-click → **Inspect** or press **F12**

### Elements not being captured
- Make sure you're clicking on actual HTML elements (not blank areas)
- Try clicking on buttons or input fields
- Check that the right website is loaded

### DevTools HTML Code
When you copy HTML elements, they look like:
```html
<button class="btn btn-primary" id="submitBtn" type="submit">
    Submit Form
</button>
```

This is exactly what you paste into the app!

## Workflow

```
1. Click Inspector button
   ↓
2. Open Chrome/Edge with website
   ↓
3. Right-click element → Inspect
   ↓
4. Copy element HTML
   ↓
5. Paste in app input
   ↓
6. Click Generate
   ↓
7. View generated test code
   ↓
8. Click Run Test to execute
```

## Tips & Tricks

- **Inspect Multiple Elements**: Repeat the copy/paste process for each element
- **Keep DevTools Open**: Makes it easier to copy multiple elements
- **Parent Elements**: Sometimes you need the parent element for better selectors
- **Complex Layouts**: Copy multiple nested elements for complex page structures

## Next Steps

After capturing and generating tests:
1. Review the generated test code
2. Customize if needed
3. Click "Run Test" to execute
4. Click "Push & Run" for CI/CD integration

