const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');

/**
 * StorageMigrationService - Handles migration from JSON to SQLite storage
 * Provides utilities to migrate, backup, and restore data
 */
class StorageMigrationService {
    constructor(jsonStorageService, sqliteStorageService) {
        this.jsonStorage = jsonStorageService;
        this.sqliteStorage = sqliteStorageService;
        this.dataDir = path.join(app.getPath('userData'), 'data');
        this.backupDir = path.join(this.dataDir, 'backups');
    }

    /**
     * Ensure backup directory exists
     */
    async ensureBackupDir() {
        try {
            await fs.mkdir(this.backupDir, { recursive: true });
        } catch (error) {
            console.error('Failed to create backup directory:', error);
        }
    }

    /**
     * Check if migration is needed
     * @returns {boolean} True if JSON storage has data and SQLite is empty
     */
    async isMigrationNeeded() {
        try {
            const jsonData = await this.jsonStorage.getAll();
            const sqliteData = this.sqliteStorage.getAll();

            return Object.keys(jsonData).length > 0 && Object.keys(sqliteData).length === 0;
        } catch (error) {
            console.error('Error checking migration status:', error);
            return false;
        }
    }

    /**
     * Migrate data from JSON to SQLite
     * @returns {Object} Migration result with stats
     */
    async migrate() {
        try {
            console.log('Starting migration from JSON to SQLite...');

            // Backup JSON data first
            await this.backupJSON();

            // Get all data from JSON
            const jsonData = await this.jsonStorage.getAll();

            if (Object.keys(jsonData).length === 0) {
                console.log('No data to migrate');
                return { success: true, recordsMigrated: 0 };
            }

            // Define sensitive keys that should be encrypted
            const sensitiveKeys = ['groqApiKey', 'openaiApiKey', 'testleafApiKey'];

            let recordsMigrated = 0;
            let recordsEncrypted = 0;

            // Migrate each key-value pair
            for (const [key, value] of Object.entries(jsonData)) {
                try {
                    const isSensitive = sensitiveKeys.includes(key);
                    this.sqliteStorage.set(key, value, isSensitive);
                    recordsMigrated++;

                    if (isSensitive) {
                        recordsEncrypted++;
                    }
                } catch (error) {
                    console.error(`Failed to migrate key "${key}":`, error);
                }
            }

            console.log(`Migration complete: ${recordsMigrated} records migrated, ${recordsEncrypted} encrypted`);

            return {
                success: true,
                recordsMigrated,
                recordsEncrypted,
                message: 'Migration completed successfully'
            };
        } catch (error) {
            console.error('Migration failed:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Backup JSON storage to file
     * @returns {string} Backup file path
     */
    async backupJSON() {
        try {
            await this.ensureBackupDir();

            const jsonData = await this.jsonStorage.getAll();
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const backupPath = path.join(this.backupDir, `backup-json-${timestamp}.json`);

            const backupData = {
                timestamp: new Date().toISOString(),
                source: 'JSON Storage',
                records: jsonData
            };

            await fs.writeFile(backupPath, JSON.stringify(backupData, null, 2));
            console.log(`JSON backup created: ${backupPath}`);

            return backupPath;
        } catch (error) {
            console.error('Backup failed:', error);
            throw error;
        }
    }

    /**
     * Backup SQLite storage to JSON file
     * @returns {string} Backup file path
     */
    async backupSQLite() {
        try {
            await this.ensureBackupDir();

            const data = this.sqliteStorage.export();
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const backupPath = path.join(this.backupDir, `backup-sqlite-${timestamp}.json`);

            await fs.writeFile(backupPath, JSON.stringify(data, null, 2));
            console.log(`SQLite backup created: ${backupPath}`);

            return backupPath;
        } catch (error) {
            console.error('Backup failed:', error);
            throw error;
        }
    }

    /**
     * Restore from backup
     * @param {string} backupPath - Path to backup file
     * @returns {Object} Restore result
     */
    async restore(backupPath) {
        try {
            const backupContent = await fs.readFile(backupPath, 'utf-8');
            const backupData = JSON.parse(backupContent);

            if (backupData.source === 'JSON Storage') {
                // Restore to JSON storage
                for (const [key, value] of Object.entries(backupData.records)) {
                    await this.jsonStorage.set(key, value);
                }
                return { success: true, recordsRestored: Object.keys(backupData.records).length };
            } else {
                // Restore to SQLite
                // This would require extending SQLiteStorageService with import capability
                console.log('SQLite restore not yet implemented');
                return { success: false, error: 'SQLite restore not implemented' };
            }
        } catch (error) {
            console.error('Restore failed:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get list of available backups
     * @returns {Array} List of backup files
     */
    async getBackupList() {
        try {
            await this.ensureBackupDir();
            const files = await fs.readdir(this.backupDir);
            
            const backups = [];
            for (const file of files) {
                const filePath = path.join(this.backupDir, file);
                const stats = await fs.stat(filePath);
                backups.push({
                    filename: file,
                    path: filePath,
                    size: stats.size,
                    created: stats.birthtime,
                    modified: stats.mtime
                });
            }

            return backups.sort((a, b) => b.modified - a.modified);
        } catch (error) {
            console.error('Failed to get backup list:', error);
            return [];
        }
    }

    /**
     * Delete old backups (keep only N most recent)
     * @param {number} keepCount - Number of backups to keep (default 5)
     * @returns {number} Number of backups deleted
     */
    async cleanupOldBackups(keepCount = 5) {
        try {
            const backups = await this.getBackupList();

            if (backups.length <= keepCount) {
                return 0;
            }

            let deleted = 0;
            for (let i = keepCount; i < backups.length; i++) {
                try {
                    await fs.unlink(backups[i].path);
                    deleted++;
                } catch (error) {
                    console.error(`Failed to delete backup ${backups[i].filename}:`, error);
                }
            }

            console.log(`Deleted ${deleted} old backups`);
            return deleted;
        } catch (error) {
            console.error('Cleanup failed:', error);
            return 0;
        }
    }

    /**
     * Get migration status
     * @returns {Object} Migration status info
     */
    async getStatus() {
        try {
            const jsonData = await this.jsonStorage.getAll();
            const sqliteStats = this.sqliteStorage.getStats();
            const backups = await this.getBackupList();

            return {
                jsonRecords: Object.keys(jsonData).length,
                sqliteRecords: sqliteStats.storageRecords,
                apiKeysStored: sqliteStats.apiKeyRecords,
                backupsAvailable: backups.length,
                lastBackup: backups.length > 0 ? backups[0].modified : null
            };
        } catch (error) {
            console.error('Failed to get status:', error);
            return null;
        }
    }

    /**
     * Validate data integrity
     * @returns {Object} Validation result
     */
    async validateIntegrity() {
        try {
            const jsonData = await this.jsonStorage.getAll();
            const sqliteData = this.sqliteStorage.getAll();

            const issues = [];

            // Check if keys match
            const jsonKeys = Object.keys(jsonData).sort();
            const sqliteKeys = Object.keys(sqliteData).sort();

            if (JSON.stringify(jsonKeys) !== JSON.stringify(sqliteKeys)) {
                issues.push('Key mismatch between JSON and SQLite');
            }

            // Check data types
            for (const key of jsonKeys) {
                if (typeof jsonData[key] !== typeof sqliteData[key]) {
                    issues.push(`Type mismatch for key "${key}"`);
                }
            }

            return {
                valid: issues.length === 0,
                issues,
                jsonRecords: jsonKeys.length,
                sqliteRecords: sqliteKeys.length
            };
        } catch (error) {
            console.error('Validation failed:', error);
            return { valid: false, error: error.message };
        }
    }
}

module.exports = StorageMigrationService;
