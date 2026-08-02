import { show3DModel } from './three-viewer.js';
import { parseSceneCommands, updateSceneState } from './scene.js';

// ============================================================
// FIREBASE CONFIG
// ============================================================
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile,
  sendPasswordResetEmail
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAp3NlhxMGUJa-eRlDU8LqENV-mt4ZCKZs",
  authDomain: "flutter-ai-playground-dc803.firebaseapp.com",
  projectId: "flutter-ai-playground-dc803",
  storageBucket: "flutter-ai-playground-dc803.firebasestorage.app",
  messagingSenderId: "562571618696",
  appId: "1:562571618696:web:35d3629b5979519867f23d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// ============================================================
// BACKEND URL – CHANGE TO YOUR FLY.IO URL
// ============================================================
const API_BASE = 'https://leo-project.fly.dev'; // <-- UPDATE THIS

// ============================================================
// DOM REFS
// ============================================================
const authScreen = document.getElementById('auth-screen');
const mainApp = document.getElementById('main-app');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginBtn = document.getElementById('login-btn');
const signupEmail = document.getElementById('signup-email');
const signupPassword = document.getElementById('signup-password');
const signupBtn = document.getElementById('signup-btn');
const showSignup = document.getElementById('show-signup');
const showLogin = document.getElementById('show-login');
const authError = document.getElementById('auth-error');

const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');
const settingsPage = document.getElementById('settings-page');
const messagesContainer = document.getElementById('messages');
const chatBody = document.getElementById('chat-body');
const promptInput = document.getElementById('prompt');
const sendBtn = document.getElementById('send-btn');
const newChatBtn = document.getElementById('new-chat');
const historyList = document.getElementById('history-list');
const logoutBtn = document.getElementById('logout-btn');
const logoutModal = document.getElementById('logout-modal');
const logoutCancel = document.getElementById('logout-cancel');
const logoutConfirm = document.getElementById('logout-confirm');

// ============================================================
// STATE
// ============================================================
let currentUser = null;
let idToken = null;
let chatHistory = [];

// ============================================================
// AUTH UI TOGGLES
// ============================================================
showSignup.addEventListener('click', (e) => {
  e.preventDefault();
  loginForm.style.display = 'none';
  signupForm.style.display = 'block';
  authError.classList.add('hidden');
});
showLogin.addEventListener('click', (e) => {
  e.preventDefault();
  signupForm.style.display = 'none';
  loginForm.style.display = 'block';
  authError.classList.add('hidden');
});

// ============================================================
// LOGIN
// ============================================================
loginBtn.addEventListener('click', async () => {
  const email = loginEmail.value.trim();
  const pass = loginPassword.value;
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    authError.classList.add('hidden');
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden');
  }
});

// ============================================================
// SIGNUP
// ============================================================
signupBtn.addEventListener('click', async () => {
  const email = signupEmail.value.trim();
  const pass = signupPassword.value;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(cred.user, { displayName: email.split('@')[0] });
    authError.classList.add('hidden');
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden');
  }
});

// ============================================================
// AUTH STATE CHANGE
// ============================================================
onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    idToken = await user.getIdToken();
    authScreen.style.display = 'none';
    mainApp.style.display = 'flex';
    document.getElementById('sidebar-username').textContent = user.displayName || 'User';
    document.getElementById('sidebar-email').textContent = user.email;
    document.getElementById('avatar-img').src = `https://ui-avatars.com/api/?name=${user.displayName || 'User'}&background=6366F1&color=fff`;
    loadHistory();
  } else {
    currentUser = null;
    idToken = null;
    authScreen.style.display = 'flex';
    mainApp.style.display = 'none';
    loginForm.style.display = 'block';
    signupForm.style.display = 'none';
    loginEmail.value = '';
    loginPassword.value = '';
    signupEmail.value = '';
    signupPassword.value = '';
  }
});

// ============================================================
// LOGOUT
// ============================================================
logoutBtn.addEventListener('click', () => {
  logoutModal.classList.remove('hidden');
});
logoutCancel.addEventListener('click', () => {
  logoutModal.classList.add('hidden');
});
logoutConfirm.addEventListener('click', async () => {
  await signOut(auth);
  logoutModal.classList.add('hidden');
});

