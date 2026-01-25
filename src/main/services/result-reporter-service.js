const moment = require('moment');

/**
 * Result Reporter Service - Generates detailed test execution reports
 * Creates comprehensive HTML, JSON, and text-based reports
 */
class ResultReporterService {
    constructor() {
        this.reports = [];
    }

    /**
     * Generate comprehensive test report
     */
    generateReport(execution) {
        try {
            const report = {
                id: execution.id,
                timestamp: new Date(),
                language: execution.language,
                framework: execution.framework,
                result: execution.result,
                summary: this.generateSummary(execution),
                details: this.generateDetails(execution),
                html: this.generateHTMLReport(execution),
                json: this.generateJSONReport(execution),
                text: this.generateTextReport(execution)
            };

            this.reports.push(report);
            console.log('[ResultReporterService] Report generated:', report.id);
            
            return report;
        } catch (error) {
            console.error('[ResultReporterService] Report generation error:', error);
            throw error;
        }
    }

    /**
     * Generate execution summary
     */
    generateSummary(execution) {
        const result = execution.result;
        
        return {
            status: result.success ? '✅ PASSED' : '❌ FAILED',
            duration: `${result.executionTime}ms`,
            stage: result.stage || 'EXECUTION',
            language: execution.language,
            framework: execution.framework,
            timestamp: new Date().toISOString(),
            testCount: result.output ? this.parseTestCount(result.output) : 0
        };
    }

    /**
     * Generate detailed report
     */
    generateDetails(execution) {
        const result = execution.result;

        return {
            compilation: {
                status: result.stage !== 'COMPILATION' || result.success ? 'PASS' : 'FAIL',
                error: result.stage === 'COMPILATION' ? result.error : null
            },
            execution: {
                status: result.success ? 'PASS' : 'FAIL',
                exitCode: result.exitCode,
                duration: result.executionTime,
                error: result.error,
                output: result.output
            },
            testResults: result.output ? this.parseTestResults(result.output) : {}
        };
    }

