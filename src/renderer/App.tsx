import { type FormEvent, useEffect, useState } from 'react';
import type { ClosePcApi } from '../shared/api';
import { type AppSettings, DEFAULT_SETTINGS } from '../shared/settings';

declare global {
  interface Window {
    closePc?: ClosePcApi;
  }
}

function ShutdownIcon() {
  return (
    <svg className="button-icon" width="18" height="18" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 5v11" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path
        d="M10.2 9.4a10 10 0 1 0 11.6 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  if (minutes <= 0) {
    return `${seconds} 秒`;
  }

  return `${minutes} 分 ${seconds.toString().padStart(2, '0')} 秒`;
}

export function App() {
  const [kind, setKind] = useState<'settings' | 'reminder'>('settings');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [autoShutdownSecondsLeft, setAutoShutdownSecondsLeft] = useState(DEFAULT_SETTINGS.autoShutdownMinutes * 60);
  const api = window.closePc;

  useEffect(() => {
    if (!api) {
      setStatus('启动失败：桌面桥接未加载，请重新安装最新版。');
      return;
    }

    void Promise.all([api.getWindowKind(), api.getSettings()])
      .then(([windowKind, loadedSettings]) => {
        setKind(windowKind);
        setSettings(loadedSettings);
      })
      .catch(() => {
        setStatus('读取设置失败，已使用默认值');
      });
  }, [api]);

  useEffect(() => {
    if (kind !== 'reminder') {
      return;
    }

    const totalSeconds = settings.autoShutdownMinutes * 60;
    setAutoShutdownSecondsLeft(totalSeconds);

    const timer = window.setInterval(() => {
      setAutoShutdownSecondsLeft((secondsLeft) => Math.max(0, secondsLeft - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [kind, settings.autoShutdownMinutes]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setStatus('正在保存...');

    try {
      if (!api) {
        setStatus('启动失败：桌面桥接未加载，请重新安装最新版。');
        return;
      }

      const saved = await api.saveSettings(settings);
      setSettings(saved);
      setStatus('已保存');
    } catch {
      setStatus('保存失败，请稍后重试');
    } finally {
      setIsBusy(false);
    }
  }

  if (kind === 'reminder') {
    return (
      <main className="shell reminder">
        <h1>该关闭电脑了</h1>
        <p>已经到达你设置的关机提醒时间。只有点击“立即关机”才会执行系统关机。</p>
        <p className="countdown">未确认关闭或延后，将在 {formatCountdown(autoShutdownSecondsLeft)} 后自动关机。</p>
        <div className="actions">
          <button className="primary" type="button" onClick={() => void api?.shutdownNow()}>
            <ShutdownIcon />
            立即关机
          </button>
          <button type="button" onClick={() => void api?.snooze()}>
            延后 {settings.snoozeMinutes} 分钟
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <h1>关机提醒设置</h1>
      {!api ? (
        <p className="error">{status || '启动失败：桌面桥接未加载。'}</p>
      ) : null}
      <form onSubmit={(event) => void save(event)}>
        <label>
          <span>每天提醒时间</span>
          <input
            type="time"
            value={settings.dailyTime}
            onChange={(event) => setSettings({ ...settings, dailyTime: event.currentTarget.value })}
            required
          />
        </label>
        <label>
          <span>延后分钟数</span>
          <input
            type="number"
            min="1"
            max="60"
            value={settings.snoozeMinutes}
            onChange={(event) => setSettings({ ...settings, snoozeMinutes: Number(event.currentTarget.value) })}
            required
          />
        </label>
        <label>
          <span>自动关机等待分钟数</span>
          <input
            type="number"
            min="1"
            max="120"
            value={settings.autoShutdownMinutes}
            onChange={(event) =>
              setSettings({ ...settings, autoShutdownMinutes: Number(event.currentTarget.value) })
            }
            required
          />
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={settings.autoStart}
            onChange={(event) => setSettings({ ...settings, autoStart: event.currentTarget.checked })}
          />
          <span>开机自启</span>
        </label>
        <button className="primary" type="submit" disabled={isBusy}>
          {isBusy ? '保存中...' : '保存设置'}
        </button>
        <p className="status">{status || `当前每天 ${settings.dailyTime} 提醒`}</p>
      </form>
    </main>
  );
}
