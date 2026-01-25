const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const os = require('os');

/**
 * Test Execution Service - Executes generated test code
 * Supports multiple languages and frameworks
 */
class TestExecutionService {
    constructor() {
        this.executionHistory = [];
        this.activeExecutions = new Map();
    }

    /**
     * Execute test code
     * @param {string} code - Test code to execute
     * @param {string} language - Programming language
     * @param {string} framework - Test framework
     * @returns {Object} Execution result
     */
    async executeTest(code, language, framework, options = {}) {
        try {
            const executionId = this.generateExecutionId();
            const tempDir = path.join(os.tmpdir(), `test-${executionId}`);
            
            console.log(`[TestExecutionService] Starting execution: ${executionId}`);
            console.log(`[TestExecutionService] Language: ${language}, Framework: ${framework}`);

            // Create temp directory
            await fs.mkdir(tempDir, { recursive: true });

            let result;
            switch (language.toUpperCase()) {
                case 'JAVA':
                    result = await this.executeJava(code, framework, tempDir, executionId);
                    break;
                case 'PYTHON':
                    result = await this.executePython(code, framework, tempDir, executionId);
                    break;
                case 'JAVASCRIPT':
                case 'NODEJS':
                    result = await this.executeJavaScript(code, framework, tempDir, executionId);
                    break;
                default:
                    result = await this.executeGeneric(code, language, tempDir, executionId);
            }

            // Store in history
            this.executionHistory.push({
                id: executionId,
                timestamp: new Date(),
                language,
                framework,
                result
            });

            return result;
        } catch (error) {
            console.error('[TestExecutionService] Execution error:', error);
            return {
                success: false,
                error: error.message,
                output: ''
            };
        }
    }

    /**
     * Execute Java tests
     */
    async executeJava(code, framework, tempDir, executionId) {
        return new Promise((resolve) => {
            try {
                // Save code to file
                const javaFile = path.join(tempDir, 'GeneratedTest.java');
                fs.writeFile(javaFile, code);

                // Compile and run
                const javac = spawn('javac', [javaFile]);
                let compileOutput = '';
                let compileError = '';

                javac.stdout.on('data', (data) => {
                    compileOutput += data.toString();
                });

                javac.stderr.on('data', (data) => {
                    compileError += data.toString();
                });

                javac.on('close', (compileCode) => {
                    if (compileCode !== 0) {
                        resolve({
                            success: false,
                            stage: 'COMPILATION',
                            output: compileOutput,
                            error: compileError,
                            executionTime: 0
                        });
                        return;
                    }

                    // Run tests
                    const startTime = Date.now();
                    const java = spawn('java', ['-cp', tempDir, 'GeneratedTest']);
                    let testOutput = '';
                    let testError = '';

                    java.stdout.on('data', (data) => {
                        testOutput += data.toString();
                    });

                    java.stderr.on('data', (data) => {
                        testError += data.toString();
                    });

                    java.on('close', (code) => {
                        const executionTime = Date.now() - startTime;
                        resolve({
                            success: code === 0,
                            stage: 'EXECUTION',
                            output: testOutput,
                            error: testError,
                            exitCode: code,
                            executionTime,
                            framework
                        });
                    });
                });
            } catch (error) {
                resolve({
                    success: false,
                    error: error.message,
                    executionTime: 0
                });
            }
        });
    }