    /**
     * Generate HTML report
     */
    generateHTMLReport(execution) {
        const result = execution.result;
        const summary = this.generateSummary(execution);

        const html = `
<!DOCTYPE html>
<html>
<head>
    <title>Test Execution Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1000px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
        .header { border-bottom: 2px solid #007bff; padding-bottom: 10px; margin-bottom: 20px; }
        .status { font-size: 24px; font-weight: bold; }
        .status.pass { color: #28a745; }
        .status.fail { color: #dc3545; }
        .section { margin-bottom: 30px; }
        .section-title { font-size: 18px; font-weight: bold; background: #f0f0f0; padding: 10px; border-radius: 4px; margin-bottom: 10px; }
        .details { background: #f9f9f9; padding: 15px; border-left: 4px solid #007bff; }
        .output { background: #222; color: #0f0; padding: 15px; border-radius: 4px; overflow-x: auto; font-family: monospace; font-size: 12px; }
        .error { background: #ffe0e0; color: #8b0000; padding: 15px; border-radius: 4px; border-left: 4px solid #dc3545; }
        .pass { color: #28a745; font-weight: bold; }
        .fail { color: #dc3545; font-weight: bold; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background: #f0f0f0; }
        .timestamp { color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="status ${result.success ? 'pass' : 'fail'}">
                ${summary.status}
            </div>
            <div class="timestamp">${summary.timestamp}</div>
        </div>

        <div class="section">
            <div class="section-title">Execution Summary</div>
            <div class="details">
                <table>
                    <tr>
                        <th>Language</th>
                        <td>${execution.language}</td>
                    </tr>
                    <tr>
                        <th>Framework</th>
                        <td>${execution.framework}</td>
                    </tr>
                    <tr>
                        <th>Duration</th>
                        <td>${summary.duration}</td>
                    </tr>
                    <tr>
                        <th>Stage</th>
                        <td>${summary.stage}</td>
                    </tr>
                </table>
            </div>
        </div>

        ${result.output ? `
        <div class="section">
            <div class="section-title">Test Output</div>
            <div class="output">${result.output.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
        </div>
        ` : ''}

        ${result.error ? `
        <div class="section">
            <div class="section-title">Error Details</div>
            <div class="error">${result.error.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
        </div>
        ` : ''}
    </div>
</body>
</html>
        `;

        return html;
    }

    /**
     * Generate JSON report
     */
    generateJSONReport(execution) {
        return {
            execution: {
                id: execution.id,
                language: execution.language,
                framework: execution.framework,
                timestamp: new Date().toISOString()
            },
            result: {
                success: execution.result.success,
                stage: execution.result.stage,
                exitCode: execution.result.exitCode,
                duration: execution.result.executionTime,
                error: execution.result.error
            },
            output: execution.result.output ? execution.result.output.split('\n') : [],
            testResults: execution.result.output ? this.parseTestResults(execution.result.output) : {}
        };
    }

    /**
     * Generate text-based report
     */
    generateTextReport(execution) {
        const result = execution.result;
        const lines = [];

        lines.push('═══════════════════════════════════════════════════════════');
        lines.push('TEST EXECUTION REPORT');
        lines.push('═══════════════════════════════════════════════════════════');
        lines.push('');
        lines.push(`Status: ${result.success ? '✅ PASSED' : '❌ FAILED'}`);
        lines.push(`Language: ${execution.language}`);
        lines.push(`Framework: ${execution.framework}`);
        lines.push(`Duration: ${result.executionTime}ms`);
        lines.push(`Timestamp: ${new Date().toISOString()}`);
        lines.push('');
        
        if (result.stage === 'COMPILATION') {
            lines.push('─ COMPILATION STAGE ─');
            lines.push(result.error || 'No error details');
            lines.push('');
        }

        lines.push('─ EXECUTION STAGE ─');
        lines.push(`Exit Code: ${result.exitCode}`);
        
        if (result.output) {
            lines.push('');
            lines.push('OUTPUT:');
            lines.push(result.output);
        }

        if (result.error) {
            lines.push('');
            lines.push('ERROR:');
            lines.push(result.error);
        }

        lines.push('');
        lines.push('═══════════════════════════════════════════════════════════');

        return lines.join('\n');
    }

    /**
     * Parse test count from output
     */
    parseTestCount(output) {
        const passMatch = output.match(/\d+\s+passed/i);
        const failMatch = output.match(/\d+\s+failed/i);
        
        let count = 0;
        if (passMatch) count += parseInt(passMatch[0]);
        if (failMatch) count += parseInt(failMatch[0]);
        
        return count || output.split('\n').filter(line => line.includes('test')).length;
    }

    /**
     * Parse detailed test results
     */
    parseTestResults(output) {
        const results = {
            passed: [],
            failed: [],
            skipped: []
        };

        const lines = output.split('\n');
        lines.forEach(line => {
            if (line.includes('✓') || line.includes('PASS')) {
                results.passed.push(line.trim());
            } else if (line.includes('✗') || line.includes('FAIL')) {
                results.failed.push(line.trim());
            } else if (line.includes('S') || line.includes('SKIP')) {
                results.skipped.push(line.trim());
            }
        });

        return results;
    }

    /**
     * Get all reports
     */
    getReports(limit = 20) {
        return this.reports.slice(-limit).reverse();
    }

    /**
     * Get report by ID
     */
    getReport(reportId) {
        return this.reports.find(r => r.id === reportId);
    }

    /**
     * Export report as format
     */
    exportReport(reportId, format = 'html') {
        const report = this.getReport(reportId);
        if (!report) {
            throw new Error(`Report ${reportId} not found`);
        }

        switch (format.toLowerCase()) {
            case 'html':
                return {
                    filename: `report-${reportId}.html`,
                    content: report.html,
                    mimeType: 'text/html'
                };
            case 'json':
                return {
                    filename: `report-${reportId}.json`,
                    content: JSON.stringify(report.json, null, 2),
                    mimeType: 'application/json'
                };
            case 'text':
            case 'txt':
                return {
                    filename: `report-${reportId}.txt`,
                    content: report.text,
                    mimeType: 'text/plain'
                };
            default:
                throw new Error(`Unsupported format: ${format}`);
        }
    }

    /**
     * Generate statistics
     */
    getStatistics() {
        const stats = {
            totalExecutions: this.reports.length,
            passed: this.reports.filter(r => r.result.success).length,
            failed: this.reports.filter(r => !r.result.success).length,
            averageDuration: 0,
            byLanguage: {},
            byFramework: {}
        };

        if (stats.totalExecutions > 0) {
            const totalDuration = this.reports.reduce((sum, r) => sum + r.result.executionTime, 0);
            stats.averageDuration = Math.round(totalDuration / stats.totalExecutions);
        }

        this.reports.forEach(r => {
            stats.byLanguage[r.language] = (stats.byLanguage[r.language] || 0) + 1;
            stats.byFramework[r.framework] = (stats.byFramework[r.framework] || 0) + 1;
        });

        return stats;
    }

    /**
     * Clear all reports
     */
    clearReports() {
        this.reports = [];
    }
}

module.exports = ResultReporterService;
