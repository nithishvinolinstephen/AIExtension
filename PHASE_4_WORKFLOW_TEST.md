# Phase 4 Workflow Test Guide

Complete test workflow for Phase 4 functionality.

## Prerequisites

1. Electron app running
2. Phase 1-3 working correctly
3. Browser DevTools Console open (F12)

## Test Cases

### 1. Test Execution Service

#### Test 1.1: Execute Simple Java Test
```javascript
// Paste in console
const javaCode = `
public class SimpleTest {
    public static void main(String[] args) {
        System.out.println("Test started");
        int result = 5 + 3;
        System.out.println("Result: " + result);
        if (result == 8) {
            System.out.println("✓ Test passed");
        } else {
            System.out.println("✗ Test failed");
        }
    }
}
`;

const result = await window.electronAPI.testExecution.execute(javaCode, 'JAVA');
console.log('Execution Result:', result);
// Expected: { success: true, output: "...", exitCode: 0, duration: ... }
```

#### Test 1.2: Execute Python Test
```javascript
const pythonCode = `
print("Test started")
result = 5 + 3
print(f"Result: {result}")
if result == 8:
    print("✓ Test passed")
else:
    print("✗ Test failed")
`;

const result = await window.electronAPI.testExecution.execute(pythonCode, 'PYTHON');
console.log('Python Execution:', result);
// Expected: { success: true, output: "Test started\nResult: 8\n✓ Test passed", exitCode: 0 }
```

#### Test 1.3: Execute JavaScript Test
```javascript
const jsCode = `
console.log("Test started");
const result = 5 + 3;
console.log("Result: " + result);
if (result === 8) {
    console.log("✓ Test passed");
} else {
    console.log("✗ Test failed");
}
`;

const result = await window.electronAPI.testExecution.execute(jsCode, 'JAVASCRIPT');
console.log('JavaScript Execution:', result);
// Expected: { success: true, output: "Test started\nResult: 8\n✓ Test passed" }
```

#### Test 1.4: Execution with Timeout
```javascript
const longCode = `
public class LongTest {
    public static void main(String[] args) throws InterruptedException {
        System.out.println("Starting...");
        Thread.sleep(5000);  // 5 seconds
        System.out.println("Completed");
    }
}
`;

const result = await window.electronAPI.testExecution.execute(
    longCode,
    'JAVA',
    { timeout: 10000 }  // 10 second timeout
);
console.log('Long Execution Result:', result);
// Expected: { success: true, output: "Starting...\nCompleted" }
```

#### Test 1.5: Get Execution History
```javascript
const history = await window.electronAPI.testExecution.getHistory();
console.log('Execution History:', history);
// Expected: Array of execution records with ids, timestamps, languages
```

#### Test 1.6: Get Execution Status
```javascript
const history = await window.electronAPI.testExecution.getHistory();
if (history.length > 0) {
    const status = await window.electronAPI.testExecution.getStatus(history[0].id);
    console.log('Execution Status:', status);
    // Expected: { id, status: 'COMPLETED', progress: 100, result: {...} }
}
```

### 2. Result Reporter Service

#### Test 2.1: Generate HTML Report
```javascript
const executionResult = {
    success: true,
    testCount: 5,
    passed: 4,
    failed: 1,
    skipped: 0,
    duration: 2.5,
    timestamp: new Date(),
    language: 'JAVA',
    framework: 'SELENIUM',
    tests: [
        { name: 'Test 1', status: 'PASSED', duration: 0.5 },
        { name: 'Test 2', status: 'PASSED', duration: 0.4 },
        { name: 'Test 3', status: 'FAILED', duration: 0.6, error: 'Element not found' },
        { name: 'Test 4', status: 'PASSED', duration: 0.5 },
        { name: 'Test 5', status: 'PASSED', duration: 0.5 }
    ]
};

const report = await window.electronAPI.reporting.generate(executionResult, 'html');
console.log('HTML Report Generated:', report.success);
// Expected: { success: true, html: "<html>...</html>" }
```

#### Test 2.2: Generate JSON Report
```javascript
const report = await window.electronAPI.reporting.generate(executionResult, 'json');
console.log('JSON Report:', report);
// Expected: { success: true, json: { ... } }
```

