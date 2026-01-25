const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');

/**
 * StorageService - Manages persistent data storage
 * Uses JSON file-based storage in userData directory
 */
class StorageService {
    constructor() {
        this.dataDir = path.join(app.getPath('userData'), 'data');
        this.configFile = path.join(this.dataDir, 'config.json');
        this.ensureDirectoryExists();
    }

    /**
     * Ensure data directory exists
     */
    async ensureDirectoryExists() {
        try {
            await fs.mkdir(this.dataDir, { recursive: true });
            
            // Create empty config if doesn't exist
            try {
                await fs.access(this.configFile);
            } catch {
                await fs.writeFile(this.configFile, JSON.stringify({}, null, 2));
            }
        } catch (error) {
            console.error('Failed to create data directory:', error);
        }
    }

    /**
     * Get all stored data
     * @returns {Promise<Object>} All stored configuration
     */
    async getAll() {
        try {
            await this.ensureDirectoryExists();
            const data = await fs.readFile(this.configFile, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.error('Error reading config file:', error);
            return {};
        }
    }

    /**
     * Get a specific key value
     * @param {string} key - The key to retrieve
     * @returns {Promise<any>} The value associated with the key
     */
    async get(key) {
        try {
            const allData = await this.getAll();
            return allData[key] || null;
        } catch (error) {
            console.error(`Error getting key "${key}":`, error);
            return null;
        }
    }

    /**
     * Set a key-value pair
     * @param {string} key - The key to store
     * @param {any} value - The value to store
     * @returns {Promise<void>}
     */
    async set(key, value) {
        try {
            await this.ensureDirectoryExists();
            const allData = await this.getAll();
            allData[key] = value;
            await fs.writeFile(this.configFile, JSON.stringify(allData, null, 2));
        } catch (error) {
            console.error(`Error setting key "${key}":`, error);
            throw error;
        }
    }

    /**
     * Clear a specific key
     * @param {string} key - The key to clear
     * @returns {Promise<void>}
     */
    async clear(key) {
        try {
            await this.ensureDirectoryExists();
            const allData = await this.getAll();
            delete allData[key];
            await fs.writeFile(this.configFile, JSON.stringify(allData, null, 2));
        } catch (error) {
            console.error(`Error clearing key "${key}":`, error);
            throw error;
        }
    }

    /**
     * Clear all stored data
     * @returns {Promise<void>}
     */
    async clearAll() {
        try {
            await this.ensureDirectoryExists();
            await fs.writeFile(this.configFile, JSON.stringify({}, null, 2));
        } catch (error) {
            console.error('Error clearing all data:', error);
            throw error;
        }
    }
}

module.exports = StorageService;
