// ============================================================
// SCENE STATE MANAGER – Keeps 3D scene in sync with chat
// ============================================================

const SCENE_STATE = {
  objectType: 'box',
  color: '#f43f5e',
  mass: 1,
  gravity: 9.8,
  position: [0, 1, 0],
  isAnimating: false,
  scale: 1
};

let sceneUpdateCallbacks = [];

export function getSceneState() {
  return { ...SCENE_STATE };
}

export function updateSceneState(updates) {
  Object.assign(SCENE_STATE, updates);
  sceneUpdateCallbacks.forEach(cb => cb(SCENE_STATE));
  syncSceneToBackend(SCENE_STATE);
}

export function subscribeToScene(callback) {
  sceneUpdateCallbacks.push(callback);
  return () => {
    sceneUpdateCallbacks = sceneUpdateCallbacks.filter(cb => cb !== callback);
  };
}

async function syncSceneToBackend(state) {
  try {
    await fetch('https://leo-project.fly.dev/api/scene/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    });
  } catch (e) {
    console.warn('Scene sync failed:', e);
  }
}

export async function loadSceneFromBackend() {
  try {
    const res = await fetch('https://leo-project.fly.dev/api/scene/state');
    if (res.ok) {
      const data = await res.json();
      Object.assign(SCENE_STATE, data);
      sceneUpdateCallbacks.forEach(cb => cb(SCENE_STATE));
    }
  } catch (e) {
    console.warn('Could not load scene state:', e);
  }
}

export function parseSceneCommands(text) {
  const lower = text.toLowerCase();
  const updates = {};

  if (lower.includes('sphere')) updates.objectType = 'sphere';
  else if (lower.includes('cylinder')) updates.objectType = 'cylinder';
  else if (lower.includes('pendulum')) updates.objectType = 'pendulum';
  else if (lower.includes('box') || lower.includes('cube')) updates.objectType = 'box';

  const massMatch = text.match(/mass\s*[=:]\s*(\d+\.?\d*)/i) || text.match(/mass\s+(\d+\.?\d*)/i);
  if (massMatch) updates.mass = parseFloat(massMatch[1]);

  const gravMatch = text.match(/gravity\s*[=:]\s*(\d+\.?\d*)/i) || text.match(/grav\s+(\d+\.?\d*)/i);
  if (gravMatch) updates.gravity = parseFloat(gravMatch[1]);

  if (lower.includes('red')) updates.color = '#ef4444';
  else if (lower.includes('blue')) updates.color = '#3b82f6';
  else if (lower.includes('green')) updates.color = '#22c55e';
  else if (lower.includes('yellow')) updates.color = '#eab308';
  else if (lower.includes('purple')) updates.color = '#a855f7';
  else if (lower.includes('pink')) updates.color = '#ec4899';
  else if (lower.includes('orange')) updates.color = '#f97316';
  else if (lower.includes('white')) updates.color = '#f0f4ff';

  if (lower.includes('animate') || lower.includes('start')) updates.isAnimating = true;
  else if (lower.includes('stop') || lower.includes('pause') || lower.includes('freeze')) {
    updates.isAnimating = false;
  }

  return Object.keys(updates).length ? updates : null;
}