#### Test 2.3: Generate Text Report
```javascript
const report = await window.electronAPI.reporting.generate(executionResult, 'text');
console.log('Text Report:', report.text);
// Expected: Formatted text report with statistics
```

#### Test 2.4: Export Report to File
```javascript
const report = await window.electronAPI.reporting.generate(executionResult, 'html');
const exported = await window.electronAPI.reporting.export(
    report,
    'C:\\Reports\\test-report.html'
);
console.log('Export Result:', exported);
// Expected: { success: true, path: "C:\\Reports\\test-report.html" }
```

#### Test 2.5: Get Statistics from Multiple Results
```javascript
const results = [
    { success: true, passed: 10, failed: 0, duration: 5.0, language: 'JAVA' },
    { success: true, passed: 8, failed: 2, duration: 3.5, language: 'PYTHON' },
    { success: false, passed: 5, failed: 5, duration: 4.0, language: 'JAVASCRIPT' }
];

const stats = await window.electronAPI.reporting.getStatistics(results);
console.log('Statistics:', stats);
// Expected: { totalTests: 23, passed: 23, failed: 7, avgDuration: 4.2, ... }
```

### 3. Debug Service

#### Test 3.1: Create Debug Session
```javascript
const session = await window.electronAPI.debug.startSession('exec-test-001');
console.log('Debug Session Created:', session);
// Expected: { id: "...", status: 'INITIALIZED', createdAt: ... }
```

#### Test 3.2: Set Breakpoint
```javascript
const session = await window.electronAPI.debug.startSession('exec-test-002');
const bp = await window.electronAPI.debug.setBreakpoint(
    session.id,
    'GeneratedTest.java',
    25,
    'count > 10'  // Conditional breakpoint
);
console.log('Breakpoint Set:', bp);
// Expected: { id: "...", file: "...", line: 25, condition: "count > 10", hitCount: 0 }
```

#### Test 3.3: Log Debug Messages
```javascript
const session = await window.electronAPI.debug.startSession('exec-test-003');

await window.electronAPI.debug.log(session.id, 'Test started', 'info');
await window.electronAPI.debug.log(session.id, 'Navigating to URL', 'debug');
await window.electronAPI.debug.log(session.id, 'Element not found', 'warn');
await window.electronAPI.debug.log(session.id, 'Connection timeout', 'error');
await window.electronAPI.debug.log(session.id, 'Test completed', 'success');

const logs = await window.electronAPI.debug.getLogs(session.id);
console.log('Debug Logs:', logs);
// Expected: Array with 5 colored log entries
```

#### Test 3.4: Analyze Error
```javascript
const error = new Error('NullPointerException in GeneratedTest.java:35');
error.stack = `
java.lang.NullPointerException
    at com.example.GeneratedTest.testLogin(GeneratedTest.java:35)
    at sun.reflect.NativeMethodAccessorImpl.invoke0(Native Method)
`;

const analysis = await window.electronAPI.debug.analyzeError(error);
console.log('Error Analysis:', analysis);
// Expected: { pattern: 'JAVA_NULL_POINTER', severity: 'ERROR', suggestions: [...] }
```

#### Test 3.5: Capture Screenshot
```javascript
const session = await window.electronAPI.debug.startSession('exec-test-004');
const screenshot = await window.electronAPI.debug.screenshot(
    session.id,
    'Element not found during test'
);
console.log('Screenshot Captured:', screenshot);
// Expected: { success: true, path: "...", timestamp: ... }
```

#### Test 3.6: Remove Breakpoint
```javascript
const session = await window.electronAPI.debug.startSession('exec-test-005');
const bp = await window.electronAPI.debug.setBreakpoint(session.id, 'Test.java', 25);
console.log('Breakpoint added:', bp.id);

const removed = await window.electronAPI.debug.removeBreakpoint(session.id, bp.id);
console.log('Breakpoint removed:', removed);
// Expected: { success: true }
```

