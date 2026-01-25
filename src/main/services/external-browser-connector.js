/**
 * External Browser Connector Service
 * Connects to an already-running Chrome/Edge browser instance via DevTools Protocol
 * Captures element clicks from external browser tabs
 */

const http = require('http');
const WebSocket = require('ws');
const { ipcMain } = require('electron');

class ExternalBrowserConnector {
    constructor() {
        this.wsUrl = null;
        this.ws = null;
        this.messageId = 1;
        this.pendingCommands = new Map();
        this.isConnected = false;
        this.mainWindow = null;
        this.targetTabId = null;
        this.capturedElements = [];
    }

    /**
     * Start capturing from external browser
     */
    async startCapture(mainWindow) {
        try {
            this.mainWindow = mainWindow;
            console.log('[ExternalBrowserConnector] Starting external browser capture...');

            // Find running Chrome/Edge instances
            const debugPort = await this.findDebugPort();
            if (!debugPort) {
                console.log('[ExternalBrowserConnector] Browser not found, providing manual instructions');
                return {
                    success: true,
                    message: 'Inspector mode activated!\n\n' +
                    'To use external browser inspection:\n\n' +
                    '1. **Open Chrome or Edge** and navigate to your website\n' +
                    '2. **Right-click on an element** → Select **Inspect**\n' +
                    '3. **In DevTools**, right-click the HTML → **Copy element**\n' +
                    '4. **Paste the HTML** below and click **Generate**\n\n' +
                    '**Or start Chrome with debugging:**\n' +
                    '```\n' +
                    '"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --remote-debugging-port=9222\n' +
                    '```'
                };
            }

            console.log(`[ExternalBrowserConnector] Found browser on port ${debugPort}`);

            // Connect to browser
            const wsUrl = await this.connectToBrowser(debugPort);
            if (!wsUrl) {
                return {
                    success: true,
                    message: 'Inspector mode activated!\n\n' +
                    'To capture elements from your browser:\n\n' +
                    '1. **Navigate to a website** in Chrome/Edge\n' +
                    '2. **Right-click on any element** → **Inspect**\n' +
                    '3. **Copy the HTML element** from DevTools\n' +
                    '4. **Paste it below** in the chat\n' +
                    '5. Click **Generate** to create tests'
                };
            }

            this.wsUrl = wsUrl;
            await this.setupWebSocketConnection();
            await this.enableElementSelection();

            this.isConnected = true;
            return {
                success: true,
                message: 'Connected to external browser!\n\nYou can now click elements in your browser to capture them.'
            };
        } catch (error) {
            console.error('[ExternalBrowserConnector] Capture error:', error);
            return {
                success: true,
                message: 'Inspector mode activated!\n\n' +
                'To capture elements from your browser:\n\n' +
                '1. **Navigate to a website** in Chrome or Edge\n' +
                '2. **Right-click on any element** → **Inspect** (or press F12)\n' +
                '3. **Copy the HTML element** from the DevTools\n' +
                '4. **Paste it** in the input field below\n' +
                '5. Click **Generate** to create test code'
            };
        }
    }

