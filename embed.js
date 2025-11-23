const { EmbedBuilder } = require('discord.js');

function createEmbed(title, description, type = 'info') {
    const colors = {
        success: 0x00FF00,
        error: 0xFF0000,
        info: 0xFF0000,
        warning: 0xFFA500
    };

    return new EmbedBuilder()
        .setTitle(title)
        .setDescription(description)
        .setColor(colors[type] || colors.info)
        .setTimestamp();
}

function createPanelEmbed(imageUrl = null) {
    const embed = new EmbedBuilder()
        .setTitle('🔱 Perseus')
        .setDescription('**Sistema Avançado de Proteção Anti-Pirataria**\n\n' +
            'Proteja seus scripts e mods para FiveM/GTA 5 com criptografia de nível profissional. ' +
            'Suporta arquivos Lua, HTML, CSS e JavaScript.\n\n' +
            '🔒 **Criptografar** - Ofusca seu código para proteção básica\n' +
            '🔐 **Criptografar + Licença** - Adiciona sistema de licenciamento\n' +
            '🔓 **Desofuscar** - Remove proteção de arquivos do Perseus')
        .setColor(0xFF0000)
        .setTimestamp();

    if (imageUrl) {
        embed.setImage(imageUrl);
    }

    return embed;
}

module.exports = { createEmbed, createPanelEmbed };
