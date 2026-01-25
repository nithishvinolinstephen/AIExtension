import { getPrompt } from '../scripts/prompts.js';

// Constants
const INITIAL_SYSTEM_MESSAGE = ``;

class ChatUI {
    constructor() {
        // Grab references
        this.messagesContainer     = document.getElementById('chatMessages');
        this.inputField            = document.getElementById('chatInput');
        this.sendButton            = document.getElementById('sendMessage');
        this.inspectorButton       = document.getElementById('inspectorButton');
        this.resetButton           = document.getElementById('resetChat');
        this.runTestButton         = document.getElementById('runTestButton');
        this.pushAndRunButton      = document.getElementById('pushAndRunButton');

        // Language / Browser dropdown

        // Language / Browser dropdown
        this.languageBindingSelect = document.getElementById('languageBinding');
        this.browserEngineSelect   = document.getElementById('browserEngine');

        // Additional states
        this.selectedDomContent    = null;
        this.isInspecting          = false;
        this.markdownReady         = false;
        this.codeGeneratorType     = 'SELENIUM_JAVA_PAGE_ONLY'; // default 
        this.tokenWarningThreshold = 10000;
        this.selectedModel         = '';
        this.selectedProvider      = '';
        this.generatedCode         = '';

        // Clear existing messages + add initial system message
        this.messagesContainer.innerHTML = `
            <div class="loading-container">
                <div class="loading-spinner"></div>
            </div>
        `;
        this.addMessage(INITIAL_SYSTEM_MESSAGE, 'system');

        // Initialize everything
        this.initialize();
        this.initializeMarkdown();
        this.initializeTokenThreshold();
        this.initializeCodeGeneratorType();
    }

    initialize() {
        // Reset chat
        if (this.resetButton) {
            this.resetButton.addEventListener('click', () => {
                this.messagesContainer.innerHTML = '';
                this.addMessage(INITIAL_SYSTEM_MESSAGE, 'system');
                this.selectedDomContent = null;
                this.generatedCode = '';
                this.inspectorButton.classList.remove('has-content','active');
                this.inspectorButton.innerHTML = `
                    <i class="fas fa-mouse-pointer"></i>
                    <span>Inspect</span>
                `;
                this.isInspecting = false;
                
                // Hide all action buttons
                if (this.runTestButton) this.runTestButton.style.display = 'none';
            });
        }

        // Load stored keys (Electron App)
        this.loadStoredKeys();

        // Listen for storage changes (Electron App)
        if (window.electronAPI) {
            window.electronAPI.storage.onStorageChange((data) => {
                if (data.key === 'groqApiKey' && data.value) {
                    this.groqAPI = new GroqAPI(data.value);
                }
                if (data.key === 'openaiApiKey' && data.value) {
                    this.openaiAPI = new OpenAIAPI(data.value);
                }
                if (data.key === 'testleafApiKey' && data.value) {
                    this.testleafAPI = new TestleafAPI(data.value);
                }
                if (data.key === 'selectedModel') {
                    this.selectedModel = data.value || '';
                }
                if (data.key === 'selectedProvider') {
                    this.selectedProvider = data.value || '';
                }
            });

            // Listen for DOM capture from inspector
            window.electronAPI.dom.onCaptured((data) => {
                this.selectedDomContent = data.content;
                this.inspectorButton.classList.add('has-content');
            });
        }

        // Send button
        this.sendButton.addEventListener('click', () => this.sendMessage());
        this.inputField.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Inspector button
        this.inspectorButton.addEventListener('click', async () => {
            try {
                this.isInspecting = !this.isInspecting;
                this.updateInspectorButtonState();

                if (window.electronAPI) {
                    // Electron app - connect to external Chrome/Edge browser
                    console.log('[UI] Activating external browser inspector...');
                    const result = await window.electronAPI.dom.startCapture();
                    if (result.success) {
                        this.addMessage(
                            '✅ Inspector activated. Click elements on the page...',
                            'system'
                        );
                        console.log('[UI] Inspector activated for external browser');
                    } else {
                        // Display error message (may contain markdown)
                        this.addMessage(result.error || 'Failed to activate inspector', 'system');
                        this.isInspecting = false;
                        this.updateInspectorButtonState();
                    }
                } else {
                    // Fallback for Chrome extension
                    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                    if (!tab) return;
                    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
                        console.log('Cannot use inspector on this page');
                        return;
                    }
                    try {
                        await chrome.scripting.executeScript({
                            target: { tabId: tab.id },
                            files: ['src/content/content.js']
                        });
                    } catch (error) {
                        if (!error.message.includes('already been injected')) {
                            throw error;
                        }
                    }
                    const port = chrome.tabs.connect(tab.id);
                    port.postMessage({ type: 'TOGGLE_INSPECTOR', reset: true });
                }
            } catch (error) {
                console.error('[UI] Inspector error:', error);
                this.addMessage('❌ Failed to activate inspector. Please try again.', 'system');
                this.isInspecting = false;
                this.updateInspectorButtonState();
            }
        });