// ============================================================
// SIDEBAR
// ============================================================
document.getElementById('hamburger').addEventListener('click', () => {
  sidebar.classList.add('open');
  overlay.classList.remove('hidden');
});
function closeSidebar() {
  sidebar.classList.remove('open');
  overlay.classList.add('hidden');
}
overlay.addEventListener('click', closeSidebar);

// ============================================================
// SETTINGS – MAIN
// ============================================================
function openSettings() {
  settingsPage.classList.remove('hidden');
  document.getElementById('settings-main').style.display = 'block';
  document.getElementById('settings-sub').classList.add('hidden');
}
window.closeSettings = function() {
  settingsPage.classList.add('hidden');
};
document.getElementById('profile-btn').addEventListener('click', () => {
  closeSidebar();
  openSettings();
});

// ============================================================
// SETTINGS – SUB PAGES
// ============================================================
document.querySelectorAll('.setting-item[data-page]').forEach(item => {
  item.addEventListener('click', () => {
    const page = item.dataset.page;
    document.getElementById('settings-main').style.display = 'none';
    document.getElementById('settings-sub').classList.remove('hidden');
    const titles = {
      account: 'Account Settings',
      data: 'Data Management',
      language: 'Language',
      theme: 'Theme'
    };
    document.getElementById('sub-title').textContent = titles[page] || 'Settings';

    let html = '';
    if (page === 'account') {
      html = `
        <div style="margin-bottom:20px;">
          <p style="color:var(--muted);font-size:13px;margin-bottom:16px;">Update your profile information</p>
          <div class="setting-option">
            <span><i class="fas fa-user"></i> Display Name</span>
            <input type="text" id="account-name" value="${currentUser?.displayName || ''}" style="background:rgba(255,255,255,0.06);border:1px solid var(--border);color:var(--text);padding:8px 12px;border-radius:8px;font-size:14px;width:60%;" />
          </div>
          <div class="setting-option">
            <span><i class="fas fa-envelope"></i> Email</span>
            <input type="email" id="account-email" value="${currentUser?.email || ''}" style="background:rgba(255,255,255,0.06);border:1px solid var(--border);color:var(--text);padding:8px 12px;border-radius:8px;font-size:14px;width:60%;" disabled />
          </div>
          <div class="setting-option">
            <span><i class="fas fa-lock"></i> Password</span>
            <button id="change-password-btn" style="background:var(--accent);color:#fff;border:none;padding:6px 16px;border-radius:8px;cursor:pointer;">Change Password</button>
          </div>
          <div class="setting-option">
            <span><i class="fas fa-key"></i> Reset Password</span>
            <button id="reset-password-btn" style="background:var(--bg-glass);color:var(--text);border:1px solid var(--border);padding:6px 16px;border-radius:8px;cursor:pointer;">Send Reset Email</button>
          </div>
          <button id="save-profile-btn" style="margin-top:16px;width:100%;padding:12px;background:var(--accent);color:#fff;border:none;border-radius:12px;font-weight:600;cursor:pointer;"><i class="fas fa-save"></i> Save Changes</button>
          <div id="profile-status" style="margin-top:12px;font-size:14px;color:var(--muted);"></div>
        </div>
      `;
    } else if (page === 'data') {
      html = `
        <div style="margin-bottom:20px;">
          <p style="color:var(--muted);font-size:13px;margin-bottom:16px;">Export your chat history</p>
          <div class="setting-option">
            <span><i class="fas fa-file-pdf"></i> Export as PDF</span>
            <button class="export-btn" id="export-pdf-btn"><i class="fas fa-download"></i> Download</button>
          </div>
          <div class="setting-option">
            <span><i class="fas fa-file-alt"></i> Export as DXF (CAD)</span>
            <button class="export-btn" id="export-dxf-btn"><i class="fas fa-download"></i> Download</button>
          </div>
          <div class="setting-option">
            <span><i class="fas fa-database"></i> Total Messages</span>
            <span id="total-messages">${chatHistory.length}</span>
          </div>
          <div id="export-status" style="margin-top:12px;font-size:14px;color:var(--muted);"></div>
        </div>
      `;
    } else if (page === 'language') {
      html = `
        <div style="margin-bottom:20px;">
          <p style="color:var(--muted);font-size:13px;margin-bottom:16px;">Choose your preferred language</p>
          <div class="setting-option">
            <span><i class="fas fa-globe-americas"></i> App Language</span>
            <select id="language-select" style="background:rgba(255,255,255,0.06);border:1px solid var(--border);color:var(--text);padding:8px 12px;border-radius:8px;font-size:14px;width:60%;">
              <option value="en" ${localStorage.getItem('leo_language') === 'en' || !localStorage.getItem('leo_language') ? 'selected' : ''}>🇺🇸 English</option>
              <option value="es" ${localStorage.getItem('leo_language') === 'es' ? 'selected' : ''}>🇪🇸 Spanish</option>
              <option value="fr" ${localStorage.getItem('leo_language') === 'fr' ? 'selected' : ''}>🇫🇷 French</option>
              <option value="ar" ${localStorage.getItem('leo_language') === 'ar' ? 'selected' : ''}>🇸🇦 Arabic</option>
              <option value="zh" ${localStorage.getItem('leo_language') === 'zh' ? 'selected' : ''}>🇨🇳 Chinese</option>
            </select>
          </div>
          <button id="save-language-btn" style="margin-top:16px;width:100%;padding:12px;background:var(--accent);color:#fff;border:none;border-radius:12px;font-weight:600;cursor:pointer;"><i class="fas fa-save"></i> Save Language</button>
          <div id="language-status" style="margin-top:12px;font-size:14px;color:var(--muted);"></div>
        </div>
      `;
    } else if (page === 'theme') {
      const currentTheme = localStorage.getItem('leo_theme') || 'cosmic';
      html = `
        <div style="margin-bottom:20px;">
          <p style="color:var(--muted);font-size:13px;margin-bottom:16px;">Customize your experience</p>
          <div class="setting-option">
            <span><i class="fas fa-palette"></i> Theme</span>
            <select id="theme-select" style="background:rgba(255,255,255,0.06);border:1px solid var(--border);color:var(--text);padding:8px 12px;border-radius:8px;font-size:14px;width:60%;">
              <option value="cosmic" ${currentTheme === 'cosmic' ? 'selected' : ''}>🌌 Cosmic (Dark)</option>
              <option value="light" ${currentTheme === 'light' ? 'selected' : ''}>☀️ Light</option>
              <option value="system" ${currentTheme === 'system' ? 'selected' : ''}>🖥️ System Default</option>
            </select>
          </div>
          <div class="setting-option">
            <span><i class="fas fa-fill-drip"></i> Accent Color</span>
            <input type="color" id="accent-color" value="${localStorage.getItem('leo_accent') || '#6366f1'}" style="width:40px;height:40px;border:none;background:none;cursor:pointer;" />
          </div>
          <button id="save-theme-btn" style="margin-top:16px;width:100%;padding:12px;background:var(--accent);color:#fff;border:none;border-radius:12px;font-weight:600;cursor:pointer;"><i class="fas fa-save"></i> Apply Theme</button>
          <div id="theme-status" style="margin-top:12px;font-size:14px;color:var(--muted);"></div>
        </div>
      `;
    }
    document.getElementById('sub-content').innerHTML = html;
    bindSettingEvents(page);
  });
});

