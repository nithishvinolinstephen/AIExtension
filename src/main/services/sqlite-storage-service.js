const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

/**
 * SQLiteStorageService - High-performance persistent data storage
 * Uses SQLite for better performance and scalability compared to JSON
 * Supports encryption for sensitive keys
 */
class SQLiteStorageService {
    constructor(encryptionService = null) {
        this.dataDir = path.join(app.getPath('userData'), 'data');
        this.dbPath = path.join(this.dataDir, 'config.db');
        this.encryptionService = encryptionService;
        this.db = null;
        console.log(`[SQLiteStorageService] Data directory: ${this.dataDir}`);
        console.log(`[SQLiteStorageService] Database path: ${this.dbPath}`);
        this.initializeDatabase();
    }

    /**
     * Initialize database and create tables if needed
     */
    initializeDatabase() {
        try {
            // Ensure directory exists
            const fs = require('fs');
            if (!fs.existsSync(this.dataDir)) {
                fs.mkdirSync(this.dataDir, { recursive: true });
            }

            // Open/create database
            this.db = new Database(this.dbPath);
            
            // Enable foreign keys
            this.db.pragma('foreign_keys = ON');
            
            // Create tables
            this.db.exec(`
                CREATE TABLE IF NOT EXISTS storage (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    key TEXT UNIQUE NOT NULL,
                    value TEXT NOT NULL,
                    is_encrypted INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS api_keys (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    provider TEXT UNIQUE NOT NULL,
                    api_key TEXT NOT NULL,
                    is_encrypted INTEGER DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    setting_key TEXT UNIQUE NOT NULL,
                    setting_value TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                );

                CREATE INDEX IF NOT EXISTS idx_storage_key ON storage(key);
                CREATE INDEX IF NOT EXISTS idx_api_keys_provider ON api_keys(provider);
                CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(setting_key);
            `);

            console.log('SQLite database initialized successfully');
        } catch (error) {
            console.error('Failed to initialize database:', error);
            throw error;
        }
    }

    /**
     * Get a value from storage
     * @param {string} key - The key to retrieve
     * @param {boolean} sensitive - Whether this is sensitive data requiring decryption
     * @returns {any} The stored value
     */
    get(key, sensitive = false) {
        try {
            const stmt = this.db.prepare('SELECT value, is_encrypted FROM storage WHERE key = ?');
            const row = stmt.get(key);

            if (!row) {
                return null;
            }

            let value = row.value;
            
            // Decrypt if encrypted
            if (row.is_encrypted && this.encryptionService) {
                value = this.encryptionService.decrypt(value);
            }

            // Parse JSON if it's valid JSON
            try {
                return JSON.parse(value);
            } catch {
                return value;
            }
        } catch (error) {
            console.error(`Error getting key "${key}":`, error);
            return null;
        }
    }

    /**
     * Set a value in storage
     * @param {string} key - The key to store
     * @param {any} value - The value to store
     * @param {boolean} sensitive - Whether to encrypt this value
     */
    set(key, value, sensitive = false) {
        try {
            const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
            let encryptedValue = stringValue;
            let isEncrypted = 0;

            // Encrypt if sensitive
            if (sensitive && this.encryptionService) {
                encryptedValue = this.encryptionService.encrypt(stringValue);
                isEncrypted = 1;
            }

            const stmt = this.db.prepare(`
                INSERT INTO storage (key, value, is_encrypted)
                VALUES (?, ?, ?)
                ON CONFLICT(key) DO UPDATE SET
                    value = excluded.value,
                    is_encrypted = excluded.is_encrypted,
                    updated_at = CURRENT_TIMESTAMP
            `);

            stmt.run(key, encryptedValue, isEncrypted);
        } catch (error) {
            console.error(`Error setting key "${key}":`, error);
            throw error;
        }
    }

    /**
     * Get all stored data
     * @returns {Object} All stored configuration
     */
    getAll() {
        try {
            const stmt = this.db.prepare('SELECT key, value, is_encrypted FROM storage');
            const rows = stmt.all();

            const result = {};
            rows.forEach(row => {
                let value = row.value;
                
                if (row.is_encrypted && this.encryptionService) {
                    value = this.encryptionService.decrypt(value);
                }

                try {
                    result[row.key] = JSON.parse(value);
                } catch {
                    result[row.key] = value;
                }
            });

            return result;
        } catch (error) {
            console.error('Error getting all data:', error);
            return {};
        }
    }

    /**
     * Clear a specific key
     * @param {string} key - The key to remove
     */
    clear(key) {
        try {
            const stmt = this.db.prepare('DELETE FROM storage WHERE key = ?');
            stmt.run(key);
        } catch (error) {
            console.error(`Error clearing key "${key}":`, error);
            throw error;
        }
    }

