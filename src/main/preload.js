const { contextBridge, ipcRenderer } = require('electron');

// Expose IPC methods to renderer process with organized namespace
contextBridge.exposeInMainWorld('electronAPI', {
    // ==================
    // Storage Operations
    // ==================
    storage: {
        set: (key, value) => ipcRenderer.invoke('storage:set', key, value),
        get: (key) => ipcRenderer.invoke('storage:get', key),
        getAll: () => ipcRenderer.invoke('storage:getAll'),
        clear: (key) => ipcRenderer.invoke('storage:clear', key),
        setAPIKey: (service, key) => ipcRenderer.invoke('storage:setAPIKey', service, key),
        getAPIKey: (service) => ipcRenderer.invoke('storage:getAPIKey', service),
        getStats: () => ipcRenderer.invoke('storage:getStats'),
        getStat: (statName) => ipcRenderer.invoke('storage:getStat', statName),
        onStorageChange: (callback) => 
            ipcRenderer.on('storage:changed', (event, data) => callback(data))
    },
    
    // ==================
    // File Operations
    // ==================
    files: {
        save: (content, fileType, filename) => 
            ipcRenderer.invoke('file:save', content, fileType, filename),
        open: () => ipcRenderer.invoke('file:open'),
        openDirectory: () => ipcRenderer.invoke('file:openDirectory'),
        readFile: (filePath) => ipcRenderer.invoke('file:read', filePath),
        writeFile: (filePath, content) => ipcRenderer.invoke('file:write', filePath, content),
        listDirectory: (dirPath) => ipcRenderer.invoke('file:list', dirPath)
    },
    
    // ==================
    // DOM Operations
    // ==================
    dom: {
        capture: (url) => ipcRenderer.invoke('dom:capture', url),
        startCapture: () => ipcRenderer.invoke('dom:startCapture'),
        getCaptured: () => ipcRenderer.invoke('dom:getCaptured'),
        getPageStructure: () => ipcRenderer.invoke('dom:getPageStructure'),
        clearCapture: () => ipcRenderer.invoke('dom:clearCapture'),
        analyzeElements: (elements) => ipcRenderer.invoke('dom:analyzeElements', elements),
        onCaptured: (callback) => 
            ipcRenderer.on('dom:captured', (event, data) => callback(data))
    },
    
    // ==================
    // Window Operations
    // ==================
    window: {
        openSettings: () => ipcRenderer.invoke('window:settings'),
        minimize: () => ipcRenderer.send('window:minimize'),
        maximize: () => ipcRenderer.send('window:maximize'),
        close: () => ipcRenderer.send('window:close')
    },
    
    // ==================
    // Notifications
    // ==================
    notification: {
        show: (title, options) => 
            ipcRenderer.invoke('notification:show', title, options)
    },

    // ==================
    // Migration & Encryption
    // ==================
    migration: {
        check: () => ipcRenderer.invoke('migration:check'),
        migrate: () => ipcRenderer.invoke('migration:migrate'),
        backup: () => ipcRenderer.invoke('migration:backup'),
        restore: (filePath) => ipcRenderer.invoke('migration:restore', filePath)
    },
    
    encryption: {
        encrypt: (plaintext) => ipcRenderer.invoke('encryption:encrypt', plaintext),
        decrypt: (ciphertext) => ipcRenderer.invoke('encryption:decrypt', ciphertext),
        hash: (data) => ipcRenderer.invoke('encryption:hash', data)
    },

    // ==================
    // Test Generation
    // ==================
    testGeneration: {
        generate: (scenarios, options) => ipcRenderer.invoke('test:generate', scenarios, options),
        export: (code, format) => ipcRenderer.invoke('test:export', code, format),
        getLanguages: () => ipcRenderer.invoke('test:getLanguages'),
        getFrameworks: () => ipcRenderer.invoke('test:getFrameworks')
    },

    // ==================
    // Phase 4: Test Execution
    // ==================
    testExecution: {
        execute: (testCode, language, options) => 
            ipcRenderer.invoke('test:execute', testCode, language, options),
        abort: (executionId) => 
            ipcRenderer.invoke('test:abort', executionId),
        getHistory: () => 
            ipcRenderer.invoke('test:getHistory'),
        getStatus: (executionId) => 
            ipcRenderer.invoke('test:getStatus', executionId),
        onProgress: (callback) => 
            ipcRenderer.on('execution:progress', (event, data) => callback(data)),
        onComplete: (callback) => 
            ipcRenderer.on('execution:complete', (event, data) => callback(data))
    },

    // ==================
    // Phase 4: Result Reporting
    // ==================
    reporting: {
        generate: (executionResult, format) => 
            ipcRenderer.invoke('report:generate', executionResult, format),
        export: (report, exportPath) => 
            ipcRenderer.invoke('report:export', report, exportPath),
        getStatistics: (executionResults) => 
            ipcRenderer.invoke('report:getStatistics', executionResults)
    },

    // ==================
    // Phase 4: Debugging
    // ==================
    debug: {
        startSession: (executionId) => 
            ipcRenderer.invoke('debug:startSession', executionId),
        setBreakpoint: (sessionId, file, line, condition) => 
            ipcRenderer.invoke('debug:setBreakpoint', sessionId, file, line, condition),
        removeBreakpoint: (sessionId, breakpointId) => 
            ipcRenderer.invoke('debug:removeBreakpoint', sessionId, breakpointId),
        log: (sessionId, message, level) => 
            ipcRenderer.invoke('debug:log', sessionId, message, level),
        getLogs: (sessionId) => 
            ipcRenderer.invoke('debug:getLogs', sessionId),
        screenshot: (sessionId, reason) => 
            ipcRenderer.invoke('debug:screenshot', sessionId, reason),
        analyzeError: (error, sessionId) => 
            ipcRenderer.invoke('debug:analyzeError', error, sessionId),
        endSession: (sessionId) => 
            ipcRenderer.invoke('debug:endSession', sessionId),
        onBreakpoint: (callback) => 
            ipcRenderer.on('debug:breakpoint', (event, data) => callback(data)),
        onError: (callback) => 
            ipcRenderer.on('debug:error', (event, data) => callback(data))
    },

    // ==================
    // Phase 4: CI/CD Integration
    // ==================
    cicd: {
        detectEnvironment: () => 
            ipcRenderer.invoke('cicd:detectEnvironment'),
        generateConfig: (platform, testFramework, language) => 
            ipcRenderer.invoke('cicd:generateConfig', platform, testFramework, language),
        savePipeline: (platform, config, filepath) => 
            ipcRenderer.invoke('cicd:savePipeline', platform, config, filepath),
        parseLog: (log, platform) => 
            ipcRenderer.invoke('cicd:parseLog', log, platform)
    }
});