function bindSettingEvents(page) {
  if (page === 'account') {
    const saveBtn = document.getElementById('save-profile-btn');
    const status = document.getElementById('profile-status');
    saveBtn?.addEventListener('click', async () => {
      const newName = document.getElementById('account-name').value.trim();
      if (!newName) {
        status.textContent = '⚠️ Name cannot be empty';
        status.style.color = '#ff453a';
        return;
      }
      try {
        status.textContent = '⏳ Updating...';
        status.style.color = 'var(--muted)';
        await updateProfile(currentUser, { displayName: newName });
        document.getElementById('sidebar-username').textContent = newName;
        document.getElementById('avatar-img').src = `https://ui-avatars.com/api/?name=${newName}&background=6366F1&color=fff`;
        status.textContent = '✅ Profile updated!';
        status.style.color = '#22c55e';
      } catch (err) {
        status.textContent = `⚠️ ${err.message}`;
        status.style.color = '#ff453a';
      }
    });
    document.getElementById('change-password-btn')?.addEventListener('click', () => {
      const newPass = prompt('Enter new password (min 6 chars):');
      if (newPass && newPass.length >= 6) {
        currentUser.updatePassword(newPass)
          .then(() => {
            document.getElementById('profile-status').textContent = '✅ Password updated!';
            document.getElementById('profile-status').style.color = '#22c55e';
          })
          .catch((err) => {
            document.getElementById('profile-status').textContent = `⚠️ ${err.message}`;
            document.getElementById('profile-status').style.color = '#ff453a';
          });
      } else if (newPass) alert('Password must be at least 6 characters.');
    });
    document.getElementById('reset-password-btn')?.addEventListener('click', () => {
      if (currentUser?.email) {
        sendPasswordResetEmail(auth, currentUser.email)
          .then(() => {
            document.getElementById('profile-status').textContent = '✅ Reset email sent!';
            document.getElementById('profile-status').style.color = '#22c55e';
          })
          .catch((err) => {
            document.getElementById('profile-status').textContent = `⚠️ ${err.message}`;
            document.getElementById('profile-status').style.color = '#ff453a';
          });
      }
    });
  }
  if (page === 'data') {
    document.getElementById('export-pdf-btn')?.addEventListener('click', exportPDF);
    document.getElementById('export-dxf-btn')?.addEventListener('click', exportDXF);
    document.getElementById('total-messages').textContent = chatHistory.length;
  }
  if (page === 'language') {
    document.getElementById('save-language-btn')?.addEventListener('click', () => {
      const lang = document.getElementById('language-select').value;
      localStorage.setItem('leo_language', lang);
      document.getElementById('language-status').textContent = `✅ Language set to ${lang.toUpperCase()}`;
      document.getElementById('language-status').style.color = '#22c55e';
    });
  }
  if (page === 'theme') {
    document.getElementById('save-theme-btn')?.addEventListener('click', () => {
      const theme = document.getElementById('theme-select').value;
      const accent = document.getElementById('accent-color').value;
      localStorage.setItem('leo_theme', theme);
      localStorage.setItem('leo_accent', accent);
      applyTheme(theme, accent);
      document.getElementById('theme-status').textContent = '✅ Theme applied!';
      document.getElementById('theme-status').style.color = '#22c55e';
    });
  }
}