    /**
     * Clear all data
     */
    clearAll() {
        try {
            this.db.exec('DELETE FROM storage');
            this.db.exec('DELETE FROM api_keys');
            this.db.exec('DELETE FROM settings');
            console.log('[SQLiteStorageService] ✅ All data cleared');
        } catch (error) {
            console.error('Error clearing all data:', error);
            throw error;
        }
    }

    /**
     * Store API key securely
     * @param {string} provider - Provider name (groq, openai, testleaf)
     * @param {string} apiKey - The API key
     */
    setAPIKey(provider, apiKey) {
        try {
            let encryptedKey = apiKey;
            if (this.encryptionService) {
                encryptedKey = this.encryptionService.encrypt(apiKey);
            }

            const stmt = this.db.prepare(`
                INSERT INTO api_keys (provider, api_key, is_encrypted)
                VALUES (?, ?, ?)
                ON CONFLICT(provider) DO UPDATE SET
                    api_key = excluded.api_key,
                    updated_at = CURRENT_TIMESTAMP
            `);

            stmt.run(provider, encryptedKey, this.encryptionService ? 1 : 0);
        } catch (error) {
            console.error(`Error setting API key for ${provider}:`, error);
            throw error;
        }
    }

    /**
     * Get API key securely
     * @param {string} provider - Provider name
     * @returns {string|null} The API key
     */
    getAPIKey(provider) {
        try {
            const stmt = this.db.prepare('SELECT api_key, is_encrypted FROM api_keys WHERE provider = ?');
            const row = stmt.get(provider);

            if (!row) {
                return null;
            }

            let apiKey = row.api_key;
            if (row.is_encrypted && this.encryptionService) {
                apiKey = this.encryptionService.decrypt(apiKey);
            }

            return apiKey;
        } catch (error) {
            console.error(`Error getting API key for ${provider}:`, error);
            return null;
        }
    }

    /**
     * Get all API keys (decrypted)
     * @returns {Object} Provider -> API key mapping
     */
    getAllAPIKeys() {
        try {
            const stmt = this.db.prepare('SELECT provider, api_key, is_encrypted FROM api_keys');
            const rows = stmt.all();

            const result = {};
            rows.forEach(row => {
                let apiKey = row.api_key;
                if (row.is_encrypted && this.encryptionService) {
                    apiKey = this.encryptionService.decrypt(apiKey);
                }
                result[row.provider] = apiKey;
            });

            return result;
        } catch (error) {
            console.error('Error getting all API keys:', error);
            return {};
        }
    }

    /**
     * Set a setting
     * @param {string} key - Setting key
     * @param {any} value - Setting value
     */
    setSetting(key, value) {
        try {
            const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
            const stmt = this.db.prepare(`
                INSERT INTO settings (setting_key, setting_value)
                VALUES (?, ?)
                ON CONFLICT(setting_key) DO UPDATE SET
                    setting_value = excluded.setting_value,
                    updated_at = CURRENT_TIMESTAMP
            `);
            stmt.run(key, stringValue);
        } catch (error) {
            console.error(`Error setting ${key}:`, error);
            throw error;
        }
    }

    /**
     * Get a setting
     * @param {string} key - Setting key
     * @returns {any} The setting value
     */
    getSetting(key) {
        try {
            const stmt = this.db.prepare('SELECT setting_value FROM settings WHERE setting_key = ?');
            const row = stmt.get(key);

            if (!row) {
                return null;
            }

            try {
                return JSON.parse(row.setting_value);
            } catch {
                return row.setting_value;
            }
        } catch (error) {
            console.error(`Error getting setting ${key}:`, error);
            return null;
        }
    }

    /**
     * Get database statistics
     * @returns {Object} Stats about the database
     */
    getStats() {
        try {
            const storageCount = this.db.prepare('SELECT COUNT(*) as count FROM storage').get().count;
            const apiKeyCount = this.db.prepare('SELECT COUNT(*) as count FROM api_keys').get().count;
            const settingsCount = this.db.prepare('SELECT COUNT(*) as count FROM settings').get().count;

            return {
                storageRecords: storageCount,
                apiKeyRecords: apiKeyCount,
                settingRecords: settingsCount,
                dbPath: this.dbPath,
                dbSize: require('fs').statSync(this.dbPath).size
            };
        } catch (error) {
            console.error('Error getting database stats:', error);
            return null;
        }
    }

    /**
     * Close the database connection
     */
    close() {
        try {
            if (this.db) {
                this.db.close();
                this.db = null;
            }
        } catch (error) {
            console.error('Error closing database:', error);
        }
    }

    /**
     * Export data for backup
     * @returns {Object} All data from all tables
     */
    export() {
        try {
            return {
                storage: this.db.prepare('SELECT * FROM storage').all(),
                api_keys: this.db.prepare('SELECT provider FROM api_keys').all(), // Don't export keys
                settings: this.db.prepare('SELECT * FROM settings').all(),
                exported_at: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error exporting data:', error);
            return null;
        }
    }
}

module.exports = SQLiteStorageService;
