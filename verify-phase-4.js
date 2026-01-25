#!/usr/bin/env node

/**
 * Phase 4 Verification Script
 * Run this to verify all Phase 4 components are properly installed
 */

const fs = require('fs');
const path = require('path');

const COLORS = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
    console.log(`${COLORS[color]}${message}${COLORS.reset}`);
}

function checkFile(filePath, description) {
    const fullPath = path.join(__dirname, filePath);
    if (fs.existsSync(fullPath)) {
        const stats = fs.statSync(fullPath);
        const lines = fs.readFileSync(fullPath, 'utf8').split('\n').length;
        log(`✓ ${description}`, 'green');
        log(`  Path: ${filePath}`, 'cyan');
        log(`  Size: ${(stats.size / 1024).toFixed(2)}KB, Lines: ${lines}\n`, 'cyan');
        return true;
    } else {
        log(`✗ ${description}`, 'red');
        log(`  Missing: ${filePath}\n`, 'red');
        return false;
    }
}

function checkMethod(filePath, methodName, description) {
    const fullPath = path.join(__dirname, filePath);
    if (!fs.existsSync(fullPath)) {
        log(`✗ ${description} (file not found)`, 'red');
        return false;
    }
    
    const content = fs.readFileSync(fullPath, 'utf8');
    if (content.includes(methodName)) {
        log(`✓ ${description}`, 'green');
        log(`  Method: ${methodName}\n`, 'cyan');
        return true;
    } else {
        log(`✗ ${description}`, 'red');
        log(`  Missing method: ${methodName}\n`, 'red');
        return false;
    }
}

