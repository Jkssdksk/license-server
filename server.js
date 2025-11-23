const express = require('express');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let db = null;
let pendingAuthorizations = {};
let authChannelCache = null;

async function initializeDatabase() {
    const Database = require('./database');
    db = new Database();
    console.log('✅ Database iniciada');
}

app.get('/', (req, res) => {
    res.json({ 
        status: 'online', 
        service: 'Perseus License Server',
        message: 'Sistema de licenciamento ativo',
        version: '1.0.0',
        authChannelConfigured: !!authChannelCache,
        authChannel: authChannelCache,
        pendingCount: Object.keys(pendingAuthorizations).length
    });
});

app.post('/set-auth-channel', (req, res) => {
    const { channelId } = req.body;
    if (channelId) {
        authChannelCache = channelId;
        console.log(`✅ Canal de autorização atualizado: ${channelId}`);
        return res.json({ success: true, message: 'Canal configurado' });
    }
    res.status(400).json({ success: false, message: 'channelId não fornecido' });
});

app.post('/add-license', (req, res) => {
    const { license, userId, userName, fileName } = req.body;
    if (license && userId) {
        db.addLicense(license, {
            userId,
            userName,
            fileName
        });
        console.log(`✅ Licença adicionada ao servidor: ${license}`);
        return res.json({ success: true, message: 'Licença adicionada' });
    }
    res.status(400).json({ success: false, message: 'Dados incompletos' });
});

app.get('/pending-authorizations', (req, res) => {
    const pending = Object.values(pendingAuthorizations);
    res.json({ 
        count: pending.length,
        channel: authChannelCache,
        authorizations: pending
    });
});

app.post('/clear-authorization', (req, res) => {
    const { license } = req.body;
    if (license && pendingAuthorizations[license]) {
        delete pendingAuthorizations[license];
        console.log(`✅ Autorização removida de pendentes: ${license}`);
        return res.json({ success: true });
    }
    res.status(400).json({ success: false });
});

app.get('/perseus-license-check', async (req, res) => {
    const { lic, ip, server } = req.query;

    if (!lic) {
        return res.status(400).json({ 
            authorized: false, 
            message: 'Licença não fornecida' 
        });
    }

    if (db.isLicenseBurned(lic)) {
        return res.status(403).json({ 
            authorized: false, 
            message: 'Licença queimada' 
        });
    }

    const licenseData = db.getLicenseData(lic);
    
    if (!licenseData) {
        return res.status(404).json({ 
            authorized: false, 
            message: 'Licença não encontrada' 
        });
    }

    const currentIp = ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const serverName = server || 'Servidor Desconhecido';

    if (!licenseData.authorized) {
        storeAuthorizationRequest(lic, licenseData, currentIp, serverName);
        return res.status(401).json({ 
            authorized: false, 
            message: 'Aguardando autorização inicial' 
        });
    }

    if (licenseData.authorizedIp && licenseData.authorizedIp !== currentIp) {
        storeAuthorizationRequest(lic, licenseData, currentIp, serverName, true);
        return res.status(401).json({ 
            authorized: false, 
            message: 'IP diferente detectado - aguardando nova autorização' 
        });
    }

    return res.status(200).json({ 
        authorized: true, 
        message: 'Licença autorizada' 
    });
});

app.post('/authorize-license', (req, res) => {
    const { license, ip } = req.body;
    
    if (db.getLicenseData(license)) {
        db.authorizeLicense(license, ip);
        if (pendingAuthorizations[license]) {
            delete pendingAuthorizations[license];
        }
        console.log(`✅ Licença autorizada: ${license}`);
        return res.json({ success: true, message: 'Licença autorizada' });
    }
    
    res.status(404).json({ success: false, message: 'Licença não encontrada' });
});

app.post('/deny-license', (req, res) => {
    const { license } = req.body;
    
    if (db.getLicenseData(license)) {
        db.burnLicense(license);
        if (pendingAuthorizations[license]) {
            delete pendingAuthorizations[license];
        }
        console.log(`🔥 Licença queimada: ${license}`);
        return res.json({ success: true, message: 'Licença queimada' });
    }
    
    res.status(404).json({ success: false, message: 'Licença não encontrada' });
});

function storeAuthorizationRequest(license, licenseData, ip, serverName, isIpChange = false) {
    pendingAuthorizations[license] = {
        license,
        userId: licenseData.userId,
        userName: licenseData.userName,
        fileName: licenseData.fileName,
        ip,
        serverName,
        isIpChange,
        previousIp: licenseData.authorizedIp || null,
        requestedAt: new Date().toISOString()
    };
    console.log(`📤 Requisição de autorização armazenada: ${license}`);
}

const PORT = process.env.PORT || 3000;

async function start() {
    await initializeDatabase();
    
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🌐 Servidor HTTP rodando na porta ${PORT}`);
        console.log(`📡 Endpoint para requisições pendentes: GET /pending-authorizations`);
    });
}

start().catch(console.error);
