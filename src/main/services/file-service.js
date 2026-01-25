const fs = require('fs').promises;
const path = require('path');
const { dialog } = require('electron');

/**
 * FileService - Manages file operations
 * Handles saving generated code, feature files, and test data
 */
class FileService {
    /**
     * Save generated code to a file
     * @param {BrowserWindow} mainWindow - The main window
     * @param {string} content - The content to save
     * @param {string} fileType - Type of file (java, js, feature, csv, json)
     * @param {string} filename - Optional filename without extension
     * @returns {Promise<string>} Path to the saved file
     */
    async saveGeneratedCode(mainWindow, content, fileType = 'java', filename = 'generated') {
        const extensionMap = {
            'java': 'java',
            'typescript': 'ts',
            'typescript-js': 'js',
            'python': 'py',
            'csharp': 'cs',
            'feature': 'feature',
            'json': 'json',
            'csv': 'csv',
            'xml': 'xml',
            'config': 'json'
        };

        const extension = extensionMap[fileType] || 'txt';
        const defaultFilename = `${filename || 'test_script'}.${extension}`;

        try {
            const result = await dialog.showSaveDialog(mainWindow, {
                title: `Save ${fileType} File`,
                defaultPath: defaultFilename,
                filters: [
                    {
                        name: this.getFilterName(fileType),
                        extensions: [extension]
                    },
                    { name: 'All Files', extensions: ['*'] }
                ]
            });

            if (result.canceled) {
                return null;
            }

            const filePath = result.filePath;
            await fs.writeFile(filePath, content, 'utf-8');
            
            console.log(`File saved successfully: ${filePath}`);
            return filePath;
        } catch (error) {
            console.error('Error saving file:', error);
            throw error;
        }
    }

    /**
     * Save multiple files (batch export)
     * @param {BrowserWindow} mainWindow - The main window
     * @param {Array} files - Array of {content, fileType, filename}
     * @returns {Promise<Array>} Array of saved file paths
     */
    async saveMultipleFiles(mainWindow, files) {
        const directoryResult = await dialog.showOpenDialog(mainWindow, {
            properties: ['openDirectory', 'createDirectory']
        });

        if (directoryResult.canceled) {
            return [];
        }

        const dirPath = directoryResult.filePaths[0];
        const savedPaths = [];

        for (const file of files) {
            try {
                const filePath = await this.saveGeneratedCode(
                    mainWindow,
                    file.content,
                    file.fileType,
                    file.filename
                );
                if (filePath) {
                    savedPaths.push(filePath);
                }
            } catch (error) {
                console.error(`Failed to save file ${file.filename}:`, error);
            }
        }

        return savedPaths;
    }

    /**
     * Open and read a file
     * @param {BrowserWindow} mainWindow - The main window
     * @param {string} filterType - Type of file to filter (html, text, all)
     * @returns {Promise<Object>} {content, path, filename}
     */
    async openFile(mainWindow, filterType = 'all') {
        const filters = this.getFilters(filterType);

        try {
            const result = await dialog.showOpenDialog(mainWindow, {
                properties: ['openFile'],
                filters: filters
            });

            if (result.canceled || result.filePaths.length === 0) {
                return null;
            }

            const filePath = result.filePaths[0];
            const content = await fs.readFile(filePath, 'utf-8');
            const filename = path.basename(filePath);

            return { content, path: filePath, filename };
        } catch (error) {
            console.error('Error opening file:', error);
            throw error;
        }
    }

    /**
     * Open directory
     * @param {BrowserWindow} mainWindow - The main window
     * @returns {Promise<string>} Directory path
     */
    async openDirectory(mainWindow) {
        try {
            const result = await dialog.showOpenDialog(mainWindow, {
                properties: ['openDirectory', 'createDirectory']
            });

            if (result.canceled || result.filePaths.length === 0) {
                return null;
            }

            return result.filePaths[0];
        } catch (error) {
            console.error('Error opening directory:', error);
            throw error;
        }
    }

    /**
     * Export configuration to JSON file
     * @param {BrowserWindow} mainWindow - The main window
     * @param {Object} config - Configuration object
     * @returns {Promise<string>} Path to saved config file
     */
    async exportConfig(mainWindow, config) {
        const content = JSON.stringify(config, null, 2);
        return this.saveGeneratedCode(mainWindow, content, 'json', 'config_export');
    }

    /**
     * Import configuration from JSON file
     * @param {BrowserWindow} mainWindow - The main window
     * @returns {Promise<Object>} Imported configuration
     */
    async importConfig(mainWindow) {
        try {
            const file = await this.openFile(mainWindow, 'json');
            if (!file) return null;

            const config = JSON.parse(file.content);
            return config;
        } catch (error) {
            console.error('Error importing config:', error);
            throw error;
        }
    }

    /**
     * Get file type filter name
     * @param {string} fileType - The file type
     * @returns {string} Filter name
     */
    getFilterName(fileType) {
        const names = {
            'java': 'Java Files',
            'typescript': 'TypeScript Files',
            'typescript-js': 'JavaScript Files',
            'python': 'Python Files',
            'csharp': 'C# Files',
            'feature': 'Cucumber Feature Files',
            'json': 'JSON Files',
            'csv': 'CSV Files',
            'xml': 'XML Files',
            'config': 'Configuration Files'
        };
        return names[fileType] || 'Text Files';
    }

    /**
     * Get file filters for dialog
     * @param {string} filterType - Type of filter
     * @returns {Array} Filter array
     */
    getFilters(filterType) {
        const filters = {
            'html': [
                { name: 'HTML Files', extensions: ['html', 'htm'] },
                { name: 'All Files', extensions: ['*'] }
            ],
            'text': [
                { name: 'Text Files', extensions: ['txt'] },
                { name: 'All Files', extensions: ['*'] }
            ],
            'json': [
                { name: 'JSON Files', extensions: ['json'] },
                { name: 'All Files', extensions: ['*'] }
            ],
            'code': [
                { name: 'Java Files', extensions: ['java'] },
                { name: 'TypeScript Files', extensions: ['ts'] },
                { name: 'JavaScript Files', extensions: ['js'] },
                { name: 'Python Files', extensions: ['py'] },
                { name: 'All Files', extensions: ['*'] }
            ],
            'all': [
                { name: 'All Files', extensions: ['*'] }
            ]
        };
        return filters[filterType] || filters['all'];
    }
}

module.exports = FileService;