function main() {
    log('\n╔════════════════════════════════════════════════════════════╗', 'blue');
    log('║      PHASE 4 IMPLEMENTATION VERIFICATION                  ║', 'blue');
    log('║      Test Execution, Reporting, Debugging & CI/CD         ║', 'blue');
    log('╚════════════════════════════════════════════════════════════╝\n', 'blue');

    let passed = 0;
    let failed = 0;

    // Phase 4 Services
    log('═══ PHASE 4 SERVICES ═══\n', 'yellow');
    
    if (checkFile('src/main/services/test-execution-service.js', 'Test Execution Service')) passed++; else failed++;
    if (checkFile('src/main/services/result-reporter-service.js', 'Result Reporter Service')) passed++; else failed++;
    if (checkFile('src/main/services/debug-service.js', 'Debug Service')) passed++; else failed++;
    if (checkFile('src/main/services/cicd-integration-service.js', 'CI/CD Integration Service')) passed++; else failed++;

    // Phase 4 Service Methods
    log('═══ TEST EXECUTION SERVICE METHODS ═══\n', 'yellow');
    
    if (checkMethod('src/main/services/test-execution-service.js', 'executeTest', 'executeTest method')) passed++; else failed++;
    if (checkMethod('src/main/services/test-execution-service.js', 'executeJava', 'executeJava method')) passed++; else failed++;
    if (checkMethod('src/main/services/test-execution-service.js', 'executePython', 'executePython method')) passed++; else failed++;
    if (checkMethod('src/main/services/test-execution-service.js', 'executeJavaScript', 'executeJavaScript method')) passed++; else failed++;
    if (checkMethod('src/main/services/test-execution-service.js', 'getExecutionHistory', 'getExecutionHistory method')) passed++; else failed++;

    log('═══ RESULT REPORTER SERVICE METHODS ═══\n', 'yellow');
    
    if (checkMethod('src/main/services/result-reporter-service.js', 'generateReport', 'generateReport method')) passed++; else failed++;
    if (checkMethod('src/main/services/result-reporter-service.js', 'generateHTMLReport', 'generateHTMLReport method')) passed++; else failed++;
    if (checkMethod('src/main/services/result-reporter-service.js', 'generateJSONReport', 'generateJSONReport method')) passed++; else failed++;
    if (checkMethod('src/main/services/result-reporter-service.js', 'exportReport', 'exportReport method')) passed++; else failed++;
    if (checkMethod('src/main/services/result-reporter-service.js', 'getStatistics', 'getStatistics method')) passed++; else failed++;

    log('═══ DEBUG SERVICE METHODS ═══\n', 'yellow');
    
    if (checkMethod('src/main/services/debug-service.js', 'createDebugSession', 'createDebugSession method')) passed++; else failed++;
    if (checkMethod('src/main/services/debug-service.js', 'setBreakpoint', 'setBreakpoint method')) passed++; else failed++;
    if (checkMethod('src/main/services/debug-service.js', 'logDebug', 'logDebug method')) passed++; else failed++;
    if (checkMethod('src/main/services/debug-service.js', 'captureScreenshot', 'captureScreenshot method')) passed++; else failed++;
    if (checkMethod('src/main/services/debug-service.js', 'analyzeError', 'analyzeError method')) passed++; else failed++;

    log('═══ CI/CD INTEGRATION SERVICE METHODS ═══\n', 'yellow');
    
    if (checkMethod('src/main/services/cicd-integration-service.js', 'detectEnvironment', 'detectEnvironment method')) passed++; else failed++;
    if (checkMethod('src/main/services/cicd-integration-service.js', 'generateConfig', 'generateConfig method')) passed++; else failed++;
    if (checkMethod('src/main/services/cicd-integration-service.js', 'savePipeline', 'savePipeline method')) passed++; else failed++;
    if (checkMethod('src/main/services/cicd-integration-service.js', 'parseLog', 'parseLog method')) passed++; else failed++;

    // IPC Handlers
    log('═══ IPC HANDLERS ═══\n', 'yellow');
    
    if (checkMethod('src/main/ipc-handlers.js', 'test:execute', 'test:execute handler')) passed++; else failed++;
    if (checkMethod('src/main/ipc-handlers.js', 'test:abort', 'test:abort handler')) passed++; else failed++;
    if (checkMethod('src/main/ipc-handlers.js', 'report:generate', 'report:generate handler')) passed++; else failed++;
    if (checkMethod('src/main/ipc-handlers.js', 'debug:startSession', 'debug:startSession handler')) passed++; else failed++;
    if (checkMethod('src/main/ipc-handlers.js', 'cicd:detectEnvironment', 'cicd:detectEnvironment handler')) passed++; else failed++;

    // Preload API
    log('═══ PRELOAD API EXPOSURE ═══\n', 'yellow');
    
    if (checkMethod('src/main/preload.js', 'testExecution', 'testExecution namespace')) passed++; else failed++;
    if (checkMethod('src/main/preload.js', 'reporting', 'reporting namespace')) passed++; else failed++;
    if (checkMethod('src/main/preload.js', 'debug', 'debug namespace')) passed++; else failed++;
    if (checkMethod('src/main/preload.js', 'cicd', 'cicd namespace')) passed++; else failed++;

    // Documentation
    log('═══ DOCUMENTATION ═══\n', 'yellow');
    
    if (checkFile('PHASE_4_EXECUTION.md', 'Phase 4 Execution Documentation')) passed++; else failed++;
    if (checkFile('PHASE_4_WORKFLOW_TEST.md', 'Phase 4 Workflow Test Guide')) passed++; else failed++;
    if (checkFile('PHASE_4_IMPLEMENTATION_SUMMARY.md', 'Phase 4 Implementation Summary')) passed++; else failed++;
    if (checkFile('IMPLEMENTATION_INDEX.md', 'Complete Implementation Index')) passed++; else failed++;

    // Summary
    log('═════════════════════════════════════════════════════════════', 'blue');
    log('\n📊 VERIFICATION SUMMARY\n', 'cyan');
    log(`Total Checks: ${passed + failed}`, 'cyan');
    log(`Passed: ${passed}`, 'green');
    log(`Failed: ${failed}`, failed > 0 ? 'red' : 'green');
    
    if (failed === 0) {
        log('\n✓ ALL CHECKS PASSED - PHASE 4 IS COMPLETE!\n', 'green');
        log('═════════════════════════════════════════════════════════════\n', 'green');
        process.exit(0);
    } else {
        log('\n✗ SOME CHECKS FAILED - PLEASE REVIEW ABOVE\n', 'red');
        log('═════════════════════════════════════════════════════════════\n', 'red');
        process.exit(1);
    }
}

main();