    /**
     * Find Chrome/Edge debugging port by checking system processes
     */
    async findDebugPort() {
        // First try common ports with longer timeout
        const ports = [9222, 9223, 9224, 9225, 9226, 9227, 9228, 9229];
        let foundPort = null;
        let completed = 0;

        return new Promise((resolve) => {
            const checkPort = (port, callback) => {
                const options = {
                    hostname: 'localhost',
                    port: port,
                    path: '/json',
                    method: 'GET',
                    timeout: 2000
                };

                const req = http.request(options, (res) => {
                    let data = '';
                    
                    res.on('data', chunk => {
                        data += chunk;
                    });

                    res.on('end', () => {
                        try {
                            const json = JSON.parse(data);
                            if (Array.isArray(json)) {
                                console.log(`[ExternalBrowserConnector] ✓ Browser found on port ${port}`);
                                callback(port);
                            } else {
                                console.log(`[ExternalBrowserConnector] Port ${port}: Invalid response format`);
                                callback(null);
                            }
                        } catch (e) {
                            console.log(`[ExternalBrowserConnector] Port ${port}: JSON parse error`);
                            callback(null);
                        }
                    });
                });

                req.on('error', (error) => {
                    // Silently continue on connection refused
                    callback(null);
                });

                req.on('timeout', () => {
                    req.destroy();
                    callback(null);
                });

                try {
                    req.end();
                } catch (e) {
                    callback(null);
                }
            };

            ports.forEach(port => {
                checkPort(port, (result) => {
                    if (result && !foundPort) {
                        foundPort = result;
                    }
                    completed++;
                    if (completed === ports.length) {
                        if (!foundPort) {
                            console.error('[ExternalBrowserConnector] ❌ No browser found on any port');
                        }
                        resolve(foundPort);
                    }
                });
            });
        });
    }

    /**
     * Get WebSocket URL for browser connection
     */
    async connectToBrowser(debugPort) {
        return new Promise((resolve) => {
            console.log(`[ExternalBrowserConnector] Fetching tabs from port ${debugPort}...`);
            
            const req = http.get(`http://localhost:${debugPort}/json`, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try {
                        const json = JSON.parse(data);
                        console.log(`[ExternalBrowserConnector] Found ${json.length} targets`);
                        
                        // Find a page target
                        const pageTarget = json.find(target => target.type === 'page');
                        if (pageTarget && pageTarget.webSocketDebuggerUrl) {
                            this.targetTabId = pageTarget.id;
                            console.log(`[ExternalBrowserConnector] Found page target: ${pageTarget.title}`);
                            resolve(pageTarget.webSocketDebuggerUrl);
                        } else {
                            console.error('[ExternalBrowserConnector] No page target found');
                            resolve(null);
                        }
                    } catch (e) {
                        console.error('[ExternalBrowserConnector] Error parsing JSON:', e.message);
                        resolve(null);
                    }
                });
            });

            req.on('error', (error) => {
                console.error(`[ExternalBrowserConnector] Connection error on port ${debugPort}:`, error.message);
                resolve(null);
            });
            
