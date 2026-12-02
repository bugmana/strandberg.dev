const STORAGE_KEY = 'strandberg_world_progress_v1';

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const data = JSON.parse(raw);
    return typeof data === 'object' && data !== null ? data : null;
  } catch {
    return null;
  }
}

export function saveProgress({ level, xp, zones, npcs }) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ level, xp, zones, npcs })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
