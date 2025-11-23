const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, './database.json');

class Database {
    constructor() {
        this.data = this.load();
    }

    load() {
        try {
            const data = fs.readFileSync(dbPath, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            return {
                config: {
                    panelImage: null,
                    authChannel: null,
                    breakChannel: null,
                    passwordConfigured: {}
                },
                licenses: {},
                burnedLicenses: []
            };
        }
    }

    save() {
        fs.writeFileSync(dbPath, JSON.stringify(this.data, null, 2));
    }

    setAuthChannel(channelId) {
        this.data.config.authChannel = channelId;
        this.save();
    }

    getAuthChannel() {
        return this.data.config.authChannel;
    }

    setBreakChannel(channelId) {
        this.data.config.breakChannel = channelId;
        this.save();
    }

    getBreakChannel() {
        return this.data.config.breakChannel;
    }

    setPanelImage(url) {
        this.data.config.panelImage = url;
        this.save();
    }

    getPanelImage() {
        return this.data.config.panelImage;
    }

    addLicense(license, data) {
        this.data.licenses[license] = {
            ...data,
            authorized: false,
            createdAt: new Date().toISOString()
        };
        this.save();
    }

    authorizeLicense(license, ip = null) {
        if (this.data.licenses[license]) {
            this.data.licenses[license].authorized = true;
            if (ip) {
                this.data.licenses[license].authorizedIp = ip;
                this.data.licenses[license].authorizedAt = new Date().toISOString();
            }
            this.save();
            return true;
        }
        return false;
    }

    updateLicenseRequest(license, data) {
        if (this.data.licenses[license]) {
            this.data.licenses[license] = {
                ...this.data.licenses[license],
                ...data
            };
            this.save();
        }
    }

    isLicenseAuthorized(license) {
        return this.data.licenses[license]?.authorized || false;
    }

    isLicenseBurned(license) {
        return this.data.burnedLicenses.includes(license);
    }

    burnLicense(license) {
        if (!this.data.burnedLicenses.includes(license)) {
            this.data.burnedLicenses.push(license);
            if (this.data.licenses[license]) {
                delete this.data.licenses[license];
            }
            this.save();
        }
    }

    getLicenseData(license) {
        return this.data.licenses[license] || null;
    }

    setPasswordConfigured(guildId) {
        if (!this.data.config.passwordConfigured) {
            this.data.config.passwordConfigured = {};
        }
        this.data.config.passwordConfigured[guildId] = true;
        this.save();
    }

    isPasswordConfigured(guildId) {
        if (!this.data.config.passwordConfigured) {
            return false;
        }
        return this.data.config.passwordConfigured[guildId] || false;
    }
}

module.exports = Database;
