const { ipcMain, dialog, Notification, BrowserWindow } = require('electron');
const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');
const StorageService = require('./services/storage-service');
const FileService = require('./services/file-service');
const SQLiteStorageService = require('./services/sqlite-storage-service');
const EncryptionService = require('./services/encryption-service');
const StorageMigrationService = require('./services/storage-migration-service');
const DOMCaptureService = require('./services/dom-capture-service');
const TestGeneratorService = require('./services/test-generator-service');

const storageService = new StorageService();
const fileService = new FileService();
const encryptionService = new EncryptionService();
const sqliteStorageService = new SQLiteStorageService(encryptionService);
const migrationService = new StorageMigrationService(storageService, sqliteStorageService);
const domCaptureService = new DOMCaptureService();
const testGeneratorService = new TestGeneratorService();

let mainWindow;
let useSQL = true; // Use SQLite for Phase 2

/**
 * Initialize all IPC handlers
 * @param {BrowserWindow} window - The main application window
 */
function initializeIPCHandlers(window) {
    mainWindow = window;

    // ==================
    // Storage Handlers
    // ==================
    ipcMain.handle('storage:get', async (event, key) => {
        try {
            console.log(`[STORAGE:GET] Retrieving key: ${key}`);
            const value = useSQL 
                ? sqliteStorageService.get(key) 
                : await storageService.get(key);
            console.log(`[STORAGE:GET] ✅ Retrieved value for ${key}:`, value);
            return value;
        } catch (error) {
            console.error(`[STORAGE:GET] ❌ Error getting key "${key}":`, error.message);
            return null;
        }
    });

    ipcMain.handle('storage:set', async (event, key, value) => {
        try {
            console.log(`[STORAGE:SET] Saving key: ${key}, value:`, value);
            if (useSQL) {
                sqliteStorageService.set(key, value);
                console.log(`[STORAGE:SET] ✅ SQLite save successful for key: ${key}`);
            } else {
                await storageService.set(key, value);
                console.log(`[STORAGE:SET] ✅ JSON save successful for key: ${key}`);
            }
            // Notify renderer of storage change
            mainWindow.webContents.send('storage:changed', { key, value });
            return true;
        } catch (error) {
            console.error(`[STORAGE:SET] ❌ Error saving key "${key}":`, error.message);
            console.error(error.stack);
            return false;
        }
    });

    ipcMain.handle('storage:getAll', async (event) => {
        try {
            const allData = useSQL 
                ? sqliteStorageService.getAll() 
                : await storageService.getAll();
            return allData;
        } catch (error) {
            console.error('Storage getAll error:', error);
            return {};
        }
    });

    ipcMain.handle('storage:clear', async (event, key) => {
        try {
            if (useSQL) {
                if (key) {
                    sqliteStorageService.clear(key);
                } else {
                    sqliteStorageService.clearAll();
                }
            } else {
                if (key) {
                    await storageService.clear(key);
                } else {
                    await storageService.clearAll();
                }
            }
            return true;
        } catch (error) {
            console.error('Storage clear error:', error);
            return false;
        }
    });

    // ==================
    // File Handlers
    // ==================
    ipcMain.handle('file:save', async (event, content, fileType, filename) => {
        try {
            const savedPath = await fileService.saveGeneratedCode(
                mainWindow,
                content,
                fileType,
                filename
            );
            return { success: true, path: savedPath };
        } catch (error) {
            console.error('File save error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('file:open', async (event) => {
        try {
            const result = await dialog.showOpenDialog(mainWindow, {
                properties: ['openFile'],
                filters: [
                    { name: 'All Files', extensions: ['*'] },
                    { name: 'HTML Files', extensions: ['html', 'htm'] },
                    { name: 'Text Files', extensions: ['txt'] }
                ]
            });

            if (!result.canceled && result.filePaths.length > 0) {
                const content = await fs.readFile(result.filePaths[0], 'utf-8');
                return { success: true, content, path: result.filePaths[0] };
            }
            return { success: false, canceled: true };
        } catch (error) {
            console.error('File open error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('file:openDirectory', async (event) => {
        try {
            const result = await dialog.showOpenDialog(mainWindow, {
                properties: ['openDirectory']
            });

            if (!result.canceled && result.filePaths.length > 0) {
                return { success: true, path: result.filePaths[0] };
            }
            return { success: false, canceled: true };
        } catch (error) {
            console.error('Directory open error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // DOM Capture Handlers
    // ==================
    ipcMain.handle('dom:capture', async (event, url) => {
        try {
            // Placeholder for DOM capture logic
            // Will be implemented in Phase 3
            return {
                success: true,
                message: 'DOM capture feature coming in Phase 3'
            };
        } catch (error) {
            console.error('DOM capture error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Window Control Handlers
    // ==================
    ipcMain.on('window:minimize', () => {
        if (mainWindow) mainWindow.minimize();
    });

    ipcMain.on('window:maximize', () => {
        if (mainWindow) {
            if (mainWindow.isMaximized()) {
                mainWindow.unmaximize();
            } else {
                mainWindow.maximize();
            }
        }
    });

    ipcMain.on('window:close', () => {
        if (mainWindow) mainWindow.close();
    });

    // ==================
    // Notification Handlers
    // ==================
    ipcMain.handle('notification:show', async (event, title, options = {}) => {
        return new Promise((resolve) => {
            if (process.platform === 'win32') {
                // Windows native notification
                const notification = new Notification({
                    title: title,
                    body: options.body || '',
                    icon: options.icon || undefined
                });

                notification.show();
                notification.on('click', () => {
                    resolve(1);
                });

                setTimeout(() => resolve(0), 5000);
            } else {
                // Fallback to dialog
                dialog.showMessageBox(mainWindow, {
                    type: options.type || 'info',
                    title: title,
                    message: options.body || '',
                    buttons: options.buttons || ['OK']
                }).then(result => {
                    resolve(result.response);
                });
            }
        });
    });

    // ==================
    // Settings Window Handler
    // ==================
    ipcMain.handle('window:settings', async (event) => {
        try {
            const settingsWindow = new BrowserWindow({
                width: 600,
                height: 500,
                parent: mainWindow,
                modal: true,
                resizable: false,
                webPreferences: {
                    preload: path.join(__dirname, 'preload.js'),
                    nodeIntegration: false,
                    contextIsolation: true
                }
            });

            // Load settings page
            settingsWindow.loadFile(path.join(__dirname, '../../public/settings.html'));

            return { success: true };
        } catch (error) {
            console.error('Settings window error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // API Key Handlers (SQLite-specific)
    // ==================
    ipcMain.handle('api:setKey', async (event, provider, apiKey) => {
        try {
            sqliteStorageService.setAPIKey(provider, apiKey);
            return { success: true };
        } catch (error) {
            console.error('Error setting API key:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('api:getKey', async (event, provider) => {
        try {
            const apiKey = sqliteStorageService.getAPIKey(provider);
            return { success: true, apiKey };
        } catch (error) {
            console.error('Error getting API key:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('api:getAllKeys', async (event) => {
        try {
            const apiKeys = sqliteStorageService.getAllAPIKeys();
            return { success: true, apiKeys };
        } catch (error) {
            console.error('Error getting API keys:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Migration Handlers
    // ==================
    ipcMain.handle('migration:check', async (event) => {
        try {
            const needed = await migrationService.isMigrationNeeded();
            return { success: true, needed };
        } catch (error) {
            console.error('Migration check error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('migration:execute', async (event) => {
        try {
            const result = await migrationService.migrate();
            useSQL = true; // Switch to SQLite after migration
            return { success: result.success, ...result };
        } catch (error) {
            console.error('Migration error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('migration:status', async (event) => {
        try {
            const status = await migrationService.getStatus();
            return { success: true, status };
        } catch (error) {
            console.error('Status check error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('migration:backup', async (event, type = 'sqlite') => {
        try {
            const backupPath = type === 'json'
                ? await migrationService.backupJSON()
                : await migrationService.backupSQLite();
            return { success: true, backupPath };
        } catch (error) {
            console.error('Backup error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('migration:restore', async (event, backupPath) => {
        try {
            const result = await migrationService.restore(backupPath);
            return result;
        } catch (error) {
            console.error('Restore error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('migration:getBackups', async (event) => {
        try {
            const backups = await migrationService.getBackupList();
            return { success: true, backups };
        } catch (error) {
            console.error('Get backups error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Storage Stats Handler
    // ==================
    ipcMain.handle('storage:getStats', async (event) => {
        try {
            if (useSQL) {
                const stats = sqliteStorageService.getStats();
                return { success: true, stats };
            } else {
                const data = await storageService.getAll();
                return { success: true, stats: { records: Object.keys(data).length } };
            }
        } catch (error) {
            console.error('Stats error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // DOM Capture Handlers
    // ==================
    ipcMain.handle('dom:startCapture', async (event) => {
        try {
            const result = await domCaptureService.startCaptureSession(mainWindow);
            return result;
        } catch (error) {
            console.error('DOM capture start error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('dom:getCaptured', async (event) => {
        try {
            const result = await domCaptureService.getCapturedElements(mainWindow);
            return result;
        } catch (error) {
            console.error('DOM capture get error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('dom:getPageStructure', async (event) => {
        try {
            const result = await domCaptureService.getPageStructure(mainWindow);
            return result;
        } catch (error) {
            console.error('DOM structure error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('dom:clearCapture', async (event) => {
        try {
            const result = await domCaptureService.clearCapture(mainWindow);
            return result;
        } catch (error) {
            console.error('DOM capture clear error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('dom:analyzeElements', async (event, elements) => {
        try {
            const scenarios = domCaptureService.analyzeElements(elements);
            return { success: true, scenarios };
        } catch (error) {
            console.error('DOM analysis error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Test Generation Handlers
    // ==================
    ipcMain.handle('test:generate', async (event, scenarios, options) => {
        try {
            console.log('[IPC] Generating test code...');
            const code = testGeneratorService.generateTestCode(scenarios, options);
            return { success: true, code };
        } catch (error) {
            console.error('Test generation error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('test:export', async (event, code, format) => {
        try {
            console.log(`[IPC] Exporting test as ${format}...`);
            const fileInfo = testGeneratorService.exportAsFile(code, format);
            
            // Save file using FileService
            const savedPath = await fileService.saveGeneratedCode(
                mainWindow,
                code,
                format,
                fileInfo.filename
            );
            
            return { 
                success: true, 
                path: savedPath,
                filename: fileInfo.filename 
            };
        } catch (error) {
            console.error('Test export error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('test:getLanguages', async (event) => {
        try {
            const languages = testGeneratorService.getAvailableLanguages();
            return { success: true, languages };
        } catch (error) {
            console.error('Get languages error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('test:getFrameworks', async (event) => {
        try {
            const frameworks = testGeneratorService.getAvailableFrameworks();
            return { success: true, frameworks };
        } catch (error) {
            console.error('Get frameworks error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Phase 4: Test Execution Handlers
    // ==================
    const TestExecutionService = require('./services/test-execution-service');
    const testExecutionService = new TestExecutionService();

    ipcMain.handle('test:execute', async (event, testCode, language, options = {}) => {
        try {
            console.log(`[EXECUTION] Running test with ${language}...`);
            const result = await testExecutionService.executeTest(testCode, language, options);
            return { success: true, result };
        } catch (error) {
            console.error('Test execution error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('test:abort', async (event, executionId) => {
        try {
            console.log(`[EXECUTION] Aborting execution: ${executionId}`);
            const result = testExecutionService.abortExecution(executionId);
            return { success: true, result };
        } catch (error) {
            console.error('Test abort error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('test:getHistory', async (event) => {
        try {
            const history = testExecutionService.getExecutionHistory();
            return { success: true, history };
        } catch (error) {
            console.error('Get execution history error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('test:getStatus', async (event, executionId) => {
        try {
            const status = testExecutionService.getExecutionStatus(executionId);
            return { success: true, status };
        } catch (error) {
            console.error('Get execution status error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Phase 4: Result Reporting Handlers
    // ==================
    const ResultReporterService = require('./services/result-reporter-service');
    const resultReporterService = new ResultReporterService();

    ipcMain.handle('report:generate', async (event, executionResult, format = 'html') => {
        try {
            console.log(`[REPORT] Generating ${format} report...`);
            const report = resultReporterService.generateReport(executionResult, format);
            return { success: true, report };
        } catch (error) {
            console.error('Report generation error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('report:export', async (event, report, exportPath) => {
        try {
            console.log(`[REPORT] Exporting report to ${exportPath}...`);
            const result = await resultReporterService.exportReport(report, exportPath);
            return { success: true, result };
        } catch (error) {
            console.error('Report export error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('report:getStatistics', async (event, executionResults) => {
        try {
            const stats = resultReporterService.getStatistics(executionResults);
            return { success: true, stats };
        } catch (error) {
            console.error('Get statistics error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Phase 4: Debug Handlers
    // ==================
    const DebugService = require('./services/debug-service');
    const debugService = new DebugService();

    ipcMain.handle('debug:startSession', async (event, executionId) => {
        try {
            console.log(`[DEBUG] Starting debug session for ${executionId}...`);
            const session = debugService.createDebugSession(executionId);
            return { success: true, session };
        } catch (error) {
            console.error('Debug session start error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:setBreakpoint', async (event, sessionId, file, line, condition = null) => {
        try {
            console.log(`[DEBUG] Setting breakpoint at ${file}:${line}`);
            const breakpoint = debugService.setBreakpoint(sessionId, file, line, condition);
            return { success: true, breakpoint };
        } catch (error) {
            console.error('Set breakpoint error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:removeBreakpoint', async (event, sessionId, breakpointId) => {
        try {
            console.log(`[DEBUG] Removing breakpoint ${breakpointId}`);
            const result = debugService.removeBreakpoint(sessionId, breakpointId);
            return { success: true, result };
        } catch (error) {
            console.error('Remove breakpoint error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:log', async (event, sessionId, message, level = 'info') => {
        try {
            debugService.logDebug(sessionId, message, level);
            return { success: true };
        } catch (error) {
            console.error('Debug log error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:getLogs', async (event, sessionId) => {
        try {
            const logs = debugService.getSessionLogs(sessionId);
            return { success: true, logs };
        } catch (error) {
            console.error('Get logs error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:screenshot', async (event, sessionId, reason = 'debug') => {
        try {
            console.log(`[DEBUG] Capturing screenshot: ${reason}`);
            const screenshot = await debugService.captureScreenshot(mainWindow, sessionId, reason);
            return { success: true, screenshot };
        } catch (error) {
            console.error('Screenshot error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:analyzeError', async (event, error, sessionId = null) => {
        try {
            console.log(`[DEBUG] Analyzing error...`);
            const analysis = debugService.analyzeError(error, sessionId);
            return { success: true, analysis };
        } catch (error) {
            console.error('Analyze error error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('debug:endSession', async (event, sessionId) => {
        try {
            console.log(`[DEBUG] Ending debug session ${sessionId}`);
            const result = debugService.closeSession(sessionId);
            return { success: true, result };
        } catch (error) {
            console.error('End session error:', error);
            return { success: false, error: error.message };
        }
    });

    // ==================
    // Phase 4: CI/CD Integration Handlers
    // ==================
    const CICDIntegrationService = require('./services/cicd-integration-service');
    const cicdService = new CICDIntegrationService();

    ipcMain.handle('cicd:detectEnvironment', async (event) => {
        try {
            console.log('[CICD] Detecting environment...');
            const environment = cicdService.detectEnvironment();
            return { success: true, environment };
        } catch (error) {
            console.error('Detect environment error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('cicd:generateConfig', async (event, platform, testFramework = 'SELENIUM', language = 'JAVA') => {
        try {
            console.log(`[CICD] Generating config for ${platform}...`);
            const config = cicdService.generateConfig(platform, testFramework, language);
            return { success: true, config };
        } catch (error) {
            console.error('Generate config error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('cicd:savePipeline', async (event, platform, config, filepath) => {
        try {
            console.log(`[CICD] Saving pipeline to ${filepath}...`);
            const result = await cicdService.savePipeline(platform, config, filepath);
            return { success: true, result };
        } catch (error) {
            console.error('Save pipeline error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('cicd:parseLog', async (event, log, platform) => {
        try {
            console.log('[CICD] Parsing CI/CD log...');
            const parsed = cicdService.parseLog(log, platform);
            return { success: true, parsed };
        } catch (error) {
            console.error('Parse log error:', error);
            return { success: false, error: error.message };
        }
    });

    console.log('IPC Handlers initialized successfully');
}

module.exports = { initializeIPCHandlers };