        // Run Test button
        if (this.runTestButton) {
            this.runTestButton.addEventListener('click', () => this.runCucumberTest());
        }

        // Push & Run button
        if (this.pushAndRunButton) {
            this.pushAndRunButton.addEventListener('click', () => this.pushToGitHubAndRun());
        }

    }

    // ===================
    // Markdown / Parsing
    // ===================
    initializeMarkdown() {
        const checkLibraries = setInterval(() => {
            if (window.marked && window.Prism) {
                
                window.marked.setOptions({
                    highlight: (code, lang) => {
                        // Normalize language name
                        let normalizedLang = lang?.toLowerCase().trim();
                        
                        // Map common language aliases
                        const languageMap = {
                            'feature': 'gherkin',
                            'cucumber': 'gherkin',
                            'bdd': 'gherkin'
                        };
                        
                        if (languageMap[normalizedLang]) {
                            normalizedLang = languageMap[normalizedLang];
                        }
                        
                        if (normalizedLang && Prism.languages[normalizedLang]) {
                            try {
                                return Prism.highlight(code, Prism.languages[normalizedLang], normalizedLang);
                            } catch (e) {
                                console.error('Prism highlight error:', e);
                                return code;
                            }
                        }
                        return code;
                    },
                    langPrefix: 'language-',
                    breaks: true,
                    gfm: true
                });
                const renderer = new marked.Renderer();
            renderer.code = (code, language) => {
                console.log('🎨 Rendering code block:', { language, codeLength: code?.length });
                
                if (typeof code === 'object') {
                    if (code.text) {
                        code = code.text;
                    } else if (code.raw) {
                        code = code.raw.replace(/^```[\\w]*\\n/, '').replace(/\\n```$/, '');
                    } else {
                        code = JSON.stringify(code, null, 2);
                    }
                }
                
                // Normalize language name
                let validLanguage = language?.toLowerCase().trim() || 'typescript';
                console.log('Original language:', language, '-> Normalized:', validLanguage);
                
                // Map common language aliases
                const languageMap = {
                    'feature': 'gherkin',
                    'cucumber': 'gherkin',
                    'bdd': 'gherkin',
                    'js': 'javascript',
                    'ts': 'typescript',
                    'py': 'python',
                    'cs': 'csharp'
                };
                
                if (languageMap[validLanguage]) {
                    console.log('Language mapped:', validLanguage, '->', languageMap[validLanguage]);
                    validLanguage = languageMap[validLanguage];
                }
                
                let highlighted = code;
                
                // Check if Prism language is available
                if (validLanguage && Prism.languages[validLanguage]) {
                    try {
                        console.log('Highlighting with Prism for language:', validLanguage);
                        highlighted = Prism.highlight(code, Prism.languages[validLanguage], validLanguage);
                        console.log('✅ Highlighting successful');
                    } catch (e) {
                        console.error('❌ Highlighting failed for', validLanguage, ':', e);
                        highlighted = code;
                    }
                } else {
                    console.warn('⚠️ Language not supported by Prism:', validLanguage);
                }
                
                const result = `<pre class=\"language-${validLanguage}\"><code class=\"language-${validLanguage}\">${highlighted}</code></pre>`;
                console.log('Final HTML classes:', `language-${validLanguage}`);
                return result;
            };
                window.marked.setOptions({ renderer });
                this.markdownReady = true;
                clearInterval(checkLibraries);
            }
        }, 100);
    }



    parseMarkdown(content) {
        if (!this.markdownReady) {
            return `<pre>${content}</pre>`;
        }
        let textContent;
        if (typeof content === 'string') {
            const match = content.match(/^```(\w+)/);
            textContent = content.replace(/^```\w+/, '```');
        } else if (typeof content === 'object') {
            textContent = content.content || 
                         content.message?.content ||
                         content.choices?.[0]?.message?.content ||
                         JSON.stringify(content, null, 2);
        } else {
            textContent = String(content);
        }
        let processedContent = textContent
            .replace(/&#x60;/g, '`')
            .replace(/&grave;/g, '`')
            .replace(/\\n/g, '\n')
            .replace(/\\"/g, '"')
            .replace(/```(\w*)/g, '\n```$1\n')
            .replace(/```\s*$/g, '\n```\n')
            .replace(/\n{3,}/g, '\n\n');
        try {
            const renderer = new marked.Renderer();
            renderer.code = (code, language) => {
                if (typeof code === 'object') {
                    if (code.text) {
                        code = code.text;
                    } else if (code.raw) {
                        code = code.raw.replace(/^```[\w]*\n/, '').replace(/\n```$/, '');
                    } else {
                        code = JSON.stringify(code, null, 2);
                    }
                }
                const validLanguage = language?.toLowerCase().trim() || 'typescript';
                let highlighted = code;
                if (validLanguage && Prism.languages[validLanguage]) {
                    try {
                        highlighted = Prism.highlight(code, Prism.languages[validLanguage], validLanguage);
                    } catch (e) {
                        console.error('Highlighting failed:', e);
                    }
                }
                return `<pre class="language-${validLanguage}"><code class="language-${validLanguage}">${highlighted}</code></pre>`;
            };
            window.marked.setOptions({ renderer });
            const parsed = window.marked.parse(processedContent);
            
            // Apply syntax highlighting after DOM is updated
            setTimeout(() => {
                const codeBlocks = document.querySelectorAll('pre code[class*="language-"]');
                console.log('📝 Post-parse highlighting for', codeBlocks.length, 'code blocks');
                
                codeBlocks.forEach((block, index) => {
                    // Standard Prism highlighting for all languages
                    try {
                        Prism.highlightElement(block);
                    } catch (e) {
                        console.error('Prism highlighting error:', e);
                    }
                });
            }, 100);
            
            return parsed;
        } catch (error) {
            console.error('Markdown parsing error:', error);
            return `<pre>${textContent}</pre>`;
        }
    }

    // ===================
    // Storage Operations
    // ===================
    async loadStoredKeys() {
        try {
            if (window.electronAPI) {
                // Electron app - use IPC
                const groqKey = await window.electronAPI.storage.get('groqApiKey');
                const openaiKey = await window.electronAPI.storage.get('openaiApiKey');
                const testleafKey = await window.electronAPI.storage.get('testleafApiKey');
                const model = await window.electronAPI.storage.get('selectedModel');
                const provider = await window.electronAPI.storage.get('selectedProvider');

                if (groqKey) this.groqAPI = new GroqAPI(groqKey);
                if (openaiKey) this.openaiAPI = new OpenAIAPI(openaiKey);
                if (testleafKey) this.testleafAPI = new TestleafAPI(testleafKey);

                this.selectedModel = model || '';
                this.selectedProvider = provider || '';
            }
        } catch (error) {
            console.error('Error loading stored keys:', error);
        }
    }

    // =============
    // Send Message
    // =============
    async sendMessage() {
        const userMsg = this.inputField.value.trim();
        let apiRef = null;
        this.isInspecting = false;
        this.updateInspectorButtonState();
      
        if (this.selectedProvider === 'groq') apiRef = this.groqAPI;
        else if (this.selectedProvider === 'openai') apiRef = this.openaiAPI;
        else apiRef = this.testleafAPI;
        
        if (!apiRef) {
            this.addMessage(`❌ Please set your ${this.selectedProvider} API key in the Settings tab.`, 'system');
            return;
        }

        if (!this.selectedDomContent) {
            this.addMessage('❌ Please select some DOM on the page first using the Inspect button.', 'system');
            return;
        }

        try {
            const lang = this.languageBindingSelect.value;
            const eng = this.browserEngineSelect.value;
            const pageUrl = 'captured-element';
            const promptKeys = this.getPromptKeys(lang, eng);

            const finalSnippet = typeof this.selectedDomContent === 'string'
                ? this.selectedDomContent
                : JSON.stringify(this.selectedDomContent, null, 2);

            this.sendButton.disabled = true;
            this.inputField.disabled = true;
            this.sendButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
            this.addMessage(userMsg, 'user');
            this.inputField.value = '';

            let combinedContent = '';
            let totalInputTokens = 0;
            let totalOutputTokens = 0;

            console.log('[GENERATE] Starting code generation...');
            console.log('[GENERATE] Language:', lang);
            console.log('[GENERATE] Engine:', eng);
            console.log('[GENERATE] Provider:', this.selectedProvider);

            for (const key of promptKeys) {
                const builtPrompt = getPrompt(key, {
                    domContent: finalSnippet,
                    pageUrl: pageUrl,
                    userAction: userMsg || '',
                });

                const finalPrompt = builtPrompt + "\n\nAdditional Instructions: " + (userMsg || 'Generate test code for this UI element');
                
                console.log('[GENERATE] Calling API:', this.selectedProvider);
                const resp = await apiRef.sendMessage(finalPrompt, this.selectedModel);
                const returned = resp?.content || resp;
                combinedContent += returned.trim() + '\n\n';

                totalInputTokens += resp.usage?.input_tokens || 0;
                totalOutputTokens += resp.usage?.output_tokens || 0;
            }

            const loader = this.messagesContainer.querySelector('.loading-indicator.active');
            if (loader) loader.remove();

            console.log('[GENERATE] ✅ Code generation complete');
            this.addMessageWithMetadata(combinedContent.trim(), 'assistant', {
                inputTokens: totalInputTokens,
                outputTokens: totalOutputTokens
            });

            this.selectedDomContent = null;
            this.inspectorButton.classList.remove('has-content','active');
            this.inspectorButton.innerHTML = `
                <i class="fas fa-mouse-pointer"></i>
                <span>Inspect</span>
            `;
            this.isInspecting = false;
            
            // Store generated code
            this.generatedCode = combinedContent.trim();
            
            // Show execution buttons if in Electron
            if (window.electronAPI && this.runTestButton) {
                this.runTestButton.style.display = 'block';
                console.log('[GENERATE] Showing Run Test button');
            }
        } catch (err) {
            console.error('[GENERATE] Error:', err);
            const loader = this.messagesContainer.querySelector('.loading-indicator.active');
            if (loader) loader.remove();
            this.addMessage(`❌ Generation Error: ${err.message}`, 'system');
        } finally {
            this.sendButton.disabled = false;
            this.inputField.disabled = false;
            this.sendButton.innerHTML = '<i class="fas fa-paper-plane"></i> Generate';
        }
    }
      

    // ==============
    // addMessage UI
    // ==============
    addMessage(content, type) {
        if (!content) return;
        const msgDiv = document.createElement('div');
        msgDiv.className = `chat-message ${type}-message`;
        if (type === 'system') {
            msgDiv.innerHTML = content;
        } else {
            const markdownDiv = document.createElement('div');
            markdownDiv.className = 'markdown-content';
            markdownDiv.innerHTML = this.parseMarkdown(content);
            msgDiv.appendChild(markdownDiv);
        }
        this.messagesContainer.appendChild(msgDiv);
        if (type === 'user') {
            const loader = document.createElement('div');
            loader.className = 'loading-indicator';
            const genType = this.codeGeneratorType.includes('PLAYWRIGHT') ? 'Playwright' : 'Selenium';
            loader.innerHTML = `
              <div class="loading-spinner"></div>
              <span class="loading-text">Generating ${genType} Code</span>
            `;
            this.messagesContainer.appendChild(loader);
            setTimeout(() => loader.classList.add('active'), 0);
        }
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
        const msgCount = this.messagesContainer.querySelectorAll('.chat-message').length;
        if (msgCount > 1 && this.resetButton) {
            this.resetButton.classList.add('visible');
        }
    }

    addMessageWithMetadata(content, type, metadata) {
        if (type !== 'assistant') {
            this.addMessage(content, type);
            return;
        }
        const container = document.createElement('div');
        container.className = 'assistant-message';
        const mdDiv = document.createElement('div');
        mdDiv.className = 'markdown-content';
        mdDiv.innerHTML = this.parseMarkdown(content);
        container.appendChild(mdDiv);
        const metaContainer = document.createElement('div');
        metaContainer.className = 'message-metadata collapsed';
        const actions = document.createElement('div');
        actions.className = 'message-actions';
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'metadata-toggle';
        const copyBtn = document.createElement('button');
        copyBtn.className = 'metadata-toggle';
        copyBtn.innerHTML = `<i class="fas fa-copy"></i> Copy`;
        copyBtn.onclick = () => {
            const codeBlocks = mdDiv.querySelectorAll('pre code');
            if (codeBlocks.length === 0) {
                copyBtn.innerHTML = `<i class="fas fa-times"></i> No content found`;
                setTimeout(() => { copyBtn.innerHTML = `<i class="fas fa-copy"></i> Copy`; }, 2000);
                return;
            }
            let combinedCode = Array.from(codeBlocks).map(block => block.textContent.trim()).join('\n\n');
            combinedCode = combinedCode.replace(/^```[\w-]*\n/, '').replace(/\n```$/, '');
            navigator.clipboard.writeText(combinedCode)
                .then(() => {
                    copyBtn.innerHTML = `<i class="fas fa-check"></i> Copied!`;
                    setTimeout(() => { copyBtn.innerHTML = `<i class="fas fa-copy"></i> Copy code`; }, 2000);
                })
                .catch(err => {
                    console.error('Copy failed:', err);
                    copyBtn.innerHTML = `<i class="fas fa-times"></i> Failed to copy`;
                    setTimeout(() => { copyBtn.innerHTML = `<i class="fas fa-copy"></i> Copy code`; }, 2000);
                });
        };
        actions.appendChild(toggleBtn);
        actions.appendChild(copyBtn);
        metaContainer.appendChild(actions);
        const details = document.createElement('div');
        details.className = 'metadata-content';
        details.innerHTML = `
          <div class="metadata-row"><span>Input Tokens:</span><span>${metadata.inputTokens}</span></div>
          <div class="metadata-row"><span>Output Tokens:</span><span>${metadata.outputTokens}</span></div>
        `;
        metaContainer.appendChild(details);
        container.appendChild(metaContainer);
        this.messagesContainer.appendChild(container);
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
        if (this.resetButton) {
            this.resetButton.classList.add('visible');
        }
    }
    
    updateInspectorButtonState() {
        if (this.isInspecting) {
            this.inspectorButton.classList.add('active');
            this.inspectorButton.innerHTML = `
                <i class="fas fa-mouse-pointer"></i>
                <span>Stop</span>
            `;
        } else {
            this.inspectorButton.classList.remove('active');
            if (!this.selectedDomContent) {
                this.inspectorButton.classList.remove('has-content');
            }
            this.inspectorButton.innerHTML = `
                <i class="fas fa-mouse-pointer"></i>
                <span>Inspect</span>
            `;
        }
    }

    getPromptKeys(language, engine) {
        const checkboxes = Array.from(document.querySelectorAll('input[name="javaGenerationMode"]:checked'));
        const promptKeys = [];
        const lang = language?.toLowerCase() || '';
        const eng = engine?.toLowerCase() || '';

         // Extract selected generation modes
        const isFeatureChecked = checkboxes.some(box => box.value === 'FEATURE');
        const isPageChecked = checkboxes.some(box => box.value === 'PAGE');
        const isDataChecked = checkboxes.some(box => box.value === 'TESTDATA');

        // Validate that at least one option is selected
        if (!isFeatureChecked && !isPageChecked && !isDataChecked) {
            console.warn('No generation mode selected. Defaulting to Page Object generation.');
            // Default fallback to page object generation
            if (this.isJavaSelenium(lang, eng)) {
                promptKeys.push('SELENIUM_JAVA_PAGE_ONLY');
            } else if (this.isPlaywrightTypescript(lang, eng)) {
                promptKeys.push('Playwright_TypeScript_PAGE_ONLY');
            } else {
                this.addUnsupportedLanguageMessage(lang, eng);
            }
            return promptKeys;
        }

        // Generate appropriate prompt keys based on selections and language/engine combination
        if (isFeatureChecked && isPageChecked) {
            // Both feature and page selected - generate combined output
            if (this.isJavaSelenium(lang, eng)) {
                promptKeys.push('CUCUMBER_WITH_SELENIUM_JAVA_STEPS');
            } else {
                // For non-Java/Selenium combinations, produce a feature file (Cucumber) but warn about limited support
                promptKeys.push('CUCUMBER_ONLY');
                this.addUnsupportedLanguageMessage(lang, eng);
            }
        } else if (isFeatureChecked) {
            // Feature file only
            promptKeys.push('CUCUMBER_ONLY');
        } else if (isPageChecked) {
            // Page object only
            if (this.isJavaSelenium(lang, eng)) {
                promptKeys.push('SELENIUM_JAVA_PAGE_ONLY');
            } else if (this.isPlaywrightTypescript(lang, eng)) {
                promptKeys.push('Playwright_TypeScript_PAGE_ONLY');
            }  else {
                this.addUnsupportedLanguageMessage(lang, eng);
            }
        }else if (isDataChecked) {
            // Feature file only
            promptKeys.push('GENERATE_TEST_DATA_STEPS');
        }
        else if (isDataChecked && isPageChecked) {
            // All three selected - generate combined output
            if (this.isJavaSelenium(lang, eng)) {
                promptKeys.push('SELENIUM_JAVA_PAGE_ONLY');
            } 
            if (this.isTypescriptPlaywright(lang, eng)) {
                promptKeys.push('Playwright_TypeScript_PAGE_ONLY');
            }
            promptKeys.push('GENERATE_TEST_DATA_STEPS');
            // else {
            //     // For non-Java/Selenium combinations, produce a feature file (Cucumber) but warn about limited support
            //     promptKeys.push('GENERATE_TEST_DATA_STEPS');
            //     this.addUnsupportedLanguageMessage(lang, eng);
            // }
            
        }   

        return promptKeys;
    }

    /**
     * Helper method to check if the combination is Java + Selenium
     */
    isJavaSelenium(language, engine) {
        return language === 'java' && engine === 'selenium';
    }

    isCSharpSelenium(language, engine) {
        return language === 'csharp' && engine === 'selenium';
    }

    isPythonSelenium(language, engine) {
        return language === 'python' && engine === 'selenium';
    }

    isTypescriptPlaywright(language, engine) {
        return language === 'typescript' && engine === 'playwright';
    }

    // typescript/selenium not supported by the selenium webdriver



    /**
     * Helper method to show unsupported language/engine combination message
     */
    addUnsupportedLanguageMessage(language, engine) {
        const message = `⚠️ ${language}/${engine} combination is not yet supported. Only Java/Selenium is currently available.`;
        this.addMessage(message, 'system');
    }

    async initializeCodeGeneratorType() {
        const { codeGeneratorType } = await chrome.storage.sync.get(['codeGeneratorType']);
        if (codeGeneratorType) {
            this.codeGeneratorType = codeGeneratorType;
            const codeGenDrop = document.getElementById('codeGeneratorType');
            if (codeGenDrop) codeGenDrop.value = this.codeGeneratorType;
        }
    }

    async initializeTokenThreshold() {
        const { tokenWarningThreshold } = await chrome.storage.sync.get(['tokenWarningThreshold']);
        if (tokenWarningThreshold) {
            this.tokenWarningThreshold = tokenWarningThreshold;
        }
        const threshInput = document.getElementById('tokenThreshold');
        if (threshInput) {
            threshInput.value = this.tokenWarningThreshold;
            threshInput.addEventListener('change', async (e) => {
                const val = parseInt(e.target.value,10);
                if (val >= 100) {
                    this.tokenWarningThreshold = val;
                    await chrome.storage.sync.set({ tokenWarningThreshold: val });
                } else {
                    e.target.value = this.tokenWarningThreshold;
                }
            });
        }
    }







    async resetChat() {
        try {
            this.messagesContainer.innerHTML = `
                <div class="loading-container">
                    <div class="loading-spinner"></div>
                </div>
            `;
            this.selectedDomContent = null;
            this.isInspecting       = false;
            this.markdownReady      = false;
            this.inspectorButton.classList.remove('has-content','active');
            this.inspectorButton.innerHTML = `
                <i class="fas fa-mouse-pointer"></i>
                <span>Inspect</span>
            `;
            this.inputField.value = '';
            this.sendButton.disabled = false;
            this.sendButton.textContent = 'Generate';
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab && !tab.url.startsWith('chrome://')) {
                try {
                    await chrome.tabs.sendMessage(tab.id, { type: 'CLEANUP' });
                } catch (err) {
                    console.log('Cleanup error:', err);
                }
                try {
                    await chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        files: ['src/content/content.js']
                    });
                } catch (err) {
                    if (!err.message.includes('already been injected')) {
                        console.error('Re-inject error:', err);
                    }
                }
            }
            if (this.resetButton) {
                this.resetButton.classList.remove('visible');
            }
            if (this.runTestButton) {
                this.runTestButton.style.display = 'none';
            }
            this.addMessage(INITIAL_SYSTEM_MESSAGE, 'system');
        } catch (err) {
            console.error('Error resetting chat:', err);
            this.addMessage('Error resetting chat. Please close and reopen.', 'system');
        }
    }

    // ==============
    // Run Test (Electron)
    // ==============
    async runCucumberTest() {
        if (!this.generatedCode) {
            this.addMessage('❌ No test code generated yet. Please use Generate button first.', 'system');
            return;
        }

        try {
            console.log('[RUN TEST] Starting test execution...');
            this.addMessage('🚀 Executing generated test...', 'system');
            this.runTestButton.disabled = true;
            this.runTestButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Running...';

            // Call test execution API
            const result = await window.electronAPI.testExecution.execute(
                this.generatedCode,
                this.languageBindingSelect.value.toUpperCase(),
                { timeout: 60000 }
            );

            console.log('[RUN TEST] Execution result:', result);

            if (result.success) {
                this.addMessage(`✅ Test execution successful!\n\n\`\`\`\n${result.result.output || 'Test passed'}\n\`\`\``, 'assistant');
                
                // Generate report
                const reportData = {
                    success: true,
                    passed: 1,
                    failed: 0,
                    duration: result.result.duration || 0,
                    language: this.languageBindingSelect.value,
                    output: result.result.output
                };

                const report = await window.electronAPI.reporting.generate(reportData, 'html');
                console.log('[RUN TEST] Report generated');
                
                this.addMessage('📊 Test Report Generated', 'system');
            } else {
                this.addMessage(`❌ Test execution failed:\n\n\`\`\`\n${result.result.output || result.error}\n\`\`\``, 'assistant');
            }
        } catch (error) {
            console.error('[RUN TEST] Error:', error);
            this.addMessage(`❌ Test execution error: ${error.message}`, 'system');
        } finally {
            this.runTestButton.disabled = false;
            this.runTestButton.innerHTML = '<i class="fas fa-play"></i> Run Test';
        }
    }

    // ==============
    // Push & Run (CI/CD)
    // ==============
    async pushToGitHubAndRun() {
        try {
            console.log('[PUSH] Starting push & run...');
            this.addMessage('📤 Pushing to CI/CD...', 'system');
            this.pushAndRunButton.disabled = true;
            this.pushAndRunButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Pushing...';

            // Detect CI/CD environment
            const env = await window.electronAPI.cicd.detectEnvironment();
            console.log('[PUSH] Environment:', env);

            if (!env.environment.ci) {
                this.addMessage('ℹ️ Not running in CI/CD environment. Generate CI/CD config instead.', 'system');
                
                // Generate a CI/CD config
                const config = await window.electronAPI.cicd.generateConfig(
                    'GITHUB_ACTIONS',
                    'SELENIUM',
                    this.languageBindingSelect.value.toUpperCase()
                );
                
                this.addMessage(`✅ GitHub Actions workflow generated:\n\n\`\`\`yaml\n${config.config.substring(0, 500)}...\n\`\`\`\n\nCopy this to .github/workflows/test.yml`, 'assistant');
            } else {
                this.addMessage(`✅ Detected CI/CD: ${env.environment.platform}\nBuild: ${env.environment.buildNumber}\nBranch: ${env.environment.branch}`, 'system');
            }
        } catch (error) {
            console.error('[PUSH] Error:', error);
            this.addMessage(`❌ Push & Run error: ${error.message}`, 'system');
        } finally {
            this.pushAndRunButton.disabled = false;
            this.pushAndRunButton.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> Push & Run';
        }
    }
}


// Export for module use
export { ChatUI };

// Initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.chatUI = new ChatUI();
    });
} else {
    window.chatUI = new ChatUI();
}
