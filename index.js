const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, PermissionsBitField, EmbedBuilder } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
  ],
});

const defaultPrefix = process.env.PREFIX || '!';
const prefixesFile = path.join(__dirname, 'prefixes.json');
const warningsFile = path.join(__dirname, 'warnings.json');
const statusesFile = path.join(__dirname, 'statuses.json');
const prefixMap = loadPrefixes();
const warningsMap = loadWarnings();
let customStatuses = loadCustomStatuses();

function loadPrefixes() {
  try {
    const data = fs.readFileSync(prefixesFile, 'utf8');
    const parsed = JSON.parse(data);
    return parsed && typeof parsed === 'object' ? new Map(Object.entries(parsed)) : new Map();
  } catch {
    return new Map();
  }
}

function loadWarnings() {
  try {
    const data = fs.readFileSync(warningsFile, 'utf8');
    const parsed = JSON.parse(data);
    return parsed && typeof parsed === 'object' ? new Map(Object.entries(parsed)) : new Map();
  } catch {
    return new Map();
  }
}

function loadCustomStatuses() {
  try {
    const data = fs.readFileSync(statusesFile, 'utf8');
    return JSON.parse(data) || [];
  } catch {
    return [];
  }
}

function savePrefixes() {
  const obj = Object.fromEntries(prefixMap);
  fs.writeFileSync(prefixesFile, JSON.stringify(obj, null, 2));
}

function saveWarnings() {
  const obj = Object.fromEntries(warningsMap);
  fs.writeFileSync(warningsFile, JSON.stringify(obj, null, 2));
}

function saveCustomStatuses() {
  fs.writeFileSync(statusesFile, JSON.stringify(customStatuses, null, 2));
}

function getPrefix(guildId) {
  return prefixMap.get(guildId) || defaultPrefix;
}

function setPrefix(guildId, value) {
  if (!guildId) return;
  prefixMap.set(guildId, value);
  savePrefixes();
}

function getWarnings(guildId, userId) {
  const key = `${guildId}-${userId}`;
  return warningsMap.get(key) || [];
}

function addWarning(guildId, userId, reason) {
  const key = `${guildId}-${userId}`;
  const warnings = getWarnings(guildId, userId);
  warnings.push({
    reason,
    timestamp: new Date().toISOString(),
  });
  warningsMap.set(key, warnings);
  saveWarnings();
  return warnings.length;
}

function clearWarnings(guildId, userId) {
  const key = `${guildId}-${userId}`;
  warningsMap.delete(key);
  saveWarnings();
}

