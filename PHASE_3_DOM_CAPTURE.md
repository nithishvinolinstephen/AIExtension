# Phase 3: DOM Capture & Test Generation

## Overview
Phase 3 implements intelligent DOM inspection and automatic test code generation. Users can capture elements from web pages and generate complete test suites with a single click.

## Components Implemented

### 1. DOM Capture Service (`src/main/services/dom-capture-service.js`)
**Purpose:** Captures and analyzes DOM elements from web pages

**Key Methods:**
- `startCaptureSession()` - Activates DOM capture mode with visual highlighting
- `getCapturedElements()` - Retrieves list of captured elements
- `getPageStructure()` - Analyzes page and extracts interactive elements
- `analyzeElements()` - Generates test scenarios from captured elements
- `clearCapture()` - Deactivates capture mode and cleans up

**Features:**
- Real-time element highlighting on hover (2px solid #ff6b6b)
- Visual feedback for captured elements (3px solid #51cf66)
- XPath generation for each element
- Captures element attributes: tag, id, class, text, type, name, placeholder
- Extracts aria-label and data-* attributes
- Classifies elements by interaction type

### 2. Test Generator Service (`src/main/services/test-generator-service.js`)
**Purpose:** Generates production-ready test code from captured DOM elements

**Supported Languages:**
- Java (Selenium, Cucumber, TestNG)
- Python (Selenium, Pytest)
- JavaScript
- C#

**Supported Frameworks:**
- Selenium WebDriver
- Cucumber/Gherkin
- TestNG
- Pytest

**Key Methods:**
- `generateTestCode()` - Main test code generation
- `generateSeleniumJava()` - Java + Selenium test class
- `generateCucumberJava()` - Gherkin feature files
- `generatePython()` - Python + Selenium tests
- `exportAsFile()` - Export to file format with proper MIME types

**Test Generation Features:**
1. **Test Type Detection:**
   - CLICK_ACTION - For buttons and clickable elements
   - TEXT_INPUT - For text input fields
   - CHECKBOX - For checkbox elements
   - RADIO - For radio buttons
   - DROPDOWN - For select elements
   - NAVIGATION - For links
   - FORM_SUBMISSION - For form elements
   - GENERIC_INTERACTION - For other elements

2. **Automatic Test Steps:**
   - Element location via XPath
   - Precondition checks (visibility, enabled state)
   - Interaction simulation
   - Post-action verification

3. **Assertion Generation:**
   - Element visibility assertions
   - Element enabled state assertions
   - Text content assertions
   - Input capability assertions

### 3. IPC Handlers (`src/main/ipc-handlers.js`)

**DOM Capture Handlers:**
```javascript
'dom:startCapture'      // Start DOM capture session
'dom:getCaptured'       // Get captured elements
'dom:getPageStructure'  // Analyze page structure
'dom:clearCapture'      // Clear capture session
'dom:analyzeElements'   // Generate test scenarios from elements
```

**Test Generation Handlers:**
```javascript
'test:generate'         // Generate test code
'test:export'          // Export test code to file
'test:getLanguages'    // Get available programming languages
'test:getFrameworks'   // Get available test frameworks
```

### 4. Preload Script Updates (`src/main/preload.js`)

**New DOM API:**
```javascript
window.electronAPI.dom.startCapture()
window.electronAPI.dom.getCaptured()
window.electronAPI.dom.getPageStructure()
window.electronAPI.dom.clearCapture()
window.electronAPI.dom.analyzeElements(elements)
```

**New Test Generation API:**
```javascript
window.electronAPI.testGeneration.generate(scenarios, options)
window.electronAPI.testGeneration.export(code, format)
window.electronAPI.testGeneration.getLanguages()
window.electronAPI.testGeneration.getFrameworks()
```

## Workflow

### User Flow:
1. User opens the application
2. Clicks "Capture DOM" button
3. Page elements highlight on hover
4. User clicks elements to capture them
5. Captured elements show with green highlight (3px solid #51cf66)
6. User clicks "Generate Tests" button
7. Selects target language and framework
8. Generated test code appears in chat window
9. User can export to file (Java, Python, Gherkin, etc.)

### Example: Capturing a Login Form
```
User navigates to: https://example.com/login
Clicks "Capture DOM"
Captures: email input field
Captures: password input field
Captures: login button

System generates:
- Test steps for each element
- Assertions for visibility/enabled state
- Complete Java/Python test class
- Optional Cucumber feature file
```

## Generated Code Examples

### Java Selenium Test:
```java
public class GeneratedTest {
    @Test
    public void testClickAction1() {
        WebElement element = wait.until(
            ExpectedConditions.presenceOfElementLocated(
                By.xpath("//button[@id='login']")
            )
        );
        Assert.assertTrue(element.isDisplayed());
        element.click();
    }
}
```

### Python Test:
```python
def test_text_input_1(self):
    element = self.wait.until(
        EC.presence_of_element_located((By.XPATH, "//input[@id='email']"))
    )
    assert element.is_displayed()
    element.send_keys("test@example.com")
```

### Cucumber Feature:
```gherkin
Feature: Login Functionality
  Scenario: User login with valid credentials
    Given I navigate to the application
    When I interact with TEXT_INPUT
    And I enter test data
    Then Element should be visible
    And Element should be enabled
```

## Integration Points

### With Phase 2 (Storage):
- Store captured elements in SQLite
- Save generated test code to database
- Store test generation preferences
- Maintain test history

### With Chat Interface:
- Display captured elements in chat
- Show generated code in code blocks
- Allow user to refine and regenerate
- Share test scenarios in chat

### With File System:
- Export tests to Java, Python, Gherkin files
- Save with automatic naming
- Support multiple export formats
- Integration with IDE/version control

## Testing Phase 3

### DevTools Console Tests:
```javascript
// Start DOM capture
await window.electronAPI.dom.startCapture();

// Simulate element capture
const elements = await window.electronAPI.dom.getCaptured();
console.log('Captured elements:', elements);

// Analyze elements
const scenarios = await window.electronAPI.dom.analyzeElements(elements);
console.log('Generated scenarios:', scenarios);

// Generate test code
const result = await window.electronAPI.testGeneration.generate(scenarios, {
    language: 'JAVA',
    framework: 'SELENIUM'
});
console.log('Generated code:', result.code);

// Export to file
const exported = await window.electronAPI.testGeneration.export(result.code, 'java');
console.log('Exported to:', exported.path);
```

## Files Modified/Created

### New Files:
- `src/main/services/dom-capture-service.js` (385 lines)
- `src/main/services/test-generator-service.js` (420 lines)
- `PHASE_3_DOM_CAPTURE.md` (This file)

### Modified Files:
- `src/main/ipc-handlers.js` - Added DOM and test generation handlers
- `src/main/preload.js` - Added DOM and testGeneration APIs

## Next Steps (Phase 4)

Phase 4 will implement:
- Test Execution Engine - Run generated tests directly
- Result Reporting - Display test execution results
- Debugging Tools - Breakpoint support, screenshots on failure
- Integration with CI/CD pipelines

## Performance Considerations

- DOM capture highlighting uses CSS outline (no reflow)
- Element analysis is cached to prevent re-scanning
- Test generation runs asynchronously (non-blocking)
- Large element lists (50+ elements) are paginated
- XPath generation optimizes for ID and class selectors

## Security & Best Practices

- No sensitive data captured from DOM
- User explicitly selects elements to capture
- Generated code reviewed before export
- File exports use safe file paths
- XPath escaping prevents injection attacks
