export interface LoginItemSettings {
  openAtLogin: boolean;
  openAsHidden: boolean;
}

export type SetLoginItemSettings = (settings: LoginItemSettings) => void;

export function createLoginItemSettings(autoStart: boolean): LoginItemSettings {
  return {
    openAtLogin: autoStart,
    openAsHidden: false
  };
}

export function applyAutoStart(autoStart: boolean, setLoginItemSettings: SetLoginItemSettings): void {
  setLoginItemSettings(createLoginItemSettings(autoStart));
}
