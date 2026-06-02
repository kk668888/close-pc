# Shutdown Icon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a unified shutdown icon for the Electron window, tray, Windows package metadata, and the reminder shutdown button.

**Architecture:** Keep one shared icon identity in `src/assets/`. The main process resolves asset paths for Electron runtime and packaging, while the renderer uses an accessible inline React icon for the button.

**Tech Stack:** Electron 42, React 19, TypeScript, Vite, Vitest, electron-builder.

---

## File Structure

- Create `src/assets/shutdown-icon.svg`: source vector icon.
- Create `src/assets/shutdown-icon.ico`: generated Windows icon for app/package metadata.
- Create `src/main/icon-paths.ts`: small main-process helper that resolves the icon path from compiled `dist/main`.
- Create `src/main/icon-paths.test.ts`: verifies the helper resolves to `dist/assets/shutdown-icon.ico`.
- Modify `package.json`: add `build:assets` so `src/assets` is copied to `dist/assets` before main/renderer build output is used.
- Modify `src/main/main.ts`: use the shared asset for tray and window icon.
- Modify `src/renderer/App.tsx`: add the button icon component and place it inside the primary shutdown button.
- Modify `src/renderer/styles.css`: align icon and text in buttons.
- Modify `package.json`: set `build.win.icon` to `src/assets/shutdown-icon.ico`.

### Task 1: Main Icon Path Helper

- [x] **Step 1: Write failing test**

Create `src/main/icon-paths.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getAppIconPath } from './icon-paths';

describe('getAppIconPath', () => {
  it('resolves the packaged Windows icon from the compiled main directory', () => {
    const iconPath = getAppIconPath('E:\\Project\\app\\dist\\main');

    expect(iconPath.replace(/\\/g, '/')).toBe('E:/Project/app/dist/assets/shutdown-icon.ico');
  });
});
```

- [x] **Step 2: Run test to verify it fails**

Run: `npm test -- src/main/icon-paths.test.ts`

Expected: FAIL because `src/main/icon-paths.ts` does not exist.

- [ ] **Step 3: Implement helper**

Create `src/main/icon-paths.ts`:

```ts
import { join } from 'node:path';

export function getAppIconPath(mainDir: string): string {
  return join(mainDir, '../assets/shutdown-icon.ico');
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- src/main/icon-paths.test.ts`

Expected: PASS.

### Task 2: Icon Assets and Main Process Wiring

- [ ] **Step 1: Add icon assets**

Create `src/assets/shutdown-icon.svg` with the blue rounded square and white power mark. Generate `src/assets/shutdown-icon.ico` from the same shape.

- [ ] **Step 2: Wire Electron runtime**

Modify `src/main/main.ts`:

```ts
import { getAppIconPath } from './icon-paths.js';
```

Use `nativeImage.createFromPath(getAppIconPath(__dirname))` for tray icon fallback and set `icon: getAppIconPath(__dirname)` in `BrowserWindow`.

- [ ] **Step 3: Wire packaging**

Modify `package.json`:

```json
"win": {
  "icon": "src/assets/shutdown-icon.ico",
  "target": ["nsis", "portable"]
}
```

- [ ] **Step 4: Verify build copies assets**

Run: `npm run build`

Expected: PASS and `dist/assets/shutdown-icon.ico` exists.

### Task 3: Reminder Button Icon

- [ ] **Step 1: Add renderer icon component**

Modify `src/renderer/App.tsx` with:

```tsx
function ShutdownIcon() {
  return (
    <svg className="button-icon" width="18" height="18" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 5v11" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M10.2 9.4a10 10 0 1 0 11.6 0" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}
```

Use it inside the reminder primary button before `立即关机`.

- [ ] **Step 2: Add CSS alignment**

Modify `src/renderer/styles.css`:

```css
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.button-icon {
  flex: 0 0 auto;
}
```

- [ ] **Step 3: Verify renderer build**

Run: `npm run typecheck`

Expected: PASS.

### Task 4: Final Verification

- [ ] **Step 1: Run unit tests**

Run: `npm test`

Expected: all tests PASS.

- [ ] **Step 2: Run production build**

Run: `npm run build`

Expected: build PASS, `dist/assets/shutdown-icon.svg` and `dist/assets/shutdown-icon.ico` exist.

## Self-Review

- Spec coverage: asset, tray, window, package, and button requirements all map to tasks.
- Placeholder scan: no TODO/TBD placeholders.
- Type consistency: `getAppIconPath(mainDir: string): string` is used consistently.