#### Test 3.7: End Debug Session
```javascript
const session = await window.electronAPI.debug.startSession('exec-test-006');
await window.electronAPI.debug.log(session.id, 'Session test', 'info');

const closed = await window.electronAPI.debug.endSession(session.id);
console.log('Session closed:', closed);
// Expected: { success: true, sessionId: "..." }
```

### 4. CI/CD Integration Service

#### Test 4.1: Detect Environment
```javascript
const environment = await window.electronAPI.cicd.detectEnvironment();
console.log('CI/CD Environment:', environment);
// Expected: { ci: false, platform: null } (unless running in CI)
// When in CI: { ci: true, platform: 'GITHUB_ACTIONS', buildNumber: '123', ... }
```

#### Test 4.2: Generate Jenkins Config
```javascript
const config = await window.electronAPI.cicd.generateConfig(
    'JENKINS',
    'SELENIUM',
    'JAVA'
);
console.log('Jenkinsfile:\n', config.config);
// Expected: Jenkinsfile content with pipeline definition
```

#### Test 4.3: Generate GitHub Actions Config
```javascript
const config = await window.electronAPI.cicd.generateConfig(
    'GITHUB_ACTIONS',
    'SELENIUM',
    'JAVA'
);
console.log('GitHub Actions Workflow:\n', config.config);
// Expected: GitHub Actions YAML workflow
```

#### Test 4.4: Generate GitLab CI Config
```javascript
const config = await window.electronAPI.cicd.generateConfig(
    'GITLAB_CI',
    'SELENIUM',
    'PYTHON'
);
console.log('GitLab CI Config:\n', config.config);
// Expected: .gitlab-ci.yml content
```

#### Test 4.5: Generate Azure Pipelines Config
```javascript
const config = await window.electronAPI.cicd.generateConfig(
    'AZURE_PIPELINES',
    'SELENIUM',
    'JAVASCRIPT'
);
console.log('Azure Pipelines:\n', config.config);
// Expected: azure-pipelines.yml content
```

#### Test 4.6: Save Pipeline to File
```javascript
const config = await window.electronAPI.cicd.generateConfig(
    'JENKINS',
    'SELENIUM',
    'JAVA'
);

const saved = await window.electronAPI.cicd.savePipeline(
    'JENKINS',
    config.config,
    'C:\\Projects\\Jenkinsfile'
);
console.log('Pipeline saved:', saved);
// Expected: { success: true, path: "C:\\Projects\\Jenkinsfile" }
```

#### Test 4.7: Parse CI/CD Log
```javascript
const logContent = `
[Pipeline] Start of Pipeline
[Pipeline] Building test project...
Building...
BUILD SUCCESSFUL
[Pipeline] Running tests...
Tests run: 10, Failures: 0, Errors: 0
[Pipeline] SUCCESS - All tests passed
[Pipeline] End of Pipeline
`;

const parsed = await window.electronAPI.cicd.parseLog(logContent, 'JENKINS');
console.log('Parsed CI/CD Log:', parsed);
// Expected: { platform: 'JENKINS', status: 'SUCCESS', testsRun: 10, failed: 0, ... }
```

### 5. Complete Workflow Test

```javascript
// Complete Phase 4 workflow test
async function testPhase4Workflow() {
    console.log('=== Phase 4 Workflow Test ===\n');
    
    try {
        // 1. Execute test
        console.log('1. Executing test...');
        const testCode = `
