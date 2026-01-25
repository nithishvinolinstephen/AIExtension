const path = require('path');
const fs = require('fs').promises;
const os = require('os');

/**
 * Debug Service - Provides debugging capabilities for test execution
 * Includes breakpoints, logging, screenshots, and error analysis
 */
class DebugService {
    constructor() {
        this.breakpoints = new Map();
        this.logs = [];
        this.screenshots = [];
        this.debugSessions = new Map();
        this.errorAnalysis = [];
    }

    /**
     * Create debug session
     */
    createDebugSession(executionId, testCode) {
        try {
            const sessionId = this.generateSessionId();
            const session = {
                id: sessionId,
                executionId,
                created: new Date(),
                breakpoints: [],
                logs: [],
                screenshots: [],
                state: 'INITIALIZED',
                variables: {},
                stackTrace: []
            };

            this.debugSessions.set(sessionId, session);
            console.log(`[DebugService] Debug session created: ${sessionId}`);

            return {
                success: true,
                sessionId,
                message: 'Debug session initialized'
            };
        } catch (error) {
            console.error('[DebugService] Error creating session:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Set breakpoint
     */
    setBreakpoint(sessionId, lineNumber, condition = null) {
        try {
            const session = this.debugSessions.get(sessionId);
            if (!session) {
                return { success: false, error: 'Session not found' };
            }

            const breakpoint = {
                id: `bp-${lineNumber}-${Date.now()}`,
                lineNumber,
                condition,
                enabled: true,
                hitCount: 0
            };

            session.breakpoints.push(breakpoint);
            this.breakpoints.set(breakpoint.id, breakpoint);

            console.log(`[DebugService] Breakpoint set at line ${lineNumber}`);
            return { success: true, breakpoint };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Remove breakpoint
     */
    removeBreakpoint(sessionId, breakpointId) {
        try {
            const session = this.debugSessions.get(sessionId);
            if (!session) {
                return { success: false, error: 'Session not found' };
            }

            session.breakpoints = session.breakpoints.filter(bp => bp.id !== breakpointId);
            this.breakpoints.delete(breakpointId);

            console.log(`[DebugService] Breakpoint removed: ${breakpointId}`);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Log debug message
     */
    logDebug(sessionId, level, message, data = null) {
        try {
            const session = this.debugSessions.get(sessionId);
            if (!session) {
                return { success: false, error: 'Session not found' };
            }

            const logEntry = {
                timestamp: new Date(),
                level: level.toUpperCase(),
                message,
                data,
                color: this.getLogColor(level)
            };

            session.logs.push(logEntry);
            this.logs.push(logEntry);

            console.log(`[DebugService] [${level.toUpperCase()}] ${message}`);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Capture screenshot on failure
     */
    async captureScreenshot(sessionId, testName, errorDetails) {
        try {
            const session = this.debugSessions.get(sessionId);
            if (!session) {
                return { success: false, error: 'Session not found' };
            }

            const screenshotData = {
                id: `ss-${Date.now()}`,
                timestamp: new Date(),
                testName,
                errorDetails,
                path: await this.saveScreenshot(testName, errorDetails)
            };

            session.screenshots.push(screenshotData);
            this.screenshots.push(screenshotData);

            console.log(`[DebugService] Screenshot captured for test: ${testName}`);
            return { success: true, screenshot: screenshotData };
        } catch (error) {
            console.error('[DebugService] Screenshot capture error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Save screenshot to file
     */
    async saveScreenshot(testName, errorDetails) {
        try {
            const screenshotDir = path.join(os.tmpdir(), 'test-screenshots');
            await fs.mkdir(screenshotDir, { recursive: true });

            const filename = `${testName}-${Date.now()}.json`;
            const filepath = path.join(screenshotDir, filename);

            const screenshotData = {
                testName,
                timestamp: new Date().toISOString(),
                error: errorDetails,
                html: errorDetails.html || null,
                stack: errorDetails.stack || null
            };

            await fs.writeFile(filepath, JSON.stringify(screenshotData, null, 2));
            return filepath;
        } catch (error) {
            console.error('[DebugService] Error saving screenshot:', error);
            throw error;
        }
    }

    /**
     * Analyze error
     */
    analyzeError(error, context = {}) {
        try {
            const analysis = {
                id: `err-${Date.now()}`,
                timestamp: new Date(),
                message: error.message,
                stack: error.stack,
                type: error.name || 'Error',
                context,
                suggestions: this.generateSuggestions(error)
            };

            this.errorAnalysis.push(analysis);
            console.log(`[DebugService] Error analyzed: ${error.message}`);

            return { success: true, analysis };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }

    /**
     * Generate debugging suggestions
     */
    generateSuggestions(error) {
        const suggestions = [];
        const message = error.message?.toLowerCase() || '';

        if (message.includes('timeout')) {
            suggestions.push('Element wait time exceeded. Increase wait timeout or check element locator.');
            suggestions.push('Consider using explicit waits instead of implicit waits.');
        }

        if (message.includes('not found') || message.includes('no such element')) {
            suggestions.push('Element not found. Verify XPath or CSS selector is correct.');
            suggestions.push('Check if element is within an iframe or requires scrolling.');
        }

        if (message.includes('stale')) {
            suggestions.push('Stale element reference. DOM has been refreshed. Relocate the element.');
            suggestions.push('Consider re-finding the element before interaction.');
        }

        if (message.includes('permission') || message.includes('denied')) {
            suggestions.push('Permission denied. Check application permissions and security settings.');
        }

        if (message.includes('network') || message.includes('connection')) {
            suggestions.push('Network error. Verify internet connection and server availability.');
        }

        if (suggestions.length === 0) {
            suggestions.push('Check test prerequisites are met.');
            suggestions.push('Verify environment configuration is correct.');
        }

        return suggestions;
    }

    /**
     * Get debug logs for session
     */
    getSessionLogs(sessionId, level = null) {
        const session = this.debugSessions.get(sessionId);
        if (!session) return [];

        if (level) {
            return session.logs.filter(log => log.level === level.toUpperCase());
        }
        return session.logs;
    }

    /**
     * Get debug session
     */
    getDebugSession(sessionId) {
        return this.debugSessions.get(sessionId) || null;
    }

    /**
     * Get error analysis
     */
    getErrorAnalysis(limit = 10) {
        return this.errorAnalysis.slice(-limit).reverse();
    }

    /**
     * End debug session
     */
    endDebugSession(sessionId) {
        try {
            const session = this.debugSessions.get(sessionId);
            if (!session) {
                return { success: false, error: 'Session not found' };
            }

            session.state = 'CLOSED';
            session.ended = new Date();

            console.log(`[DebugService] Debug session ended: ${sessionId}`);

            return {
                success: true,
                summary: {
                    duration: session.ended - session.created,
                    logCount: session.logs.length,
                    breakpointCount: session.breakpoints.length,
                    screenshotCount: session.screenshots.length
                }
            };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Get log color
     */
    getLogColor(level) {
        const colors = {
            'DEBUG': '#888888',
            'INFO': '#0066cc',
            'WARN': '#ff9900',
            'ERROR': '#cc0000',
            'SUCCESS': '#00cc00'
        };
        return colors[level.toUpperCase()] || '#000000';
    }

    /**
     * Generate session ID
     */
    generateSessionId() {
        return `debug-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    }

    /**
     * Export debug report
     */
    async exportDebugReport(sessionId, format = 'html') {
        try {
            const session = this.debugSessions.get(sessionId);
            if (!session) {
                throw new Error('Session not found');
            }

            if (format === 'html') {
                return this.generateHTMLDebugReport(session);
            } else if (format === 'json') {
                return {
                    filename: `debug-${sessionId}.json`,
                    content: JSON.stringify(session, null, 2),
                    mimeType: 'application/json'
                };
            }
        } catch (error) {
            console.error('[DebugService] Export error:', error);
            throw error;
        }
    }

    /**
     * Generate HTML debug report
     */
    generateHTMLDebugReport(session) {
        const html = `
<!DOCTYPE html>
<html>
<head>
    <title>Debug Report - ${session.id}</title>
    <style>
        body { font-family: 'Courier New', monospace; background: #1e1e1e; color: #d4d4d4; margin: 0; padding: 20px; }
        .container { max-width: 1200px; margin: 0 auto; }
        .header { border-bottom: 2px solid #007acc; padding-bottom: 15px; margin-bottom: 20px; }
        .title { font-size: 24px; font-weight: bold; }
        .session-info { color: #858585; font-size: 12px; }
        .section { margin-bottom: 30px; }
        .section-title { font-size: 16px; font-weight: bold; background: #007acc; padding: 10px; }
        .logs { background: #252526; padding: 15px; border-radius: 4px; max-height: 400px; overflow-y: auto; }
        .log-entry { padding: 5px 0; border-bottom: 1px solid #3e3e42; }
        .log-level { display: inline-block; width: 70px; font-weight: bold; }
        .log-debug { color: #858585; }
        .log-info { color: #4ec9b0; }
        .log-warn { color: #dcdcaa; }
        .log-error { color: #f48771; }
        .breakpoints { background: #252526; padding: 15px; border-radius: 4px; }
        .breakpoint { padding: 8px; background: #1e1e1e; margin: 5px 0; border-left: 3px solid #f48771; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #3e3e42; }
        th { background: #1e1e1e; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="title">Debug Report</div>
            <div class="session-info">Session: ${session.id}</div>
            <div class="session-info">Created: ${session.created.toISOString()}</div>
        </div>

        <div class="section">
            <div class="section-title">Debug Logs (${session.logs.length})</div>
            <div class="logs">
                ${session.logs.map(log => `
                    <div class="log-entry">
                        <span class="log-level log-${log.level.toLowerCase()}">${log.level}</span>
                        <span>${log.message}</span>
                    </div>
                `).join('')}
            </div>
        </div>

        <div class="section">
            <div class="section-title">Breakpoints (${session.breakpoints.length})</div>
            <div class="breakpoints">
                ${session.breakpoints.length > 0 ? session.breakpoints.map(bp => `
                    <div class="breakpoint">
                        Line ${bp.lineNumber} - Hit Count: ${bp.hitCount}
                        ${bp.condition ? `<br/>Condition: ${bp.condition}` : ''}
                    </div>
                `).join('') : '<p>No breakpoints set</p>'}
            </div>
        </div>

        <div class="section">
            <div class="section-title">Screenshots (${session.screenshots.length})</div>
            ${session.screenshots.length > 0 ? `
                <table>
                    <tr>
                        <th>Test Name</th>
                        <th>Timestamp</th>
                        <th>Path</th>
                    </tr>
                    ${session.screenshots.map(ss => `
                        <tr>
                            <td>${ss.testName}</td>
                            <td>${ss.timestamp.toISOString()}</td>
                            <td>${ss.path}</td>
                        </tr>
                    `).join('')}
                </table>
            ` : '<p>No screenshots captured</p>'}
        </div>
    </div>
</body>
</html>
        `;

        return {
            filename: `debug-${session.id}.html`,
            content: html,
            mimeType: 'text/html'
        };
    }

    /**
     * Clear old sessions
     */
    clearOldSessions(ageInMinutes = 60) {
        const now = new Date();
        const oldDate = new Date(now.getTime() - ageInMinutes * 60 * 1000);

        for (const [sessionId, session] of this.debugSessions) {
            if (session.created < oldDate) {
                this.debugSessions.delete(sessionId);
            }
        }
    }
}

module.exports = DebugService;