function applyTheme(theme, accent) {
  const root = document.documentElement;
  if (accent) root.style.setProperty('--accent', accent);
  if (theme === 'light') {
    root.style.setProperty('--bg-primary', '#f0f4ff');
    root.style.setProperty('--text', '#1a1a2e');
    root.style.setProperty('--muted', '#4a4a6a');
    root.style.setProperty('--border', 'rgba(0,0,0,0.08)');
    document.getElementById('sky').style.background = 'radial-gradient(ellipse at 30% 20%, #c8d8ff, #e8eeff 80%)';
  } else {
    root.style.setProperty('--bg-primary', '#0a0e1a');
    root.style.setProperty('--text', '#f0f4ff');
    root.style.setProperty('--muted', '#8899bb');
    root.style.setProperty('--border', 'rgba(255,255,255,0.08)');
    document.getElementById('sky').style.background = 'radial-gradient(ellipse at 30% 20%, #1a2244, #0a0e1a 80%)';
  }
}

// Load saved theme
(function loadSavedTheme() {
  const savedTheme = localStorage.getItem('leo_theme') || 'cosmic';
  const savedAccent = localStorage.getItem('leo_accent') || '#6366f1';
  applyTheme(savedTheme, savedAccent);
})();

document.getElementById('sub-back').addEventListener('click', () => {
  document.getElementById('settings-sub').classList.add('hidden');
  document.getElementById('settings-main').style.display = 'block';
});

