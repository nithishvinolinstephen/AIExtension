const crypto = require('crypto');

/**
 * EncryptionService - Handles encryption/decryption of sensitive data
 * Uses AES-256-GCM for authenticated encryption
 * Master key is derived from system information
 */
class EncryptionService {
    constructor(masterPassword = null) {
        this.algorithm = 'aes-256-gcm';
        this.keyLength = 32; // 256 bits
        this.saltLength = 16;
        this.tagLength = 16;
        this.tagPosition = this.saltLength;
        this.encryptedPosition = this.tagPosition + this.tagLength;
        this.masterPassword = masterPassword || this.getSystemMasterKey();
        this.masterKey = this.deriveKey(this.masterPassword);
    }

    /**
     * Get or create a system-based master key
     * @returns {string} Master key
     */
    getSystemMasterKey() {
        try {
            // Use system hostname and username as seed
            const os = require('os');
            const username = os.userInfo().username;
            const hostname = os.hostname();
            const seed = `${username}@${hostname}`;
            
            // Create a consistent hash
            const hash = crypto.createHash('sha256');
            hash.update(seed);
            return hash.digest('hex').substring(0, 32);
        } catch (error) {
            console.error('Failed to generate system master key:', error);
            // Fallback to a static key (less secure but works)
            return crypto.randomBytes(32).toString('hex');
        }
    }

    /**
     * Derive a key from the master password
     * @param {string} password - Master password
     * @returns {Buffer} Derived key
     */
    deriveKey(password) {
        try {
            return crypto.pbkdf2Sync(
                password,
                'test-script-generator-salt',
                100000, // iterations
                this.keyLength,
                'sha256'
            );
        } catch (error) {
            console.error('Failed to derive key:', error);
            throw error;
        }
    }

    /**
     * Encrypt data
     * @param {string} plaintext - The data to encrypt
     * @returns {string} Base64 encoded encrypted data
     */
    encrypt(plaintext) {
        try {
            if (!plaintext) {
                return '';
            }

            // Generate random salt and IV
            const salt = crypto.randomBytes(this.saltLength);
            const iv = crypto.randomBytes(16);

            // Create cipher
            const cipher = crypto.createCipheriv(this.algorithm, this.masterKey, iv);

            // Encrypt
            let encrypted = cipher.update(plaintext, 'utf8', 'hex');
            encrypted += cipher.final('hex');

            // Get authentication tag
            const tag = cipher.getAuthTag();

            // Combine: salt + tag + iv + encrypted
            const buffer = Buffer.concat([salt, tag, iv, Buffer.from(encrypted, 'hex')]);

            // Return as base64
            return buffer.toString('base64');
        } catch (error) {
            console.error('Encryption failed:', error);
            throw error;
        }
    }

    /**
     * Decrypt data
     * @param {string} encryptedBase64 - Base64 encoded encrypted data
     * @returns {string} Decrypted plaintext
     */
    decrypt(encryptedBase64) {
        try {
            if (!encryptedBase64) {
                return '';
            }

            // Decode from base64
            const buffer = Buffer.from(encryptedBase64, 'base64');

            // Extract components
            const salt = buffer.slice(0, this.saltLength);
            const tag = buffer.slice(this.tagPosition, this.encryptedPosition);
            const iv = buffer.slice(this.encryptedPosition, this.encryptedPosition + 16);
            const encrypted = buffer.slice(this.encryptedPosition + 16);

            // Create decipher
            const decipher = crypto.createDecipheriv(this.algorithm, this.masterKey, iv);
            decipher.setAuthTag(tag);

            // Decrypt
            let decrypted = decipher.update(encrypted.toString('hex'), 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;
        } catch (error) {
            console.error('Decryption failed:', error);
            throw new Error('Failed to decrypt data. The encryption key may be incorrect.');
        }
    }

    /**
     * Hash a string (for verification)
     * @param {string} data - Data to hash
     * @returns {string} SHA256 hash
     */
    hash(data) {
        try {
            return crypto
                .createHash('sha256')
                .update(data)
                .digest('hex');
        } catch (error) {
            console.error('Hash failed:', error);
            throw error;
        }
    }

    /**
     * Verify hash
     * @param {string} data - Original data
     * @param {string} hash - Hash to verify against
     * @returns {boolean} True if matches
     */
    verifyHash(data, hash) {
        try {
            return this.hash(data) === hash;
        } catch (error) {
            console.error('Hash verification failed:', error);
            return false;
        }
    }

    /**
     * Generate a random token
     * @param {number} length - Token length (default 32)
     * @returns {string} Random token
     */
    generateToken(length = 32) {
        try {
            return crypto.randomBytes(length).toString('hex');
        } catch (error) {
            console.error('Token generation failed:', error);
            throw error;
        }
    }
}

module.exports = EncryptionService;