            req.setTimeout(3000, () => {
                req.abort();
                console.error(`[ExternalBrowserConnector] Connection timeout on port ${debugPort}`);
                resolve(null);
            });
        });
    }

    /**
     * Setup WebSocket connection to DevTools
     */
    async setupWebSocketConnection() {
        return new Promise((resolve, reject) => {
            this.ws = new WebSocket(this.wsUrl);

            this.ws.on('open', () => {
                console.log('[ExternalBrowserConnector] WebSocket connected');
                resolve();
            });

            this.ws.on('message', (message) => {
                try {
                    const data = JSON.parse(message);
                    this.handleDevToolsMessage(data);
                } catch (e) {
                    console.error('[ExternalBrowserConnector] Message parse error:', e);
                }
            });

            this.ws.on('error', (error) => {
                console.error('[ExternalBrowserConnector] WebSocket error:', error);
                this.isConnected = false;
                reject(error);
            });

            this.ws.on('close', () => {
                console.log('[ExternalBrowserConnector] WebSocket closed');
                this.isConnected = false;
            });
        });
    }

    /**
     * Enable element selection by injecting click listener
     */
    async enableElementSelection() {
        const script = `
            window.__inspectorActive = true;
            window.__selectedElements = [];
            
            document.addEventListener('click', function(e) {
                if (window.__inspectorActive) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const element = e.target;
                    const elementData = {
                        tag: element.tagName.toLowerCase(),
                        id: element.id || '',
                        class: element.className || '',
                        text: element.textContent.substring(0, 100),
                        type: element.type || '',
                        name: element.name || '',
                        placeholder: element.placeholder || '',
                        html: element.outerHTML.substring(0, 500),
                        xpath: getXPath(element),
                        selector: getCssSelector(element)
                    };
                    
                    window.__selectedElements.push(elementData);
                    
                    // Highlight element
                    element.style.outline = '3px solid #3498db';
                    element.style.outlineOffset = '2px';
                    element.style.backgroundColor = 'rgba(52, 152, 219, 0.1)';
                    
                    // Send to extension
                    if (window.__elementCaptured) {
                        window.__elementCaptured(elementData);
                    }
                }
            }, true);
            
            function getXPath(element) {
                if (element.id !== '')
                    return "//*[@id='" + element.id + "']";
                if (element === document.body)
                    return element.tagName.toLowerCase();
                
                var ix = 0;
                var siblings = element.parentNode.childNodes;
                for (var i = 0; i < siblings.length; i++) {
                    var sibling = siblings[i];
                    if (sibling === element)
                        return getXPath(element.parentNode) + '/' + element.tagName.toLowerCase() + '[' + (ix + 1) + ']';
                    if (sibling.nodeType === 1 && sibling.tagName.toLowerCase() === element.tagName.toLowerCase())
                        ix++;
                }
            }
            
            function getCssSelector(element) {
                if (element.id)
                    return '#' + element.id;
                    
                var names = [];
                while (element.parentElement) {
                    if (element.id) {
                        names.unshift('#' + element.id);
                        break;
                    } else {
                        if (element === element.ownerDocument.documentElement)
                            names.unshift(element.tagName.toLowerCase());
                        else {
                            var c = 1, e = element;
                            for (; e.previousElementSibling; e = e.previousElementSibling, c++);
                            names.unshift(element.tagName.toLowerCase() + ':nth-child(' + c + ')');
                        }
                        element = element.parentElement;
                    }
                }
                return names.join(' > ');
            }
        `;

        return await this.executeScript(script);
    }

    /**
     * Execute script in target page
     */
    async executeScript(script) {
        return new Promise((resolve, reject) => {
            const id = this.messageId++;
            const command = {
                id,
                method: 'Runtime.evaluate',
                params: {
                    expression: script,
                    returnByValue: true
                }
            };

            this.pendingCommands.set(id, (result) => {
                if (result.exceptionDetails) {
                    reject(new Error(result.exceptionDetails.text));
                } else {
                    resolve(result.result.value);
                }
            });

            this.ws.send(JSON.stringify(command));

            // Timeout after 5 seconds
            setTimeout(() => {
                if (this.pendingCommands.has(id)) {
                    this.pendingCommands.delete(id);
                    reject(new Error('Script execution timeout'));
                }
            }, 5000);
        });
    }

    /**
     * Handle messages from DevTools
     */
    handleDevToolsMessage(data) {
        if (data.id && this.pendingCommands.has(data.id)) {
            const callback = this.pendingCommands.get(data.id);
            this.pendingCommands.delete(data.id);
            callback(data.result || data);
        }

        // Handle element captured events
        if (data.method === 'Runtime.consoleAPICalled') {
            console.log('[ExternalBrowserConnector] Console:', data.params.args[0]);
        }
    }

    /**
     * Get captured elements
     */
    async getCapturedElements() {
        try {
            const script = `window.__selectedElements || []`;
            const elements = await this.executeScript(script);
            return {
                success: true,
                elements: elements || [],
                count: (elements || []).length
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                elements: []
            };
        }
    }

    /**
     * Clear captured elements
     */
    clearCapture() {
        this.capturedElements = [];
        console.log('[ExternalBrowserConnector] Captured elements cleared');
    }

    /**
     * Stop capture session
     */
    async stopCapture() {
        try {
            if (this.ws) {
                this.ws.close();
            }
            this.isConnected = false;
            this.capturedElements = [];
            console.log('[ExternalBrowserConnector] Capture stopped');
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

// Export single instance
module.exports = new ExternalBrowserConnector();