// ============================================================
// EXPORT FUNCTIONS
// ============================================================
async function exportPDF() {
  if (!idToken) return;
  const status = document.getElementById('export-status');
  if (status) status.textContent = '⏳ Generating PDF...';
  try {
    const res = await fetch(`${API_BASE}/api/export/pdf`, {
      headers: { 'Authorization': `Bearer ${idToken}` }
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leo-export.pdf';
    a.click();
    URL.revokeObjectURL(url);
    if (status) status.textContent = '✅ PDF exported!';
  } catch (e) {
    if (status) status.textContent = '⚠️ Export failed: ' + e.message;
  }
}

async function exportDXF() {
  if (!idToken) return;
  const status = document.getElementById('export-status');
  if (status) status.textContent = '⏳ Generating DXF...';
  try {
    const res = await fetch(`${API_BASE}/api/export/dxf`, {
      headers: { 'Authorization': `Bearer ${idToken}` }
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leo-export.dxf';
    a.click();
    URL.revokeObjectURL(url);
    if (status) status.textContent = '✅ DXF exported!';
  } catch (e) {
    if (status) status.textContent = '⚠️ Export failed: ' + e.message;
  }
}

// ============================================================
// 3D GENERATION
// ============================================================
async function generate3DModel(prompt, msgId) {
  if (!idToken) return;
  const statusEl = document.getElementById(`gen-status-${msgId}`);
  if (statusEl) {
    statusEl.innerHTML = '<span class="spinner"></span> Generating 3D model...';
  }
  try {
    const res = await fetch(`${API_BASE}/api/generate-3d`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`
      },
      body: JSON.stringify({ prompt })
    });
    const data = await res.json();
    if (data.model_url) {
      const msgDiv = document.getElementById(`msg-${msgId}`);
      if (msgDiv) {
        const container = msgDiv.querySelector('.thumbnail-container');
        if (container) {
          container.onclick = () => show3DModel(data.model_url);
          container.querySelector('.thumb-label').textContent = '✅ Model ready – click to view';
        }
        const status = document.getElementById(`gen-status-${msgId}`);
        if (status) status.textContent = '✅ 3D model generated!';
      }
    } else {
      if (statusEl) {
        statusEl.textContent = '⚠️ Generation failed: ' + (data.error || 'Unknown error');
      }
    }
  } catch (e) {
    if (statusEl) {
      statusEl.textContent = '⚠️ Error: ' + e.message;
    }
  }
}

// ============================================================
// NEW CHAT
// ============================================================
newChatBtn.addEventListener('click', () => {
  messagesContainer.innerHTML = `<div class="welcome"><div class="logo-icon">λ</div><h2>New Chat</h2><p>Ask about engineering or physics</p></div>`;
  chatHistory = [];
  renderHistory();
  promptInput.focus();
});

// ============================================================
// SEND MESSAGE
// ============================================================
async function sendMessage() {
  const msg = promptInput.value.trim();
  if (!msg || !idToken) return;
  addMessage(msg, 'user');
  promptInput.value = '';
  promptInput.disabled = true;
  sendBtn.disabled = true;

  const typingId = showTyping();
  try {
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`
      },
      body: JSON.stringify({ message: msg })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullReply = '';
    let botMessageId = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      fullReply += decoder.decode(value, { stream: true });
      if (!botMessageId) {
        botMessageId = 'leo-' + Date.now();
        addMessage(fullReply, 'leo', botMessageId);
      } else {
        const el = document.getElementById(`msg-${botMessageId}`);
        if (el) el.innerText = fullReply;
        chatBody.scrollTop = chatBody.scrollHeight;
      }
    }

    removeTyping(typingId);
    chatHistory.push({ message: msg, reply: fullReply });
    renderHistory();

    // Parse scene commands
    const sceneUpdates = parseSceneCommands(fullReply);
    if (sceneUpdates) updateSceneState(sceneUpdates);

    // Trigger 3D generation if keywords found
    const has3D = /sphere|cylinder|pendulum|box|cube|mass|gravity|3d|model/i.test(fullReply);
    if (has3D && botMessageId) {
      const genPrompt = msg.length > 10 ? msg : fullReply.slice(0, 100);
      generate3DModel(genPrompt, botMessageId);
    }

    if (window.autoSpeak !== false && fullReply.trim()) {
      speakText(fullReply);
    }
  } catch (err) {
    removeTyping(typingId);
    addMessage('⚠️ Error. Please try again.', 'leo', 'error-' + Date.now());
    console.error(err);
  } finally {
    promptInput.disabled = false;
    sendBtn.disabled = false;
    promptInput.focus();
  }
}

// ============================================================
// ADD MESSAGE
// ============================================================
function addMessage(text, role, msgId = null) {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  if (msgId) div.id = `msg-${msgId}`;

  const textDiv = document.createElement('div');
  textDiv.innerText = text;
  div.appendChild(textDiv);

  if (role === 'leo') {
    const has3DKeywords = /sphere|cylinder|pendulum|box|cube|mass|gravity|3d|model/i.test(text);
    if (has3DKeywords) {
      const container = document.createElement('div');
      container.className = 'thumbnail-container';
      container.innerHTML = `
        <span class="thumb-icon">🧊</span>
        <span class="thumb-label">⏳ Generating 3D...</span>
        <span class="thumb-arrow">→</span>
      `;
      div.appendChild(container);

      const statusEl = document.createElement('div');
      statusEl.id = `gen-status-${msgId || 'unknown'}`;
      statusEl.className = 'gen-status';
      statusEl.textContent = '🔄 Queued for generation...';
      div.appendChild(statusEl);
    }
  }

  messagesContainer.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}

function showTyping() {
  const id = 'typing-' + Date.now();
  const div = document.createElement('div');
  div.id = id;
  div.className = 'msg leo';
  div.style.cssText = 'color: var(--muted); font-style: italic;';
  div.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> Leo is thinking...';
  messagesContainer.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
  return id;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ============================================================
// HISTORY
// ============================================================
function renderHistory() {
  if (chatHistory.length === 0) {
    historyList.innerHTML = `<div class="history-item" style="color:var(--muted);"><i class="fas fa-inbox"></i> No chats yet</div>`;
    return;
  }
  historyList.innerHTML = chatHistory.map((item, idx) =>
    `<div class="history-item" data-index="${idx}"><i class="fas fa-comment"></i> ${item.message.slice(0, 40)}${item.message.length > 40 ? '...' : ''}</div>`
  ).join('');
  document.querySelectorAll('.history-item[data-index]').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.index);
      messagesContainer.innerHTML = '';
      for (let i = 0; i <= idx; i++) {
        addMessage(chatHistory[i].message, 'user');
        addMessage(chatHistory[i].reply, 'leo');
      }
      closeSidebar();
    });
  });
}

