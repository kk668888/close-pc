# Shutdown Reminder Design

## Background

Build a Windows 11 Home system tray application that reminds the user to shut down the PC at a configured daily time. The app must not shut down automatically at the scheduled time. It only shuts down after the user explicitly clicks the shutdown action in the reminder dialog.

The selected implementation approach is Electron + TypeScript, because it provides a familiar desktop application shape for Windows: tray icon, settings window, modal reminder window, local persistence, optional auto-start, and future UI extensibility.

## Goals

- Run as a Windows tray application.
- Let the user configure a daily reminder time, such as `23:30`.
- Show a reminder window when the configured time is reached.
- Provide two reminder actions:
  - Shut down now.
  - Delay for 5 minutes.
- Treat closing or cancelling the reminder as a delay, then show the reminder again after 5 minutes.
- Execute Windows shutdown only after the user clicks the explicit shutdown button.
- Recover safely from invalid or missing local configuration.

## Non-Goals

- No forced shutdown at the scheduled time.
- No remote control or network service.
- No multi-user synchronization.
- No complex calendar schedule in the first version.
- No IE11 support requirement.

## Architecture

```text
Electron app startup
  -> create tray icon and tray menu
  -> load settings from local JSON
  -> start ReminderScheduler
  -> when reminder is due
      -> open ReminderWindow
      -> user clicks "Shut down now"
          -> ShutdownService runs "shutdown /s /t 0"
      -> user clicks "Delay 5 minutes" or closes the window
          -> ReminderScheduler schedules next reminder after 5 minutes
```

## Main Modules

### Main Process

The Electron main process owns platform integration:

- App lifecycle.
- Tray icon and context menu.
- Creation of reminder and settings windows.
- IPC handlers.
- Shutdown command execution.
- Auto-start configuration, if enabled later in the implementation.

### ReminderScheduler

`ReminderScheduler` is a pure TypeScript module. It receives the current time through an injected clock so it can be tested without waiting in real time.

Responsibilities:

- Parse and validate the configured daily time.
- Calculate the next reminder timestamp.
- Trigger a reminder when the due time arrives.
- Schedule the next retry after the user delays or closes the reminder.
- Recalculate after configuration changes.

### SettingsStore

`SettingsStore` persists user settings in a JSON file under Electron's user data directory.

Initial settings:

```json
{
  "dailyTime": "23:00",
  "snoozeMinutes": 5,
  "autoStart": false
}
```

If the settings file is missing, unreadable, or invalid, the app falls back to these defaults and keeps running.

### ReminderWindow

The reminder window is a focused dialog shown when the reminder is due.

Actions:

- `Shut down now`: asks the main process to run the shutdown command.
- `Delay 5 minutes`: closes the reminder and schedules another reminder.
- Window close button: same behavior as delay.

### SettingsWindow

The settings window is opened from the tray menu. It allows the user to set the daily reminder time. The first version should keep the UI narrow and practical:

- Time input.
- Save button.
- Current effective settings display.

## Data Flow

```text
SettingsWindow
  -> save settings through IPC
  -> SettingsStore writes JSON
  -> ReminderScheduler recalculates next due time

ReminderScheduler
  -> main process opens ReminderWindow
  -> ReminderWindow sends user action through IPC
  -> main process either calls ShutdownService or schedules snooze
```

## Error Handling

- Invalid `dailyTime` falls back to `23:00`.
- Invalid `snoozeMinutes` falls back to `5`.
- Settings read/write failures are surfaced in the settings window and logged in the main process.
- Shutdown command failures are displayed in the reminder window or a native message box.
- Closing the reminder window is never treated as consent to shut down.

## Testing Strategy

Use TypeScript unit tests for business logic first.

Core test cases:

- Calculates today's reminder when the configured time is still ahead.
- Calculates tomorrow's reminder when today's configured time has passed.
- Falls back to default settings when config values are invalid.
- Schedules a 5-minute retry after delay.
- Treats reminder window close as delay.
- Builds the shutdown command without executing it in tests.

Electron integration can be verified manually after the core logic passes:

- Launch app.
- Confirm tray icon appears.
- Set a near-future reminder time.
- Confirm reminder window appears.
- Click delay and confirm it reappears after 5 minutes.
- Click shutdown only in a controlled manual test, or verify the command path with a stub during development.

## Implementation Notes

- Use `electron`, `typescript`, `vite`, and a small renderer framework only if needed. Plain React + Vite is acceptable for the two windows.
- Keep scheduler and settings logic framework-independent.
- Use dependency injection for clock and command execution to keep tests safe.
- Use `child_process.execFile` or `spawn` with fixed arguments for the Windows shutdown command, avoiding shell string interpolation.
- Default to modern Windows browser runtime assumptions provided by Electron. No IE11 compatibility work is needed.

