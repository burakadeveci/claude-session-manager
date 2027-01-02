# Session Manager for Claude Code

**English** · [Türkçe özet](#türkçe) · [Türkçe sayfanın tamamı](README.tr.md)

A small desktop app for Windows, macOS and Linux that lists your [Claude Code](https://claude.com/claude-code) sessions, so you can find, read, continue, rename and clean them up, sort them into folders, and let them work together.

> **You need [Claude Code](https://code.claude.com/docs/en/setup), installed and signed in.** The app reads its sessions and chats through it. The Claude desktop app is not needed.

![Two chats side by side, one of them waiting for permission; all made up](docs/en/main.webp)

- **Find:** search the titles and the full text of every conversation, sort by date, size or length, and filter open, empty and old sessions.
- **Read:** the whole conversation, with tables and code. Every command, changed line (green and red), sub-agent and saved thought is one line that opens when you click it.
- **Continue or start:** write a message and the reply streams in the same window, saved to the same session. Start new chats in any project folder, or continue in a terminal tab with one click. Choose the model and the thinking effort, or fork a chat and go on in the copy.
- **Write while Claude works:** Enter queues your message; Ctrl+Enter hands it over at once without stopping the work, and Claude sees it when the step it is at is done. A waiting message can be taken back. The up arrow brings back what you wrote in that chat before.
- **Add files:** drag files, pictures and folders onto a chat, paste them, or use the paperclip. Their paths go into the message, and Claude sees pictures directly.
- **See the context:** a bar shows how full each chat's context is. You choose at how many tokens Claude Code sums up the older part.
- **Side by side:** open several chats at once. Split any window to the right or below, or get four with one click. Move the windows by their titles, resize, minimise or maximise them. Your layout is still there next time.
- **See who needs you:** chats that wait for your permission move to the top, with a sound and a notification. Chats that are replying, open in a terminal, in line or have an unread reply each have their own colour.
- **Your own order:** right-click a chat to give it a colour or an emoji, pin it, snooze it, or move it.
- **Reminders and tasks:** be reminded at a time you choose, or let Claude do something once, daily, on weekdays or weekly.
- **Close the window, keep the work:** chats that are working go on in the background, and a small window tells you when they are done or need you.
- **Permissions:** choose how much Claude may do without asking, in general, per folder or per chat.
- **Folders:** drag sessions into folders. Files are not moved.
- **Let chats talk to each other:** chats in one folder, or any two that you link, can ask each other for work and leave each other notes. See below.
- **Clean up:** rename sessions, or delete one or many. If you like, the messages you wrote and files that Claude made go with them. Deleted sessions go to the Recycle Bin or trash, and a session that is open in a terminal is never touched.
- **Settings:** light or dark theme, any colour, the app's icon (six drawings in any colour, or your own picture), text size and font, what opens first, keyboard shortcuts, a short tour of the app, English or Turkish, the language of the spelling check, the size of the message box, sound and notifications, updates.

## Pictures

**Four chats at once, in the dark theme**

![Four chats at once, in the dark theme](docs/en/four.webp)

**What Claude did, step by step, with the changed lines**

![What Claude did, step by step, with the changed lines](docs/en/steps.webp)

**A folder of chats that work together: their roles and their messages**

![A folder of chats that work together: their roles and their messages](docs/en/folder.webp)

| Right-click a chat | Reminders and tasks |
|---|---|
| ![Right-click a chat](docs/en/menu.webp) | ![Reminders and tasks](docs/en/tasks.webp) |

| Settings | The app's icon |
|---|---|
| ![Settings](docs/en/settings.webp) | ![The app's icon](docs/en/icon.webp) |

## Install

You need Claude Code (see above) and Microsoft Edge, Chrome, Brave or Chromium for the window. Windows already has Edge. **Node.js comes with the installer:** if your computer has no Node.js 20.11 or newer, the installer downloads the official one from nodejs.org, checks it, and keeps it inside the app's own folder. Nothing else on your system changes, and no administrator rights are needed.

1. Download this repository: **Code → Download ZIP**, and unzip it.
2. Run the installer:
   - **Windows 10 or 11:** double-click `install.cmd`. If Windows warns about an unknown publisher, that is because the script is not signed; you can read `install.ps1` first.
   - **macOS or Linux:** open a terminal in the folder and run `sh install.sh`.
3. Open **Session Manager** from your desktop or your apps. A short tour shows what is where; you can skip it, turn it off, or open it again from the settings.

You can delete the download afterwards. When a new version is out, the app shows a note: press **Update now** and it downloads, installs and starts again, once no chat is working. Nothing is installed without your click, and if anything goes wrong the old version stays. (From 1.4.1 or older: download again and run the installer once more.) To remove the app, run `uninstall.cmd` or `sh uninstall.sh`; your sessions stay.

The app was made on Windows. On macOS and Linux it is tested automatically, but has seen little use by people yet: please open an issue if something is off.

## Chats that work together

Put the chats of one project into a folder, such as a coordinator, a researcher and a writer, or a backend and a frontend. On the folder page, give each one a short **role**. Then give the coordinator a job as usual. To connect just two chats, open one and press **Link**.

- **Message:** a chat asks another one for something. That chat runs, and its answer goes back by itself. If several were asked, their answers come back together.
- **Note:** a chat leaves a short note on what it finished or decided. It starts nobody; the others read it at the start of their next turn. For each chat you choose whether it reports when work is done, only when asked, or never.
- **You stay in charge:** a message from another chat is not treated as your order, and each chat keeps its own permission. When one asks to edit a file, you can allow file edits for all chats until that job ends. After 10 automatic messages in one job (you can change this) the app stops and asks. **Stop all** ends everything.
- Chats that work in the same project folder take turns, so they do not overwrite each other. For work that changes no files, such as research, you can let them run at the same time.
- A chat that is open in a terminal gets its message once you close it there. Messages are only passed on while the app or its background part runs.

Your own instructions in a chat or in `CLAUDE.md` come before all of this.

## What only the terminal can do

- Commands that open a menu: `/config`, `/resume`, `/mcp`, `/permissions`, `/agents`, `/login` and the like.
- Picking files with `@`, going back with Esc Esc.
- Writing to a session that is open in a terminal. Close it there first.
- Waiting for work that Claude leaves running in the background. Here, each message ends with its reply.

## Good to know

- **Permissions:** chats run in Claude Code's **Auto** mode unless you choose otherwise: Claude does routine work without asking, and stops or asks you when something looks risky. It can be wrong. For important files choose **Ask for every action**. There is no "skip all permissions" mode. If your account or version has no Auto mode, the app tells you.
- **"Do not ask for file edits until this job ends"** covers ordinary files inside the project. Commands, hidden files such as `.git` or `.env`, and anything outside the project are still asked about.
- **Usage:** messages go through your own Claude Code and count towards your plan. Long sessions use more per message.
- **Deleting** moves the transcript, its folder, its file history and its uploads. Two things stay unless you choose otherwise when deleting: the prompts you typed, in `~/.claude/history.jsonl`, and the files Claude made in that chat, which you tick one by one. Files that were there before, and files made by commands, are never listed. A copy of the session on claude.ai is not affected.
- **Reminders and tasks** also work while the app is closed: one entry in your system's scheduler holds the next time and starts the app's background part. If the computer was off, you are reminded when it is on again; a task that is more than a few minutes late asks you first. A task uses your plan like any message, with the permission you choose for it.
- **Thinking:** Claude Code saves most thoughts without their text. Those only say "Thought".
- **Added files:** a browser does not say where a dropped file lies. The app looks for it by name, size and date in the open Explorer windows, the project folder, the desktop, downloads, documents and pictures. If it cannot be sure, it keeps a copy in its own folder and gives Claude that path; the copy is deleted along with the chat.
- **The spelling check and the permission for notifications** are kept in the app's own browser profile; a change takes effect when you close the app and open it again. On macOS the system may decide the language of the check.
- **Automatic messages** between chats use your plan too. Set their limit on the folder page.
- It reads files whose format Claude Code does not document. A Claude Code update can break something; please open an issue.

## Privacy and security

The app has no server on the internet, no analytics and no account. When it opens (and twice a day while open) it reads the newest version number from GitHub; you can turn that off in the settings. It downloads an update only when you press the button. A small Node.js process listens on `127.0.0.1` only, makes a new random key on every start, refuses requests without it or from other sites, and exits a few seconds after you close the window, or once the chats that are still working are done. It can only do a fixed list of things: list, read, rename, recycle, chat, show folder names for a new chat, pass messages between linked chats, set its timer, and open the terminal, a folder, an artifact on claude.ai or a new e-mail to us. Nothing you read here leaves your computer, except the messages, and the files added to them, that you send to Claude.

## Development

```
npm start    # run from the folder
npm test     # end-to-end tests in a headless Edge or Chrome, about two minutes (needs Node.js 22)
```

The tests use made-up sessions and a stand-in for Claude Code, so they need no account and never touch your sessions. GitHub runs them on Windows, macOS and Linux. There are no npm dependencies; `public/lib` holds copies of [marked](https://github.com/markedjs/marked) 12.0.2 (MIT) and [DOMPurify](https://github.com/cure53/DOMPurify) 3.5.0 (Apache-2.0 or MPL-2.0).

`CLAUDE_CONFIG_DIR` is respected.

## Türkçe

**Claude Code için Oturum Yöneticisi**, [Claude Code](https://claude.com/claude-code) oturumlarını listeleyen küçük bir masaüstü uygulamasıdır (Windows, macOS, Linux). Arayüzü Türkçe ve İngilizcedir.

![Yan yana iki uydurma sohbet, biri izin bekliyor](docs/tr/main.webp)

- Oturumlarını başlığında ve içinde arayarak bulur, okur, sürdürür, yeniden adlandırır, silersin. Silinenler Geri Dönüşüm Kutusu'na gider.
- Claude çalışırken de yazarsın; dosya ve resimleri sohbete sürüklersin.
- Birkaç sohbeti yan yana açarsın. İzin bekleyen sohbet ses ve bildirimle en üste çıkar.
- Oturumları klasörlere ayırırsın. Aynı klasördeki sohbetler birbirinden iş isteyebilir.
- Hatırlatıcı kurar, Claude'a zamanlanmış görev verirsin.
- Temayı, rengi, yazıyı ve uygulamanın simgesini değiştirirsin.

**Kurulum:** Kurulu ve giriş yapılmış [Claude Code](https://code.claude.com/docs/en/setup) ile Edge, Chrome, Brave ya da Chromium gerekir. **Code → Download ZIP** ile indir ve zip'ten çıkar. Windows'ta `install.cmd` dosyasına çift tıkla; macOS ve Linux'ta klasörde `sh install.sh` çalıştır. Node.js yoksa kurulum onu da getirir.

**[Bütün özellikler, görseller ve ayrıntılar: Türkçe sayfa →](README.tr.md)**

## License

[MIT](LICENSE). This is an independent project, not made or endorsed by Anthropic.
