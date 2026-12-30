# Session Manager for Claude Code

*[Türkçe](README.tr.md)*

A small desktop window for Windows that lists your [Claude Code](https://claude.com/claude-code) sessions, so you can find, read, continue, rename and clean them up without remembering which terminal they were in.

![The app with a made-up list of sessions](docs/screenshot.png)

- **Find:** search the titles and the full text of every conversation, sort by date, size or length, and filter open, empty and old sessions.
- **Read:** the whole conversation, with tables and code, without the tool noise.
- **Continue:** write a message and the reply streams in the same window, saved to the same session. When Claude wants to change a file or run a command, you get an **Allow / Deny** question. Or continue in a terminal with one click.
- **Clean up:** rename sessions, or delete one or many. Deleted sessions go to the Recycle Bin, and a session that is open in a terminal is never touched.
- **Settings:** light or dark theme, any colour, English or Turkish.

## Install

You need Windows 10 or 11, Claude Code (signed in), and [Node.js](https://nodejs.org) 20.11 or newer. The installer offers to install Node.js if it is missing. The window uses Microsoft Edge, which Windows already has, or Chrome.

1. Download this repository: **Code → Download ZIP**, and unzip it.
2. Double-click `install.cmd`. If Windows warns about an unknown publisher, that is because the script is not signed; you can read `install.ps1` first.
3. Double-click **Session Manager** on your desktop.

It needs no administrator rights and copies itself to `%LOCALAPPDATA%\Programs\OturumYoneticisi`, so you can delete the download. To update, download again and run `install.cmd` again. To remove it, run `uninstall.cmd`; your sessions stay.

macOS and Linux are not supported yet.

## What only the terminal can do

- Commands that open a menu: `/config`, `/model`, `/resume`, `/mcp`, `/permissions`, `/agents`, `/login` and the like.
- Pasting images, picking files with `@`, going back with Esc Esc, keyboard shortcuts.
- Writing to a session that is open in a terminal. Close it there first.
- Waiting for work that Claude leaves running in the background. Here, each message ends with its reply.

## Good to know

- **Permissions:** by default every action that Claude Code would ask about is asked here. Actions you already allowed in your Claude Code settings are not asked about, the same as in the terminal. There is no "skip all permissions" mode.
- **Usage:** messages go through your own Claude Code and count towards your plan. Long sessions use more per message.
- **Deleting** moves the transcript, its folder, its file history and its uploads. The prompts you typed stay in `~/.claude/history.jsonl`, and a copy of the session on claude.ai is not affected.
- It reads files whose format Claude Code does not document. A Claude Code update can break something; please open an issue.

## Privacy and security

The app has no server on the internet, no analytics and no account. A small Node.js process listens on `127.0.0.1` only, makes a new random key on every start, refuses requests without it or from other sites, and exits a few seconds after you close the window. It can only do a fixed list of things: list, read, rename, recycle, chat, open the terminal and open the folder. Nothing you read here leaves your computer, except the messages that you send to Claude.

## Development

```
npm start    # run from the folder
npm test     # end-to-end test in a headless Edge, about 40 seconds (needs Node.js 22)
```

The test uses made-up sessions and a stand-in for Claude Code, so it needs no account and never touches your sessions. There are no npm dependencies; `public/lib` holds copies of [marked](https://github.com/markedjs/marked) 12.0.2 (MIT) and [DOMPurify](https://github.com/cure53/DOMPurify) 3.5.0 (Apache-2.0 or MPL-2.0).

`CLAUDE_CONFIG_DIR` is respected.

## License

[MIT](LICENSE). This is an independent project, not made or endorsed by Anthropic.
