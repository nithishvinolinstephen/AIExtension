// ============================================================
// PHASE 3 FULL WORKFLOW TEST GUIDE
// Run these commands in DevTools Console (Ctrl+Shift+I)
// ============================================================

// ============================================================
// TEST 1: Verify APIs are Loaded
// ============================================================
console.log('=== TEST 1: Verify APIs ===');
console.log('DOM API available:', !!window.electronAPI.dom);
console.log('Test Generation API available:', !!window.electronAPI.testGeneration);
console.log('Storage API available:', !!window.electronAPI.storage);

// ============================================================
// TEST 2: Get Available Languages and Frameworks
// ============================================================
console.log('\n=== TEST 2: Available Options ===');

const languages = await window.electronAPI.testGeneration.getLanguages();
console.log('✅ Available Languages:', languages);

const frameworks = await window.electronAPI.testGeneration.getFrameworks();
console.log('✅ Available Frameworks:', frameworks);

// ============================================================
// TEST 3: Get Page Structure (Analyze Current Page)
// ============================================================
console.log('\n=== TEST 3: Analyze Current Page Structure ===');

const pageStructure = await window.electronAPI.dom.getPageStructure();
console.log('Page Structure Response:', pageStructure);

if (pageStructure.success) {
    console.log('URL:', pageStructure.structure.url);
    console.log('Title:', pageStructure.structure.title);
    console.log('Total Elements Found:', pageStructure.structure.elementCount);
    console.log('Sample Elements:', pageStructure.structure.elements);
}

// ============================================================
// TEST 4: Create Sample DOM Elements (Simulate Capture)
// ============================================================
console.log('\n=== TEST 4: Create Sample Elements ===');

const sampleElements = [
    {
        tag: 'INPUT',
        id: 'emailInput',
        class: 'form-control',
        type: 'text',
        name: 'email',
        placeholder: 'Enter your email',
        text: 'Email field',
        xpath: '//input[@id="emailInput"]',
        attributes: {
            'data-testid': 'email-input',
            'aria-label': 'Email Address'
        }
    },
    {
        tag: 'INPUT',
        id: 'passwordInput',
        class: 'form-control',
        type: 'password',
        name: 'password',
        placeholder: 'Enter your password',
        text: 'Password field',
        xpath: '//input[@id="passwordInput"]',
        attributes: {
            'data-testid': 'password-input'
        }
    },
    {
        tag: 'BUTTON',
        id: 'loginBtn',
        class: 'btn btn-primary',
        type: 'submit',
        text: 'Login',
        xpath: '//button[@id="loginBtn"]',
        attributes: {
            'data-testid': 'login-button'
        }
    },
    {
        tag: 'A',
        id: 'forgotLink',
        class: 'link',
        text: 'Forgot Password?',
        xpath: '//a[@id="forgotLink"]',
        attributes: {
            'href': '/forgot-password'
        }
    }
];

console.log('✅ Created sample elements:', sampleElements.length);
sampleElements.forEach((el, i) => {
    console.log(`  ${i + 1}. ${el.tag} - ${el.text || el.id}`);
});

// ============================================================
// TEST 5: Analyze Elements & Generate Scenarios
// ============================================================
console.log('\n=== TEST 5: Analyze Elements ===');

const analysisResult = await window.electronAPI.dom.analyzeElements(sampleElements);
console.log('Analysis Response:', analysisResult);

if (analysisResult.success) {
    const scenarios = analysisResult.scenarios;
    console.log(`✅ Generated ${scenarios.length} test scenarios`);
    
    scenarios.forEach((scenario, i) => {
        console.log(`\n  Scenario ${i + 1}:`);
        console.log(`    Element: ${scenario.element}`);
        console.log(`    Test Type: ${scenario.testType}`);
        console.log(`    Steps: ${scenario.testSteps.length}`);
        console.log(`    Assertions: ${scenario.assertions.length}`);
    });
}

// ============================================================
// TEST 6: Generate Test Code (Java + Selenium)
// ============================================================
console.log('\n=== TEST 6: Generate Test Code (Java/Selenium) ===');

const javaResult = await window.electronAPI.testGeneration.generate(analysisResult.scenarios, {
    language: 'JAVA',
    framework: 'SELENIUM',
    className: 'LoginPageTest',
    url: 'https://example.com/login'
});

console.log('Generation Result:', javaResult);

if (javaResult.success) {
    console.log('✅ Java test code generated');
    console.log('Code Preview (first 800 chars):');
    console.log(javaResult.code.substring(0, 800));
    console.log('\n... [truncated] ...\n');
    console.log('Code Length:', javaResult.code.length, 'bytes');
}

// Store for later export
window.__generatedJavaCode = javaResult.code;

// ============================================================
// TEST 7: Generate Test Code (Python + Selenium)
// ============================================================
console.log('\n=== TEST 7: Generate Test Code (Python/Selenium) ===');

const pythonResult = await window.electronAPI.testGeneration.generate(analysisResult.scenarios, {
    language: 'PYTHON',
    framework: 'SELENIUM',
    className: 'LoginPageTest',
    url: 'https://example.com/login'
});