async function loadHistory() {
  if (!idToken) return;
  try {
    const res = await fetch(`${API_BASE}/api/history`, {
      headers: { 'Authorization': `Bearer ${idToken}` }
    });
    if (!res.ok) throw new Error('Failed to load history');
    const data = await res.json();
    if (data.length) {
      chatHistory = data.map(d => ({ message: d.message, reply: d.reply }));
      renderHistory();
      const last = data[data.length - 1];
      messagesContainer.innerHTML = '';
      addMessage(last.message, 'user');
      addMessage(last.reply, 'leo');
    }
  } catch (e) {
    console.log('History load skipped:', e);
  }
}

// ============================================================
// VOICE INPUT
// ============================================================
let recognition = null;
let isListening = false;

if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isListening = true;
    const micBtn = document.getElementById('mic-btn');
    micBtn.style.color = '#ff453a';
    micBtn.innerHTML = '<i class="fas fa-microphone-slash"></i>';
    promptInput.placeholder = '🎤 Listening...';
  };

  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    promptInput.value = transcript;
    if (event.results[event.results.length - 1].isFinal) {
      setTimeout(() => sendMessage(), 400);
    }
  };

  recognition.onend = () => {
    isListening = false;
    const micBtn = document.getElementById('mic-btn');
    micBtn.style.color = '';
    micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
    promptInput.placeholder = 'Type a message or tap the mic...';
  };

  recognition.onerror = (event) => {
    console.error('Speech error:', event.error);
    if (event.error === 'not-allowed') {
      alert('Please allow microphone access.');
    }
    recognition.stop();
    isListening = false;
    const micBtn = document.getElementById('mic-btn');
    micBtn.style.color = '';
    micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
    promptInput.placeholder = 'Type a message or tap the mic...';
  };
}

document.getElementById('mic-btn').addEventListener('click', () => {
  if (!recognition) {
    alert('Voice input not supported.');
    return;
  }
  if (isListening) {
    recognition.stop();
  } else {
    try { recognition.start(); } catch (_) {}
  }
});

// ============================================================
// TEXT-TO-SPEECH
// ============================================================
let autoSpeak = true;

function speakText(text) {
  if (!autoSpeak) return;
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  utterance.lang = 'en-US';
  window.speechSynthesis.speak(utterance);
}

window.toggleAutoSpeak = function() {
  autoSpeak = !autoSpeak;
  const btn = document.getElementById('speak-toggle');
  if (btn) {
    btn.innerHTML = autoSpeak ? '<i class="fas fa-volume-up"></i>' : '<i class="fas fa-volume-mute"></i>';
  }
};

// ============================================================
// EVENTS
// ============================================================
sendBtn.addEventListener('click', sendMessage);
promptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

console.log(`🚀 Leo Frontend → ${API_BASE}`);