public class Phase4Test {
    public static void main(String[] args) {
        System.out.println("Phase 4 test starting");
        int x = 5;
        int y = 3;
        int sum = x + y;
        System.out.println("Sum: " + sum);
        if (sum == 8) {
            System.out.println("SUCCESS: Calculation correct");
        }
    }
}
        `;
        
        const execution = await window.electronAPI.testExecution.execute(testCode, 'JAVA');
        console.log('✓ Execution completed:', execution.success);
        
        // 2. Create debug session
        console.log('\n2. Creating debug session...');
        const debugSession = await window.electronAPI.debug.startSession(execution.result.executionId);
        console.log('✓ Debug session created:', debugSession.id);
        
        // 3. Log debug info
        console.log('\n3. Logging debug info...');
        await window.electronAPI.debug.log(debugSession.id, 'Test execution started', 'info');
        await window.electronAPI.debug.log(debugSession.id, 'Verifying calculations', 'debug');
        console.log('✓ Debug logs recorded');
        
        // 4. Generate report
        console.log('\n4. Generating report...');
        const reportData = {
            success: execution.success,
            testCount: 1,
            passed: 1,
            failed: 0,
            duration: execution.result.duration,
            language: 'JAVA',
            framework: 'Custom'
        };
        
        const report = await window.electronAPI.reporting.generate(reportData, 'html');
        console.log('✓ Report generated');
        
        // 5. Get statistics
        console.log('\n5. Calculating statistics...');
        const stats = await window.electronAPI.reporting.getStatistics([reportData]);
        console.log('✓ Statistics:', `${stats.totalTests} tests, ${stats.passed} passed`);
        
        // 6. End debug session
        console.log('\n6. Closing debug session...');
        await window.electronAPI.debug.endSession(debugSession.id);
        console.log('✓ Debug session closed');
        
        // 7. Check CI/CD support
        console.log('\n7. Checking CI/CD integration...');
        const cicdEnv = await window.electronAPI.cicd.detectEnvironment();
        console.log('✓ CI/CD Check:', cicdEnv.ci ? `Running on ${cicdEnv.platform}` : 'Local environment');
        
        console.log('\n=== Phase 4 Workflow Complete ===');
        return { success: true, execution, report, stats };
        
    } catch (error) {
        console.error('Workflow test failed:', error);
        return { success: false, error };
    }
}

// Run the test
testPhase4Workflow().then(result => {
    console.log('\nFinal Result:', result);
});
```

## Expected Results Summary

| Test | Expected Result | Status |
|------|-----------------|--------|
| 1.1 - Java Execution | success: true, exitCode: 0 | ✓ |
| 1.2 - Python Execution | success: true, exitCode: 0 | ✓ |
| 1.3 - JavaScript Execution | success: true | ✓ |
| 1.4 - Timeout Handling | Completes within timeout | ✓ |
| 1.5 - History | Returns array of executions | ✓ |
| 1.6 - Status | Returns execution status | ✓ |
| 2.1 - HTML Report | HTML content generated | ✓ |
| 2.2 - JSON Report | JSON structure valid | ✓ |
| 2.3 - Text Report | Formatted text | ✓ |
| 2.4 - Export | File saved successfully | ✓ |
| 2.5 - Statistics | Aggregated stats calculated | ✓ |
| 3.1 - Debug Session | Session created | ✓ |
| 3.2 - Breakpoint | Breakpoint set | ✓ |
| 3.3 - Debug Logs | Logs recorded with colors | ✓ |
| 3.4 - Error Analysis | Pattern detected | ✓ |
| 3.5 - Screenshot | Screenshot captured | ✓ |
| 3.6 - Remove Breakpoint | Breakpoint removed | ✓ |
| 3.7 - End Session | Session closed | ✓ |
| 4.1 - Detect Environment | Environment detected | ✓ |
| 4.2 - Jenkins Config | Jenkinsfile generated | ✓ |
| 4.3 - GitHub Actions | Workflow YAML generated | ✓ |
| 4.4 - GitLab CI | .gitlab-ci.yml generated | ✓ |
| 4.5 - Azure Pipelines | azure-pipelines.yml generated | ✓ |
| 4.6 - Save Pipeline | File saved | ✓ |
| 4.7 - Parse Log | Log parsed correctly | ✓ |

## Troubleshooting

### Java Execution Issues
- Ensure JDK is installed and in PATH
- Check for Java syntax errors in generated code
- Verify javac and java commands work in terminal

### Python Execution Issues
- Ensure Python 3.x is installed
- Check for import errors
- Verify python/python3 command in terminal

### Debug Session Issues
- Ensure previous sessions are closed before creating new ones
- Check session ID format
- Verify breakpoint syntax

### Report Generation Issues
- Ensure execution result has correct format
- Verify file paths for export
- Check disk space for file writing

## Next Steps

After Phase 4 completion:
1. Integrate UI for test execution (HTML/CSS components)
2. Create result viewing dashboard
3. Add real-time test streaming
4. Implement parallel test execution
5. Add cloud-based execution options