function parseDuration(input) {
  if (!input || typeof input !== 'string') return null;

  const matches = input.match(/^(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (!matches) return null;

  const days = Number(matches[1] || 0);
  const hours = Number(matches[2] || 0);
  const minutes = Number(matches[3] || 0);
  const seconds = Number(matches[4] || 0);

  const totalMs = ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
  if (totalMs <= 0) return null;

  return totalMs * 1000;
}

function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (seconds) parts.push(`${seconds}s`);

  return parts.join(' ') || '0s';
}

function isModerator(member) {
  return member.permissions.has(PermissionsBitField.Flags.KickMembers)
    || member.permissions.has(PermissionsBitField.Flags.BanMembers)
    || member.permissions.has(PermissionsBitField.Flags.ModerateMembers)
    || member.permissions.has(PermissionsBitField.Flags.Administrator);
}

const OWNER_ID = '1046085660483788870'; // ninjaiscook

const defaultStatuses = [
  { name: 'Moderation commands', type: 3 }, // WATCHING
  { name: 'Discord servers', type: 3 },     // WATCHING
  { name: 'ninjaiscook', type: 2 },         // LISTENING
  { name: 'for rule breakers', type: 2 },   // LISTENING
  { name: 'Bans and kicks', type: 0 },      // PLAYING
  { name: 'with timeouts', type: 0 },       // PLAYING
  { name: 'Made by ninjaiscook', type: 0 }, // PLAYING
];

let allStatuses = [...defaultStatuses, ...customStatuses];
let currentStatusIndex = 0;

function updateAllStatuses() {
  allStatuses = [...defaultStatuses, ...customStatuses];
}

client.on('ready', () => {
  console.log(`Bot online: ${client.user.tag}`);
  
  // Set initial status
  client.user.setPresence({
    activities: [allStatuses[currentStatusIndex]],
    status: 'online',
  });

  // Rotate status every 10 seconds
  setInterval(() => {
    if (allStatuses.length > 0) {
      currentStatusIndex = (currentStatusIndex + 1) % allStatuses.length;
      client.user.setPresence({
        activities: [allStatuses[currentStatusIndex]],
        status: 'online',
      });
    }
  }, 10000);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  
  // Allow DMs for owner, otherwise require guild
  if (!message.guild && message.author.id !== OWNER_ID) return;

  const prefix = message.guild ? getPrefix(message.guild.id) : defaultPrefix;
  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const command = args.shift()?.toLowerCase();

  if (!command) return;

  if (command === 'help') {
    const helpEmbed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle('Moderation Bot Help')
      .addFields(
        { name: `${prefix}prefix <symbol>`, value: 'Set a custom prefix for this server.', inline: false },
        { name: `${prefix}kick @user [reason]`, value: 'Kick a user from the server.', inline: false },
        { name: `${prefix}ban @user [reason]`, value: 'Ban a user from the server.', inline: false },
        { name: `${prefix}timeout @user <duration> [reason]`, value: 'Timeout a user. Example: 10m, 1h, 2d', inline: false },
        { name: `${prefix}warn @user [reason]`, value: 'Warn a user. 3 warns = kick, 5 warns = ban.', inline: false },
        { name: `${prefix}warnings @user`, value: 'Check warnings for a user.', inline: false },
        { name: `${prefix}clearwarn @user`, value: 'Clear all warnings for a user.', inline: false },
        { name: `${prefix}help`, value: 'Show this help menu.', inline: false }
      );

    return message.channel.send({ embeds: [helpEmbed] });
  }

  if (command === 'prefix' || command === 'setprefix') {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
      return message.reply('You need Manage Server permission to change the bot prefix.');
    }

    const newPrefix = args[0];
    if (!newPrefix || newPrefix.length > 3) {
      return message.reply(`Use: ${prefix}prefix <symbol>\nExample: ${prefix}prefix ?`);
    }

    setPrefix(message.guild.id, newPrefix);
    return message.reply(`Prefix changed to: ${newPrefix}`);
  }

  if (command === 'kick') {
    if (!isModerator(message.member)) {
      return message.reply('You do not have permission to kick members.');
    }

    const member = message.mentions.members?.first();
    if (!member) {
      return message.reply('Please mention a member to kick.');
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    if (member.id === message.author.id) {
      return message.reply('You cannot kick yourself.');
    }

    if (!member.kickable) {
      return message.reply('I cannot kick that member. Check role hierarchy.');
    }

    await member.kick(reason);
    return message.reply(`${member.user.tag} has been kicked. Reason: ${reason}`);
  }

  if (command === 'ban') {
    if (!isModerator(message.member)) {
      return message.reply('You do not have permission to ban members.');
    }

    const target = message.mentions.users.first();
    if (!target) {
      return message.reply('Please mention a user to ban.');
    }

    const member = message.guild.members.cache.get(target.id);
    const reason = args.slice(1).join(' ') || 'No reason provided';

    if (target.id === message.author.id) {
      return message.reply('You cannot ban yourself.');
    }

    if (member && !member.bannable) {
      return message.reply('I cannot ban that member. Check role hierarchy.');
    }

    await message.guild.members.ban(target, { reason });
    return message.reply(`${target.tag} has been banned. Reason: ${reason}`);
  }

  if (command === 'timeout' || command === 'mute') {
    if (!isModerator(message.member)) {
      return message.reply('You do not have permission to timeout members.');
    }

    const member = message.mentions.members?.first();
    const timeInput = args[1];
    const reason = args.slice(2).join(' ') || 'No reason provided';

    if (!member) {
      return message.reply('Please mention a user to timeout.');
    }

    if (member.id === message.author.id) {
      return message.reply('You cannot timeout yourself.');
    }

    const timeoutMs = parseDuration(timeInput);
    if (!timeoutMs) {
      return message.reply('Invalid timeout duration. Use formats like 10s, 5m, 1h, 2d.');
    }

    if (timeoutMs > 2419200000) {
      return message.reply('Timeout duration cannot exceed 28 days.');
    }

    await member.timeout(timeoutMs, reason);
    return message.reply(`${member.user.tag} has been timed out for ${formatDuration(timeoutMs)}. Reason: ${reason}`);
  }

  if (command === 'warn') {
    if (!isModerator(message.member)) {
      return message.reply('You do not have permission to warn members.');
    }

    const member = message.mentions.members?.first();
    if (!member) {
      return message.reply('Please mention a member to warn.');
    }

    const reason = args.slice(1).join(' ') || 'No reason provided';

    if (member.id === message.author.id) {
      return message.reply('You cannot warn yourself.');
    }

    const warnCount = addWarning(message.guild.id, member.id, reason);

    const warnEmbed = new EmbedBuilder()
      .setColor('#FFA500')
      .setTitle('User Warned')
      .addFields(
        { name: 'User', value: member.user.tag, inline: true },
        { name: 'Warnings', value: `${warnCount}/5`, inline: true },
        { name: 'Reason', value: reason, inline: false }
      )
      .setTimestamp();

    message.channel.send({ embeds: [warnEmbed] });

    // Auto-kick at 3 warnings
    if (warnCount === 3 && member.kickable) {
      await member.kick(`Automatic kick: ${warnCount} warnings`);
      return message.channel.send(`${member.user.tag} has been automatically kicked for reaching 3 warnings.`);
    }

    // Auto-ban at 5 warnings
    if (warnCount >= 5) {
      await message.guild.members.ban(member, { reason: `Automatic ban: ${warnCount} warnings` });
      clearWarnings(message.guild.id, member.id);
      return message.channel.send(`${member.user.tag} has been automatically banned for reaching 5 warnings.`);
    }
  }

  if (command === 'warnings') {
    const member = message.mentions.members?.first();
    if (!member) {
      return message.reply('Please mention a member to check warnings.');
    }

    const warnings = getWarnings(message.guild.id, member.id);

    if (warnings.length === 0) {
      return message.reply(`${member.user.tag} has no warnings.`);
    }

    let warningsList = warnings.map((w, i) => `**${i + 1}.** ${w.reason}`).join('\n');

    const warningsEmbed = new EmbedBuilder()
      .setColor('#FF0000')
      .setTitle(`Warnings for ${member.user.tag}`)
      .setDescription(warningsList)
      .addFields(
        { name: 'Total Warnings', value: `${warnings.length}/5`, inline: false }
      )
      .setTimestamp();

    return message.channel.send({ embeds: [warningsEmbed] });
  }

  if (command === 'clearwarn') {
    if (!isModerator(message.member)) {
      return message.reply('You do not have permission to clear warnings.');
    }

    const member = message.mentions.members?.first();
    if (!member) {
      return message.reply('Please mention a member to clear warnings.');
    }

    const hadWarnings = getWarnings(message.guild.id, member.id).length > 0;
    clearWarnings(message.guild.id, member.id);

    if (!hadWarnings) {
      return message.reply(`${member.user.tag} had no warnings to clear.`);
    }

    return message.reply(`Cleared all warnings for ${member.user.tag}.`);
  }

  // Owner-only DM command (ninjaiscook)
  if (command === 'dm') {
    if (message.author.id !== OWNER_ID) {
      return message.reply('Only the bot owner can use this command.');
    }

    const user = message.mentions.users?.first();
    if (!user) {
      return message.reply('Please mention a user to send a DM.');
    }

    const dmMessage = args.slice(1).join(' ');
    if (!dmMessage) {
      return message.reply('Please provide a message to send.');
    }

    const dmEmbed = new EmbedBuilder()
      .setColor('#5865F2')
      .setDescription(dmMessage)
      .setFooter({ text: 'Message from Discord Moderation Bot' })
      .setTimestamp();

    try {
      await user.send({ embeds: [dmEmbed] });
      return message.reply(`✅ DM sent to ${user.tag}`);
    } catch (error) {
      return message.reply(`❌ Could not send DM to ${user.tag}. They may have DMs disabled.`);
    }
  }

  // Owner-only broadcast command
  if (command === 'broadcast') {
    if (message.author.id !== OWNER_ID) {
      return message.reply('Only the bot owner can use this command.');
    }

    const broadcastMessage = args.join(' ');
    if (!broadcastMessage) {
      return message.reply('Please provide a message to broadcast.');
    }

    const broadcastEmbed = new EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('📢 Broadcast Message from Owner')
      .setDescription(broadcastMessage)
      .setFooter({ text: 'Discord Moderation Bot' })
      .setTimestamp();

    let sent = 0;
    let failed = 0;

    for (const [, member] of message.guild.members.cache) {
      if (!member.user.bot) {
        try {
          await member.send({ embeds: [broadcastEmbed] });
          sent++;
        } catch {
          failed++;
        }
      }
    }

    return message.reply(`✅ Broadcast sent to ${sent} users (${failed} failed)`);
  }

  // Owner-only add status command
  if (command === 'addstatus') {
    if (message.author.id !== OWNER_ID) {
      return message.reply('Only the bot owner can use this command.');
    }

    const typeArg = args[0];
    const statusName = args.slice(1).join(' ');

    if (!typeArg || !statusName) {
      return message.reply(`Use: ${prefix}addstatus <type> <name>\nTypes: 0=Playing, 1=Streaming, 2=Listening, 3=Watching, 5=Competing`);
    }

    const type = parseInt(typeArg);
    if (![0, 1, 2, 3, 5].includes(type)) {
      return message.reply('Invalid type. Use: 0=Playing, 1=Streaming, 2=Listening, 3=Watching, 5=Competing');
    }

    customStatuses.push({ name: statusName, type });
    saveCustomStatuses();
    updateAllStatuses();

    return message.reply(`✅ Added status: "${statusName}" (Type: ${type}). Total statuses: ${allStatuses.length}`);
  }

  // Owner-only remove status command
  if (command === 'removestatus') {
    if (message.author.id !== OWNER_ID) {
      return message.reply('Only the bot owner can use this command.');
    }

    const indexArg = args[0];
    if (!indexArg) {
      return message.reply(`Use: ${prefix}removestatus <index>\nView all statuses with: ${prefix}statuses`);
    }

    const index = parseInt(indexArg) - 1;
    if (index < 0 || index >= allStatuses.length) {
      return message.reply(`Invalid index. Valid range: 1-${allStatuses.length}`);
    }

    // Check if it's a custom status
    if (index >= defaultStatuses.length) {
      const customIndex = index - defaultStatuses.length;
      const removed = customStatuses[customIndex];
      customStatuses.splice(customIndex, 1);
      saveCustomStatuses();
      updateAllStatuses();
      return message.reply(`✅ Removed status: "${removed.name}". Total statuses: ${allStatuses.length}`);
    } else {
      return message.reply('❌ You can only remove custom statuses, not default ones.');
    }
  }

  // Owner-only list statuses command
  if (command === 'statuses') {
    if (message.author.id !== OWNER_ID) {
      return message.reply('Only the bot owner can use this command.');
    }

    const typeNames = ['Playing', 'Streaming', 'Listening', 'Watching', 'Custom', 'Competing'];
    let statusList = allStatuses.map((s, i) => {
      const isCustom = i >= defaultStatuses.length ? ' (Custom)' : '';
      return `**${i + 1}.** ${s.name} (${typeNames[s.type] || 'Unknown'})${isCustom}`;
    }).join('\n');

    const statusesEmbed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle('🎭 Active Bot Statuses')
      .setDescription(statusList)
      .addFields(
        { name: 'Total Statuses', value: `${allStatuses.length}`, inline: true },
        { name: 'Custom Statuses', value: `${customStatuses.length}`, inline: true }
      )
      .setFooter({ text: `Use ${prefix}addstatus or ${prefix}removestatus to manage` })
      .setTimestamp();

    return message.channel.send({ embeds: [statusesEmbed] });
  }
});

client.login(process.env.TOKEN);
