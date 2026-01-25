const { BrowserWindow } = require('electron');
const externalBrowserConnector = require('./external-browser-connector');

/**
 * DOM Capture Service - Captures and analyzes DOM elements from web pages
 * Provides utilities for inspecting page structure and generating test scenarios
 */
class DOMCaptureService {
    constructor() {
        this.capturedDOM = null;
        this.selectedElement = null;
        this.captureWindow = null;
    }

    /**
     * Start DOM capture session for a specific window
     * @param {BrowserWindow} mainWindow - The main application window
     * @returns {Object} Capture session details
     */
    async startCaptureSession(mainWindow) {
        try {
            console.log('[DOMCaptureService] Starting capture session...');
            
            // Use external browser connector to capture from running Chrome/Edge
            const result = await externalBrowserConnector.startCapture(mainWindow);
            return result;
        } catch (error) {
            console.error('[DOMCaptureService] Error starting capture:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get captured elements
     */
    async getCapturedElements(mainWindow) {
        try {
            // Get elements from external browser
            const result = await externalBrowserConnector.getCapturedElements();
            
            if (result.success) {
                console.log(`[DOMCaptureService] Retrieved ${result.count} captured elements from external browser`);
                return {
                    success: true,
                    elements: result.elements
                };
            } else {
                // Fallback to mainWindow capture if external fails
                const elements = await mainWindow.webContents.executeJavaScript(
                    'window.__selectedElements || []'
                );
                console.log(`[DOMCaptureService] Retrieved ${elements.length} captured elements from main window`);
                return {
                    success: true,
                    elements: elements
                };
            }
        } catch (error) {
            console.error('[DOMCaptureService] Error getting captured elements:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Clear capture session
     */
    async clearCapture(mainWindow) {
        try {
            await mainWindow.webContents.executeJavaScript(`
                window.__domCaptureActive = false;
                window.__selectedElements = [];
            `);
            
            console.log('[DOMCaptureService] Capture session cleared');
            return { success: true };
        } catch (error) {
            console.error('[DOMCaptureService] Error clearing capture:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get page structure and elements
     */
    async getPageStructure(mainWindow) {
        try {
            const structure = await mainWindow.webContents.executeJavaScript(`
                (function() {
                    const elements = [];
                    
                    // Find all interactive elements
                    ['button', 'input', 'select', 'textarea', 'a', '[role=button]'].forEach(selector => {
                        document.querySelectorAll(selector).forEach(el => {
                            if (el.offsetParent !== null) { // Visible elements only
                                elements.push({
                                    tag: el.tagName,
                                    id: el.id,
                                    class: el.className,
                                    type: el.type || el.getAttribute('role'),
                                    text: el.textContent.substring(0, 50),
                                    placeholder: el.placeholder,
                                    ariaLabel: el.getAttribute('aria-label')
                                });
                            }
                        });
                    });
                    
                    return {
                        url: window.location.href,
                        title: document.title,
                        elementCount: elements.length,
                        elements: elements.slice(0, 50) // Limit to 50
                    };
                })()
            `);
            
            return {
                success: true,
                structure: structure
            };
        } catch (error) {
            console.error('[DOMCaptureService] Error getting page structure:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Analyze selected elements and generate test scenarios
     */
    analyzeElements(elements) {
        try {
            const scenarios = [];
            
            elements.forEach(el => {
                const scenario = {
                    element: `${el.tag}${el.id ? '#' + el.id : el.class ? '.' + el.class : ''}`,
                    xpath: el.xpath,
                    testType: this.determineTestType(el),
                    testSteps: this.generateTestSteps(el),
                    assertions: this.generateAssertions(el)
                };
                scenarios.push(scenario);
            });
            
            console.log(`[DOMCaptureService] Generated ${scenarios.length} test scenarios`);
            return scenarios;
        } catch (error) {
            console.error('[DOMCaptureService] Error analyzing elements:', error);
            return [];
        }
    }

    /**
     * Determine test type based on element
     */
    determineTestType(el) {
        const tag = el.tag.toLowerCase();
        const type = el.type?.toLowerCase() || '';
        
        if (tag === 'button' || type === 'submit') return 'CLICK_ACTION';
        if (tag === 'input' && type === 'text') return 'TEXT_INPUT';
        if (tag === 'input' && type === 'checkbox') return 'CHECKBOX';
        if (tag === 'input' && type === 'radio') return 'RADIO';
        if (tag === 'select') return 'DROPDOWN';
        if (tag === 'a') return 'NAVIGATION';
        if (tag === 'form') return 'FORM_SUBMISSION';
        return 'GENERIC_INTERACTION';
    }

    /**
     * Generate test steps for element
     */
    generateTestSteps(el) {
        const steps = [];
        const type = this.determineTestType(el);
        const selector = `${el.tag}${el.id ? '#' + el.id : ''}`;
        
        switch (type) {
            case 'CLICK_ACTION':
                steps.push(`Locate element: ${selector}`);
                steps.push(`Verify element is enabled`);
                steps.push(`Click on element`);
                steps.push(`Wait for action to complete`);
                break;
            case 'TEXT_INPUT':
                steps.push(`Locate input field: ${selector}`);
                steps.push(`Clear existing text`);
                steps.push(`Enter test data`);
                steps.push(`Verify text is entered`);
                break;
            case 'DROPDOWN':
                steps.push(`Locate dropdown: ${selector}`);
                steps.push(`Click to open dropdown`);
                steps.push(`Select option`);
                steps.push(`Verify selection`);
                break;
            case 'CHECKBOX':
                steps.push(`Locate checkbox: ${selector}`);
                steps.push(`Check/Uncheck as needed`);
                steps.push(`Verify state`);
                break;
            default:
                steps.push(`Locate element: ${selector}`);
                steps.push(`Interact with element`);
                steps.push(`Verify outcome`);
        }
        
        return steps;
    }

    /**
     * Generate assertions for element
     */
    generateAssertions(el) {
        const assertions = [];
        const text = el.text || el.placeholder || el.ariaLabel || '';
        
        assertions.push(`Element should be visible`);
        assertions.push(`Element should be enabled`);
        
        if (el.tag.toLowerCase() === 'button' || el.text) {
            assertions.push(`Element text should contain: "${text.substring(0, 30)}"`);
        }
        
        if (el.type === 'text' || el.tag.toLowerCase() === 'input') {
            assertions.push(`Verify input can accept text`);
        }
        
        return assertions;
    }
}

module.exports = DOMCaptureService;
