# Discord Moderation Bot

A lightweight Discord moderation bot built with Node.js and discord.js v14.

It includes custom prefixes, moderation actions, warnings, automated punishments, DM support, and custom status rotation.

## Features

- Custom server prefix
- Kick command
- Ban command
- Timeout / mute command
- Warning system
- Automatic actions after warnings
  - 3 warnings = kick
  - 5 warnings = ban
- View and clear warnings
- Owner-only DM and broadcast commands
- Owner-only custom status management
- Rotating custom bot presence

## Requirements

- Node.js 18 or newer
- A Discord bot token
- A Discord server where the bot can be invited

## Installation

1. Clone this repository
2. Open a terminal in the project folder
3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file based on `.env.example`:

```env
TOKEN=YOUR_DISCORD_BOT_TOKEN
PREFIX=!
```

## Run the Bot

```bash
npm start
```

## Invite the Bot

Use this URL format to add the bot to your server:

```text
https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot
```

Replace `YOUR_CLIENT_ID` with your bot's application ID from the Discord Developer Portal.

## Commands

### General

- `!help` - Show the help menu
- `!prefix <symbol>` - Change the server prefix

### Moderation

- `!kick @user [reason]`
- `!ban @user [reason]`
- `!timeout @user <duration> [reason]`

### Warnings

- `!warn @user [reason]`
- `!warnings @user`
- `!clearwarn @user`

### Owner only

- `!dm @user <message>`
- `!broadcast <message>`
- `!addstatus <type> <name>`
- `!removestatus <index>`
- `!statuses`

### Status type values

- `0` = Playing
- `1` = Streaming
- `2` = Listening
- `3` = Watching
- `5` = Competing

Example:

```text
!addstatus 3 watching the server
```

## Notes

- The `.env` file is intentionally not committed to GitHub.
- Keep your bot token secret.
- If you change the token, restart the bot.

## License

MIT