    /**
     * Execute Python tests
     */
    async executePython(code, framework, tempDir, executionId) {
        return new Promise((resolve) => {
            try {
                const pythonFile = path.join(tempDir, 'generated_test.py');
                fs.writeFile(pythonFile, code);

                const startTime = Date.now();
                const python = spawn('python', [pythonFile]);
                let output = '';
                let error = '';

                python.stdout.on('data', (data) => {
                    output += data.toString();
                });

                python.stderr.on('data', (data) => {
                    error += data.toString();
                });

                python.on('close', (code) => {
                    const executionTime = Date.now() - startTime;
                    resolve({
                        success: code === 0,
                        stage: 'EXECUTION',
                        output,
                        error,
                        exitCode: code,
                        executionTime,
                        framework
                    });
                });

                // Timeout after 30 seconds
                setTimeout(() => {
                    python.kill();
                    resolve({
                        success: false,
                        error: 'Test execution timeout (30s)',
                        executionTime: 30000
                    });
                }, 30000);
            } catch (error) {
                resolve({
                    success: false,
                    error: error.message,
                    executionTime: 0
                });
            }
        });
    }

    /**
     * Execute JavaScript/Node.js tests
     */
    async executeJavaScript(code, framework, tempDir, executionId) {
        return new Promise((resolve) => {
            try {
                const jsFile = path.join(tempDir, 'generated_test.js');
                fs.writeFile(jsFile, code);

                const startTime = Date.now();
                const node = spawn('node', [jsFile]);
                let output = '';
                let error = '';

                node.stdout.on('data', (data) => {
                    output += data.toString();
                });

                node.stderr.on('data', (data) => {
                    error += data.toString();
                });

                node.on('close', (code) => {
                    const executionTime = Date.now() - startTime;
                    resolve({
                        success: code === 0,
                        stage: 'EXECUTION',
                        output,
                        error,
                        exitCode: code,
                        executionTime,
                        framework
                    });
                });

                // Timeout after 30 seconds
                setTimeout(() => {
                    node.kill();
                    resolve({
                        success: false,
                        error: 'Test execution timeout (30s)',
                        executionTime: 30000
                    });
                }, 30000);
            } catch (error) {
                resolve({
                    success: false,
                    error: error.message,
                    executionTime: 0
                });
            }
        });
    }

    /**
     * Execute generic test (fallback)
     */
    async executeGeneric(code, language, tempDir, executionId) {
        return {
            success: false,
            error: `Language '${language}' execution not yet supported. Code is ready for manual execution.`,
            code: code,
            executionTime: 0
        };
    }

    /**
     * Parse test results from output
     */
    parseTestResults(output) {
        const results = {
            total: 0,
            passed: 0,
            failed: 0,
            skipped: 0,
            tests: []
        };

        // Parse TestNG/JUnit output
        const passMatch = output.match(/passed/gi);
        const failMatch = output.match(/failed/gi);
        const skipMatch = output.match(/skipped/gi);

        if (passMatch) results.passed = passMatch.length;
        if (failMatch) results.failed = failMatch.length;
        if (skipMatch) results.skipped = skipMatch.length;

        results.total = results.passed + results.failed + results.skipped;

        // Extract individual test results
        const testPattern = /(?:✓|✗|Test|test)\s+(.+?)(?:\n|$)/g;
        let match;
        while ((match = testPattern.exec(output)) !== null) {
            results.tests.push(match[1].trim());
        }

        return results;
    }

    /**
     * Get execution history
     */
    getExecutionHistory(limit = 10) {
        return this.executionHistory.slice(-limit).reverse();
    }

    /**
     * Get execution details
     */
    getExecutionDetails(executionId) {
        return this.executionHistory.find(e => e.id === executionId);
    }

    /**
     * Generate unique execution ID
     */
    generateExecutionId() {
        return `exec-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    }

    /**
     * Generate test summary
     */
    generateSummary(result) {
        const summary = {
            status: result.success ? 'PASSED' : 'FAILED',
            stage: result.stage || 'EXECUTION',
            duration: result.executionTime,
            exitCode: result.exitCode,
            hasOutput: !!result.output,
            hasError: !!result.error
        };

        if (result.output) {
            const parsed = this.parseTestResults(result.output);
            summary.testResults = parsed;
        }

        return summary;
    }

    /**
     * Clear execution history
     */
    clearHistory() {
        this.executionHistory = [];
    }
}

module.exports = TestExecutionService;
