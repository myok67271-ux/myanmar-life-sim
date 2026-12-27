
=== မြန်မာ ဘဝစီးပွား ဂိမ်း — အဆင့် (၃) မှတ်စု (src/systems/gameSettings.js) ===

const SETTINGS_STORAGE_KEY = 'myanmar_life_sim_settings_v1';

export const DEFAULT_GAME_SETTINGS = {
  language: 'my',
  uiDensity: 'normal', // 'compact' | 'normal'
  reducedMotion: false,
  showStarterTips: true,
  toastMode: 'important', // 'important' | 'all' | 'off'
  autoSyncOnReconnect: true,
  audioMuted: false,
  sfxVolume: 0.55,
  ambientVolume: 0.18
};

export function loadGameSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    return { ...DEFAULT_GAME_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveGameSettings(nextSettings) {
  const merged = { ...DEFAULT_GAME_SETTINGS, ...nextSettings };
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota / private mode errors
  }
  return merged;
}

export function applyGameSettingsToDom(settings, root = document.documentElement) {
  if (!root) return;
  root.dataset.uiDensity = settings.uiDensity || 'normal';
  root.dataset.reducedMotion = settings.reducedMotion ? 'true' : 'false';
}