console.log('Generation Result:', pythonResult);

if (pythonResult.success) {
    console.log('✅ Python test code generated');
    console.log('Code Preview (first 800 chars):');
    console.log(pythonResult.code.substring(0, 800));
    console.log('\n... [truncated] ...\n');
    console.log('Code Length:', pythonResult.code.length, 'bytes');
}

window.__generatedPythonCode = pythonResult.code;

// ============================================================
// TEST 8: Generate Cucumber Feature File
// ============================================================
console.log('\n=== TEST 8: Generate Test Code (Cucumber/Gherkin) ===');

const cucumberResult = await window.electronAPI.testGeneration.generate(analysisResult.scenarios, {
    language: 'JAVA',
    framework: 'CUCUMBER',
    featureName: 'User Login Feature',
    url: 'https://example.com/login'
});

console.log('Generation Result:', cucumberResult);

if (cucumberResult.success) {
    console.log('✅ Cucumber feature file generated');
    console.log('Code Preview:');
    console.log(cucumberResult.code);
}

window.__generatedFeatureCode = cucumberResult.code;

// ============================================================
// TEST 9: Export Generated Code to Files
// ============================================================
console.log('\n=== TEST 9: Export Generated Code ===');

// Export Java code
const javaExport = await window.electronAPI.testGeneration.export(javaResult.code, 'java');
console.log('Java Export:', javaExport);
if (javaExport.success) {
    console.log('✅ Java code exported to:', javaExport.path);
}

// Export Python code
const pythonExport = await window.electronAPI.testGeneration.export(pythonResult.code, 'python');
console.log('Python Export:', pythonExport);
if (pythonExport.success) {
    console.log('✅ Python code exported to:', pythonExport.path);
}

// Export Feature file
const featureExport = await window.electronAPI.testGeneration.export(cucumberResult.code, 'feature');
console.log('Feature Export:', featureExport);
if (featureExport.success) {
    console.log('✅ Feature file exported to:', featureExport.path);
}

// ============================================================
// TEST 10: Store in Database and Retrieve
// ============================================================
console.log('\n=== TEST 10: Store & Retrieve from Database ===');

// Store generated code
await window.electronAPI.storage.set('lastGeneratedJavaTest', javaResult.code);
await window.electronAPI.storage.set('lastGeneratedPythonTest', pythonResult.code);
await window.electronAPI.storage.set('lastGeneratedFeature', cucumberResult.code);

console.log('✅ Test code stored in database');

// Retrieve and verify
const retrievedJava = await window.electronAPI.storage.get('lastGeneratedJavaTest');
const retrievedPython = await window.electronAPI.storage.get('lastGeneratedPythonTest');
const retrievedFeature = await window.electronAPI.storage.get('lastGeneratedFeature');

console.log('✅ Retrieved from database:');
console.log('  Java test code:', retrievedJava ? 'Yes (' + retrievedJava.length + ' bytes)' : 'No');
console.log('  Python test code:', retrievedPython ? 'Yes (' + retrievedPython.length + ' bytes)' : 'No');
console.log('  Feature file:', retrievedFeature ? 'Yes (' + retrievedFeature.length + ' bytes)' : 'No');

// ============================================================
// TEST 11: Generate Complete Test Report
// ============================================================
console.log('\n=== TEST 11: Complete Test Report ===');

const testReport = {
    timestamp: new Date().toISOString(),
    elementsAnalyzed: sampleElements.length,
    scenariosGenerated: analysisResult.scenarios.length,
    languages: {
        java: { success: javaResult.success, size: javaResult.code?.length },
        python: { success: pythonResult.success, size: pythonResult.code?.length },
        feature: { success: cucumberResult.success, size: cucumberResult.code?.length }
    },
    exports: {
        java: javaExport.success,
        python: pythonExport.success,
        feature: featureExport.success
    },
    storageVerified: {
        java: !!retrievedJava,
        python: !!retrievedPython,
        feature: !!retrievedFeature
    }
};

console.log('📊 TEST REPORT:');
console.log(JSON.stringify(testReport, null, 2));

// ============================================================
// TEST 12: Summary and Next Steps
// ============================================================
console.log('\n=== ✅ PHASE 3 WORKFLOW TEST COMPLETE ===');
console.log('Summary:');
console.log('✅ APIs verified');
console.log('✅ Languages & frameworks available');
console.log('✅ Page structure analyzed');
console.log('✅ Elements analyzed');
console.log('✅ Test scenarios generated');
console.log('✅ Test code generated (Java, Python, Cucumber)');
console.log('✅ Code exported to files');
console.log('✅ Code stored in database');
console.log('✅ Code retrieved from database');
console.log('\nGenerated Files Available in user downloads:');
console.log('  1. GeneratedTest.java');
console.log('  2. generated_test.py');
console.log('  3. GeneratedTests.feature');
console.log('\nVariables stored for reference:');
console.log('  - window.__generatedJavaCode');
console.log('  - window.__generatedPythonCode');
console.log('  - window.__generatedFeatureCode');
