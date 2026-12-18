# Codie Game Buddy User Guide

Let Codie keep you company while you play. It watches your current game, offers a brief comment, tip, or word of encouragement, and can use recent game images when you ask it a question.

This guide covers **0.1.21**, updated on **2026-11-21**. Older installers may behave differently; follow the controls available in your installed version. Screenshots show the English interface. Adventure Demo is a fictional example, not a detected running game.

Other languages: [简体中文](codie-game-buddy-user-guide.zh-CN.md) · [日本語](codie-game-buddy-user-guide.ja.md)

**Automatic saving:** switches and language choices save immediately. Text, numbers, and character descriptions save about 350 ms after typing stops. The footer shows progress and offers Retry saving on failure. Closing Settings or quitting first flushes pending edits; if saving still fails, keep editing or confirm that you want to discard the unsaved changes.

## Contents

- [1. Before you start](#1-before-you-start)
- [2. Install and launch](#2-install-and-launch)
- [3. First-time setup](#3-first-time-setup)
- [4. Everyday use](#4-everyday-use)
- [5. Games and characters](#5-games-and-characters)
- [6. Commentary and advanced options](#6-commentary-and-advanced-options)
- [7. Understand the status](#7-understand-the-status)
- [8. Background information and guide tips](#8-background-information-and-guide-tips)
- [9. How images and data are used](#9-how-images-and-data-are-used)
- [10. Update and uninstall](#10-update-and-uninstall)
- [11. Troubleshooting](#11-troubleshooting)

## 1. Before you start

| Item | Requirement |
|---|---|
| Computer | Windows 10 or 11, 64-bit |
| Codie | Firmware 1.6.0 or later, signed in and able to hold a normal conversation |
| Network | Computer and Codie on the same local network, able to reach each other; background searches, guide lookups, and cloud image processing also need their respective network connections |
| Game display mode | Borderless window or windowed mode recommended; exclusive full-screen capture may be black |
| Installer | `CodieGameBuddySetup-<version>.exe` |

The installer includes the runtime. You do not need to install Node.js, Claude Code, or Codex. Your computer, Game Buddy, and Codie must remain running.

## 2. Install and launch

1. Run the Game Buddy installer and complete installation.
2. Open **Codie Game Buddy** from the desktop or Start menu.
3. On first launch, Settings opens automatically. After setup, the app may start directly in the system tray at the bottom right of the taskbar.
4. If Windows asks about network access, allow the app to communicate on your trusted local network.

If Windows displays a security warning, first verify that the installer came from a trusted source. The current installer is not code-signed.

**Open Settings:** double-click the Game Buddy tray icon, or right-click it and choose **Settings…**. You may need to expand the taskbar's **^** area to find it.

**Close or quit:** closing Settings leaves the app running in the tray. Choose **Quit** from the tray menu to exit completely. The app does not start with Windows by default.

## 3. First-time setup

### 3.1 Pair Codie

1. Make sure Codie is switched on and on the same local network as your computer.
2. In Settings, find **Codie device** and click **Scan for devices**.
3. Find your device by its **IP address**, then click **Pair** beside it. The scan list shows IP addresses only, without device names, serial numbers, or pairing status labels.
4. Enter the **6-digit code** shown on Codie's screen and click **Pair**.
5. Confirm that the interface reports Codie is ready.

Even if you have already paired this computer through the Claude Code or Codex plugin, pair it inside Game Buddy as well to authorize this app to use the device.

If the code has expired, has already been used, or is incorrect, click **Pair** again to request a new one. Update Codie if its firmware is too old. If the device is not signed in, sign in on Codie before trying again.

### 3.2 Add a game

**Choose a game window (recommended):**

1. Start your game in windowed or borderless mode.
2. Click **Choose game window** under **Games**. Each capturable window has its own thumbnail, including multiple windows from one program.
3. Select the window and check the fresh capture. If it is black, restore the window or change its display mode and try again.
4. Enter the game's official name, then click **Add this window**. The entry saves automatically.

You can also click **Bind current window in 5s**, switch to your game within five seconds, and confirm the preview when Settings returns. **Cancel** stops the countdown. Nothing is added until you confirm. Preview images stay on this computer.

New bindings match the exact window title and, when readable, the full executable path. Select the window again if its title changes. Close duplicate windows with identical titles before binding; ambiguous matches pause automatic capture. Windows without readable executable paths can also be selected.

**Choose a running program (legacy matching):**

1. Start your game.
2. In Settings, find **Games** and click **Refresh**.
3. Select the game from the list and click **Add**.
4. Check that its switch is on, wait for automatic saving to finish.

**Add it manually:**

1. Expand **Advanced options**.
2. Under **Add a game by its program file**, enter the executable name, such as `Hades.exe`, and the game's name.
3. Click **Add**; the entry saves automatically.

You can find the executable name in Task Manager's **Details** tab. Use the process that actually displays the game, rather than a launcher that only starts it. Use the game's official name where possible to help background and guide searches.

### 3.3 Check that it works

1. Bring an added game to the foreground.
2. Make sure **Let Codie comment on my games** is enabled.
3. Press **Ctrl+Alt+G** and look for the Windows notification acknowledging the request.
4. Wait for Codie to generate and speak a response. Initial preparation or a slow network may take longer.

A spoken response related to the screen confirms the basic setup. If nothing happens, check the status and **Last error** at the top of Settings, then use section 11.

## 4. Everyday use

### 4.1 Automatic commentary

In normal mode, Game Buddy requests a comment when:

- Commentary is enabled.
- The foreground program matches an enabled entry in your game list.
- The commentary interval has elapsed and the scene has changed enough. The first observation does not need a previous scene change.
- Codie can accept the request.

By default, it checks for scene changes every **3 seconds** and waits at least **60 seconds** between automatic comments. This is not a promise to speak once a minute: Codie may stay quiet when the scene is unchanged, the device is busy, or there is nothing useful to add.

Switching to a program that is not enabled pauses automatic commentary. Switching back resumes the checks. For a quiet break, turn off **Commentary** in the tray menu.

### 4.2 Ask for a comment with the hotkey

The default hotkey is **Ctrl+Alt+G**. It is an explicit request to capture the current foreground window, regardless of the automatic commentary switch, game list, scene-change threshold, or commentary interval.

- Windows acknowledges the request with a notification.
- If another comment is still being handled, the request waits and captures a fresh image when its turn arrives.
- Repeated key presses while it is waiting do not add more requests.
- Switching foreground windows while it waits cancels the request. Return to the intended window and press again.
- A hotkey request may interrupt a conversation. Whether Codie accepts it still depends on the device's current state.

### 4.3 Talk to Codie while you play

When commentary is enabled and an enabled game is in front, Game Buddy also supplies recent game images for your voice conversations. You can ask, for example:

- “What should I pay attention to right now?”
- “What just happened on screen?”
- “Do you see any clues here?”

Image refreshes target an interval of about **1 second**. Capture and network delays can make it longer; this is not guaranteed live synchronization. When you switch away, disable commentary, or quit, the app requests removal of the game context. If Codie cannot be reached, the old context expires after approximately **20 seconds** without a refresh.

### 4.4 Chatty mode

With **Chatty mode** enabled, Codie tries to observe and speak again soon after a completed spoken comment, without waiting for the normal scene-change condition or commentary interval.

It still gives way to your conversations with Codie. Empty responses, failed requests, or a busy device can introduce pauses, so this is not continuous speech without gaps. Each comment normally involves cloud image processing and uses more requests than normal mode.

## 5. Games and characters

![Game controls: enable a game, choose its type, and optionally provide a guide wiki](images/current-game-management.en.png)

### 5.1 Enable, disable, or remove a game

The switch beside each game controls automatic commentary for it. Turn it off to keep the configuration for later, or click **Remove** to delete the entry. Changes save automatically.

Games added with **Choose game window** can share one executable and stay enabled together if their window titles differ. A browser tab change that changes the title pauses matching; select the game window again to update the binding. Entries added with the running-program dropdown or manually still match by executable, with one active entry per program. Disable those entries or commentary when leaving the game page.

### 5.2 Type and guide wiki

**Type** offers Automatic, Action, Strategy, Role-playing, Shooter, MOBA, Card, and Other. Automatic uses the retrieved game background to infer a genre. Choose a type yourself if the result is wrong.

Leave **Guide wiki address** blank to let the app search. If it cannot find a wiki, enter an HTTPS page address from the game's guide wiki and save. Providing an address does not guarantee that the site is supported or reachable.

### 5.3 Character

Expand **Character** under a game and describe how Codie should accompany you. For example:

> Be a relaxed, friendly adventure companion. Point out new clues, briefly celebrate victories, avoid repeated praise, and do not reveal future story events.

Keep the description within **600 characters** if possible. Longer descriptions show a warning but can still be saved, up to a hard limit of **4,000 characters**. Leave it blank to use Codie's usual character style.

The description applies to commentary for that game and voice replies while the game's context is active. It directs expression and personality; it does not select a different audio voice, and the model may not follow every instruction perfectly.

![Example character description for an encouraging adventure companion](images/current-character.en.png)

## 6. Commentary and advanced options

Changes in Settings save and take effect automatically. **Commentary** and **Chatty mode** toggles in the tray menu take effect immediately.

### 6.1 Commentary options

| Setting | Default | Purpose |
|---|---|---|
| Let Codie comment on my games | On | Controls automatic commentary and game context for voice conversations; does not disable the hotkey |
| Chatty mode | Off | Requests more frequent consecutive comments without requiring scene changes |
| Fast commentary | On | Skips the separate number-reading request; focuses on actions and broad trends rather than exact resource amounts |
| Guide tips | On | Tries to offer short tips based on wiki material and names recognized on screen |
| Language | Follow Windows | Selects the interface, commentary, and lookup language; English, Simplified Chinese, and Japanese can also be selected explicitly |

**Fast commentary and Read the numbers first:**

When Fast commentary is on, the per-game **Read the numbers first** option is skipped. Turn Fast commentary off to let each game's setting decide whether resource amounts are read before a remark. Number reading defaults on for Strategy games and off for other types; you can override it.

Reading numbers adds a model request and usually increases response time and usage. It can help when discussing food, wood, gold, or similar resource counters, but recognition is not guaranteed to be correct.

![Commentary options, including Chatty mode, Fast commentary, Guide tips, and Language](images/current-commentary.en.png)

### 6.2 Advanced options

| Setting | Default | Range and behavior |
|---|---|---|
| Don't interrupt me while I'm talking to Codie | On | Automatic commentary tries to leave ongoing conversations alone; Chatty mode always gives way |
| Screen-change check interval | 3 seconds | 1–30 seconds; changes local scene detection, not the independent game-context refresh interval |
| Minimum interval between comments | 60 seconds | 15–600 seconds; increase it for fewer remarks; Chatty mode behaves differently |
| Scene change needed | 12 | 1–64; higher requires a larger visual change; this is not a percentage |
| Hotkey | Ctrl+Alt+G | Choose another combination if needed; automatic saving reports if another program is using it |
| Add a game by its program file | — | Add an executable name and game name manually |

Start with the defaults. For a quieter companion, increase the commentary interval first. Try Chatty mode if you want more conversation.

## 7. Understand the status

The tray icon's shape and corner dot convey different information: current activity and device connection. Older versions used a simple colored square.

| Indicator | Meaning |
|---|---|
| Controller with sound waves | Capturing, analyzing, generating, or playing commentary |
| Resting moon | Paused, waiting for a game, waiting for a scene change, or waiting for the commentary interval |
| Green corner dot | Device ready; does not mean speech is currently playing |
| Yellow corner dot | Pairing or authorization needs attention |
| Gray corner dot | Connecting or device offline |

Hover over the tray icon or check the top of Settings for details such as capturing, analyzing, generating or playing, waiting for the next comment, or waiting for a scene change.

**Generating or playing** covers both generation and device playback. It does not confirm that audio has started. **Last error** retains the latest failure message to help with troubleshooting.

The tray menu also provides **Settings…**, **Check for updates**, and **Quit**.

## 8. Background information and guide tips

### 8.1 Game background

The app uses the game's name to look up brief background information about its world, story, and characters, then caches it on your computer. Simplified Chinese searches prefer Moegirlpedia with Wikipedia as a fallback; English and Japanese settings currently use English Wikipedia.

Lookups run asynchronously, so material may not be ready immediately after you add a game. An accurate game name improves the match. The model is instructed to avoid spoilers and unsupported claims, but can still misread or misunderstand information.

### 8.2 Guide tips

Chinese lookups normally seek a bilibili BWIKI; English and Japanese lookups seek Fandom or wiki.gg. The app tries to recognize names such as bosses, units, or cards on screen, retrieve the relevant pages, and offer a brief tip.

This generally requires Guide tips to be enabled, a usable wiki to be found, its material to be ready, and a name on screen to be recognized. Ordinary commentary can continue when those conditions are not met.

Windows needs text-recognition support for the relevant language. If it is missing, add the language and its OCR component through Windows language settings. Unreachable sites or unsupported page layouts can also prevent lookups.

## 9. How images and data are used

| Data or action | How it is used |
|---|---|
| Scene-change detection | Calculated locally; each check does not itself upload an image |
| Screenshot for a comment | Sent to Codie for processing by the device and its model service |
| Image context for voice conversations | Independently refreshed while commentary is enabled and an enabled game is in front; images may be sent even when no automatic comment is being spoken |
| Hotkey screenshot | May capture the current foreground window even if it is not in the game list; check its contents before pressing |
| Background search | Sends the game name and related query information to the relevant encyclopedia; results are cached locally |
| OCR and article lookup | Text recognition runs locally; matched article or page names may be sent to external sites for lookups |
| Automatic commentary records | Commentary requests do not write to the device's chat history, memory, or diary; the app temporarily holds recent remarks to reduce repetition and clears them on exit |
| Voice conversations you initiate | Follow Codie's own conversation flow, rather than the automatic commentary request's no-retention setting |

Turning off commentary stops ongoing game-context refreshes. The hotkey can still request a screenshot. To stop using the app completely, choose Quit from the tray.

Communication between the computer and Codie uses unencrypted HTTP / WebSocket on the local network. Use a trusted network and consider whether the game or hotkey target contains private information.

## 10. Update and uninstall

### 10.1 Update

The installed app normally checks for updates about 15 seconds after launch and every 6 hours thereafter. You can also choose **Check for updates** from the tray menu.

After a new version downloads, choose **Restart to update…** to install it. If sign-in is required, open the update sign-in window and use an account with download access. Updates depend on network access and the availability of the update feed.

You can also run a newer installer over the existing installation, usually without uninstalling first. An app launched from source may not have automatic updates configured; use the installed build to check update behavior.

### 10.2 Uninstall and retained settings

Open Windows **Settings → Apps → Installed apps**, find **Codie Game Buddy**, and uninstall it. Settings may remain for a later installation.

The default settings folder is `%APPDATA%\codie-game-buddy`. Pairing information is shared in `.codie` under your user directory. Claude Code / Codex plugins and other Codie apps may depend on it, so do not delete the entire shared folder just to reset Game Buddy.

## 11. Troubleshooting

| Problem | What to check |
|---|---|
| No window appears after launch | Find the tray icon and double-click it or choose Settings…; launching again also opens the existing instance's Settings |
| Scan cannot find Codie | Check device power, local connectivity, firewall rules, guest Wi-Fi restrictions, and router AP isolation |
| Firmware too old or device not signed in | Update Codie to 1.6.0 or later, sign in on the device, and pair again |
| Paired but offline | Check the device and network; pair again inside Game Buddy if necessary |
| Game missing from the dropdown | Start it and refresh; if still missing, manually add the actual game process's `.exe` name |
| No automatic commentary | Check the main switch, game switch, saved settings, foreground window, interval, and scene-change conditions; read the status and Last error |
| Waiting for a scene change | The current change is below the threshold; continue playing or request a comment with the hotkey |
| Capture fails or the image is black | Use borderless window or windowed mode; make sure the target is not minimized or protected content |
| Hotkey does nothing | Choose another combination and save; check for a conflict or cancellation after switching windows |
| Hotkey acknowledged, but no immediate speech | The notification confirms receipt only; the request may be waiting for an earlier turn, generation, or the device |
| Number reading is enabled but does not run | Turn Fast commentary off to allow the separate number-reading request |
| No guide tips | Check the switch, wiki source, network, and OCR support; a recognizable matching name needs to be visible |
| The answer lags behind the game | Capture, upload, generation, and playback all take time; this is not suitable for frame-by-frame tactical instructions |
| Repeated or inaccurate remarks | Adjust the interval, game name, type, and character description; avoiding repetition relies on the model and is not guaranteed |
| Commentary continues after closing Settings | Closing Settings does not quit; turn off Commentary in the tray or choose Quit |
| Update check fails | Use the installed app, check access to the update feed, and complete any required sign-in |
