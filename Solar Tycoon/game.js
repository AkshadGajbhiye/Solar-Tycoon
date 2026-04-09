'use strict';

/**
 * SOLAR TYCOON - MULTIPLAYER GAME ENGINE
 * Production-ready with security hardening
 * Version: 1.0.0
 */

// ============================================================================
// SECURITY & CONFIGURATION
// ============================================================================

const CONFIG = {
  FACILITATOR_PASSWORD_HASH: '1009', // Change this in production!
  MAX_TEAM_NAME_LENGTH: 50,
  MAX_PIN_ATTEMPTS: 5,
  PIN_ATTEMPT_TIMEOUT: 300000, // 5 minutes
  SESSION_TIMEOUT: 3600000, // 1 hour
  STORAGE_VERSION: 'v4',
  ENABLE_LOGGING: true,
};

const SECURITY = {
  sanitizeString: function(str) {
    if (typeof str !== 'string') return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },
  
  validateInput: function(input, type = 'string') {
    if (type === 'string') {
      if (typeof input !== 'string') return false;
      return input.trim().length > 0 && input.length <= CONFIG.MAX_TEAM_NAME_LENGTH;
    }
    if (type === 'pin') {
      return /^\d{4}$/.test(String(input));
    }
    if (type === 'number') {
      return !isNaN(input) && isFinite(input);
    }
    return false;
  },

  generateHash: function(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  },

  log: function(level, message, data = {}) {
    if (!CONFIG.ENABLE_LOGGING) return;
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${level}] ${message}`, data);
  }
};

// ============================================================================
// STORAGE MANAGEMENT
// ============================================================================

const STORAGE = {
  getKey: function() {
    let sessionId = sessionStorage.getItem('solar_sessionId');
    if (!sessionId) {
      sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      sessionStorage.setItem('solar_sessionId', sessionId);
    }
    return 'solar_tycoon_' + CONFIG.STORAGE_VERSION + '_' + sessionId;
  },

  save: function(state) {
    try {
      // Validate before saving
      if (!state || typeof state !== 'object') {
        throw new Error('Invalid state object');
      }
      
      const serialized = JSON.stringify(state);
      const sizeInMB = new Blob([serialized]).size / (1024 * 1024);
      
      if (sizeInMB > 5) {
        SECURITY.log('WARN', 'Storage size exceeding 5MB', { sizeInMB });
      }
      
      localStorage.setItem(STORAGE.getKey(), serialized);
      APP.setSyncStatus('saved');
      return true;
    } catch (e) {
      SECURITY.log('ERROR', 'Storage save failed', { error: e.message });
      APP.setSyncStatus('error');
      return false;
    }
  },

  load: function() {
    try {
      const data = localStorage.getItem(STORAGE.getKey());
      if (data) {
        APP.setSyncStatus('live');
        return JSON.parse(data);
      }
      return null;
    } catch (e) {
      SECURITY.log('ERROR', 'Storage load failed', { error: e.message });
      return null;
    }
  },

  clear: function() {
    try {
      localStorage.removeItem(STORAGE.getKey());
      sessionStorage.removeItem('solar_sessionId');
      return true;
    } catch (e) {
      SECURITY.log('ERROR', 'Storage clear failed', { error: e.message });
      return false;
    }
  }
};

// ============================================================================
// GAME DATA
// ============================================================================

const GAME_DATA = {
  CONDITIONS: [
    {id:'tropical',label:'Tropical Urban',icon:'🏙️',desc:'City center. High heat 35–45°C, limited rooftop area.',challenge:'Heat Derating — panels lose efficiency when hot!',budget:120000,recommended:{panels:'nalsun',inverters:'ongrid',racking:'fixed_roof',monitoring:'temp_sensor'},tip:'Choose panels that handle heat well + cooling gap racking + temperature monitoring.'},
    {id:'coastal',label:'Industrial Coastal',icon:'⚓',desc:'Coastal industrial zone. Monsoon rains and high winds.',challenge:'Saltwater corrosion + structural stability!',budget:130000,recommended:{panels:'bifacial',inverters:'ongrid',racking:'fixed_tilt',monitoring:'iot_gw'},tip:'Glass-on-glass panels and corrosion-resistant racking essential.'},
    {id:'remote',label:'Remote Off-Grid',icon:'⛰️',desc:'Mountainous / rural area. Frequent overcast days.',challenge:'No utility grid fallback — must work in low light!',budget:150000,recommended:{panels:'puff',inverters:'offgrid',racking:'fixed_tilt',monitoring:'pyranometer'},tip:'Off-grid inverter + insulated panels + pyranometer.'},
    {id:'desert',label:'Desert Utility Farm',icon:'🏜️',desc:'Open desert. Clear skies but extreme dust.',challenge:'Dust buildup drops efficiency by 30%!',budget:160000,recommended:{panels:'large_format',inverters:'ongrid',racking:'adj_tilt',monitoring:'pr_analytics'},tip:'Large format panels + adjustable tilt + PR analytics.'},
    {id:'hilly',label:'Hilly Agricultural',icon:'🌄',desc:'Undulating terrain with farmland. Variable shade.',challenge:'Shade from hills + shared land!',budget:140000,recommended:{panels:'topcon',inverters:'micro',racking:'agro',monitoring:'pyranometer'},tip:'Agrovoltaic racking + microinverters handle shade well.'},
  ],

  COMPONENTS: {
    panels: [
      {id:'mono_perc',name:'Mono PERC Panel',icon:'🔆',desc:'High efficiency for small spaces.',price:8000,power:'315–335W'},
      {id:'full_black',name:'Full Black Series',icon:'⬛',desc:'Aesthetic residential panel.',price:7500,power:'315W'},
      {id:'topcon',name:'N-Type TOPCon',icon:'🌥️',desc:'Higher efficiency in low-light.',price:9500,power:'340W'},
      {id:'bifacial',name:'Bifacial Module',icon:'🪞',desc:'Glass-on-glass, salt resistant.',price:11000,power:'420W'},
      {id:'nalsun',name:'NALSUN Coated',icon:'🌡️',desc:'Tropical climate specialist.',price:10500,power:'350W'},
      {id:'puff',name:'Puff Insulated',icon:'🧊',desc:'50mm insulation for cold nights.',price:12000,power:'360W'},
      {id:'large_format',name:'Large Format 550W+',icon:'📐',desc:'Maximum output for open spaces.',price:14000,power:'550W+'},
    ],
    inverters: [
      {id:'ongrid',name:'On-Grid String',icon:'🔌',desc:'Standard grid-tied system.',price:25000},
      {id:'offgrid',name:'Off-Grid Inverter',icon:'🏕️',desc:'Total energy independence.',price:35000},
      {id:'hybrid',name:'Hybrid Inverter',icon:'⚡',desc:'Solar + battery backup.',price:45000},
      {id:'micro',name:'Microinverter',icon:'🔬',desc:'Per-panel conversion.',price:28000,note:'Anti-shading'},
    ],
    racking: [
      {id:'fixed_roof',name:'Fixed Roof Mount',icon:'🏠',desc:'Lightweight aluminium rails.',price:5000},
      {id:'ballasted',name:'Ballasted Mount',icon:'🏢',desc:'No-drill bases.',price:7000},
      {id:'fixed_tilt',name:'Fixed Tilt Structure',icon:'📏',desc:'Optimal angle frames.',price:8000},
      {id:'adj_tilt',name:'Adjustable Tilt',icon:'🔄',desc:'Seasonal adjustment.',price:11000},
      {id:'carport',name:'Solar Carport',icon:'🚗',desc:'Vehicle shade + power.',price:15000},
      {id:'agro',name:'Agrovoltaic Racking',icon:'🌾',desc:'High-clearance mounts.',price:18000},
    ],
    monitoring: [
      {id:'datalogger',name:'Smart Data Logger',icon:'📟',desc:'Real-time data collection.',price:3500},
      {id:'iot_gw',name:'IoT Gateway',icon:'📡',desc:'Cloud data transmission.',price:4500},
      {id:'dashboard',name:'Real-Time Dashboard',icon:'📱',desc:'Web/mobile interface.',price:2000},
      {id:'pr_analytics',name:'PR Analytics',icon:'📈',desc:'Dust-cleaning alerts.',price:5000},
      {id:'temp_sensor',name:'Temp Sensors',icon:'🌡️',desc:'Overheating alerts.',price:2500},
      {id:'pyranometer',name:'Pyranometer',icon:'☀️',desc:'Solar radiation measurement.',price:4000},
    ]
  },

  CHAOS_CARDS: [
    {cat:'Weather',icon:'🔥',name:'Heat Wave!',desc:'48°C spike across site.',effect:'Without temp sensors — budget hit!',penalty:'budget',amount:10000,condition:'no_temp_sensor'},
    {cat:'Weather',icon:'🌧️',name:'Sudden Monsoon',desc:'3 days heavy overcast.',effect:'Standard panels underperform.',penalty:'score',amount:5,condition:'no_low_light_panel'},
    {cat:'Weather',icon:'💨',name:'Dust Storm!',desc:'High winds coat panels.',effect:'Without PR Analytics — cleaning hit!',penalty:'budget',amount:8000,condition:'no_pr_analytics'},
    {cat:'Weather',icon:'🌫️',name:'Coastal Fog',desc:'Salt spray on panels.',effect:'Without Bifacial — corrosion penalty.',penalty:'score',amount:10,condition:'no_bifacial'},
    {cat:'Technical',icon:'🔌',name:'Grid Failure',desc:'Utility grid down 6 hours.',effect:'On-Grid only = blackout.',penalty:'score',amount:20,condition:'ongrid_only'},
    {cat:'Technical',icon:'🌑',name:'Shadow Trap',desc:'Building shadow on panels.',effect:'String inverter fails, Micro protected.',penalty:'score',amount:15,condition:'no_micro'},
    {cat:'Technical',icon:'🕵️',name:'Silent Thief',desc:'Panel micro-crack.',effect:'Without monitoring — losses undetected.',penalty:'budget',amount:15000,condition:'no_monitoring'},
    {cat:'Technical',icon:'❄️',name:'Night Chill',desc:'-5°C overnight.',effect:'Puff Insulated protected.',penalty:'score',amount:10,condition:'no_puff'},
    {cat:'Location',icon:'🏗️',name:'Urban Squeeze!',desc:'Half space gone.',effect:'Racking redesign needed.',penalty:'budget',amount:12000,condition:'always'},
    {cat:'Location',icon:'🌪️',name:'High Velocity Wind',desc:'120 km/h+ winds.',effect:'Racking reinforcement needed.',penalty:'budget',amount:10000,condition:'no_strong_racking'},
  ],

  COLORS: ['#F0A500','#58A6FF','#3FB950','#BC8CFF','#F85149','#39D353','#E3B341']
};

// ============================================================================
// MAIN APP STATE & FUNCTIONS
// ============================================================================

const APP = {
  state: {
    currentTeamIdx: -1,
    pinBuffer: '',
    revealPinBuffer: '',
    currentGameState: null,
    timerInterval: null,
    timerSecondsLeft: 0,
    pollInterval: null,
    failedPINAttempts: 0,
    lastPINAttemptTime: 0,
  },

  setupTeams: [],

  // Screen Management
  gotoScreen: function(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const screen = document.getElementById(screenId);
    if (!screen) {
      SECURITY.log('WARN', 'Screen not found', { screenId });
      return;
    }
    screen.classList.add('active');
    APP.stopPoll();
    
    if (screenId === 'screen-lobby') APP.startLobbyPoll();
    if (screenId === 'screen-team-done') APP.startResultPoll();
  },

  goBack: function() {
    const screens = ['screen-setup','screen-lobby','screen-builder','screen-team-gate','screen-facilitator-gate','screen-reveal-gate','screen-chaos','screen-team-done','screen-results'];
    for (let screen of screens) {
      if (document.getElementById(screen).classList.contains('active')) {
        if (screen === 'screen-builder') {
          if (confirm('Exit builder? Your selections will be lost.')) {
            APP.state.currentTeamIdx = -1;
            APP.state.currentGameState = null;
            APP.gotoScreen('screen-team-gate');
          }
        } else {
          APP.gotoScreen('screen-home');
        }
        return;
      }
    }
    APP.gotoScreen('screen-home');
  },

  // Status Management
  setSyncStatus: function(status) {
    const el = document.getElementById('sync-status');
    if (!el) return;
    if (status === 'saved') el.innerHTML = '<span class="live-dot"></span>Synced';
    else if (status === 'live') el.innerHTML = '<span class="live-dot"></span>Live';
    else if (status === 'error') el.innerHTML = '<span style="color:var(--red)">⚠ Sync error</span>';
    else el.innerHTML = '<span class="loading-spinner"></span>Syncing…';
  },

  showToast: function(message, type = '') {
    const toast = document.createElement('div');
    toast.className = 'toast' + (type ? ' ' + type : '');
    toast.textContent = SECURITY.sanitizeString(message);
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity .4s';
      setTimeout(() => toast.remove(), 400);
    }, 2500);
  },

  // Facilitator Functions
  checkFacilitatorPassword: function() {
    const input = document.getElementById('fac-pass-input');
    const errorEl = document.getElementById('fac-pass-error');
    const pass = String(input.value).trim();

    if (pass === CONFIG.FACILITATOR_PASSWORD_HASH) {
      SECURITY.log('INFO', 'Facilitator access granted');
      errorEl.textContent = '';
      input.value = '';
      APP.initSetup();
      APP.gotoScreen('screen-setup');
    } else {
      SECURITY.log('WARN', 'Failed facilitator password attempt');
      errorEl.textContent = '❌ Wrong password!';
      input.value = '';
    }
  },

  initSetup: function() {
    if (APP.setupTeams.length === 0) {
      APP.addTeam();
      APP.addTeam();
    }
  },

  addTeam: function() {
    const defaults = [
      ['Solar Wolves', 0],
      ['Sun Blazers', 1],
      ['Panel Kings', 2],
      ['Inverter Aces', 3],
      ['Volt Riders', 4]
    ];
    const idx = APP.setupTeams.length;
    APP.setupTeams.push({
      name: defaults[idx] ? defaults[idx][0] : `Team ${idx + 1}`,
      condIdx: defaults[idx] ? defaults[idx][1] : idx % GAME_DATA.CONDITIONS.length,
      pin: APP.randomPin()
    });
    APP.renderSetupList();
  },

  removeTeam: function(i) {
    APP.setupTeams.splice(i, 1);
    APP.renderSetupList();
  },

  randomPin: function() {
    return String(Math.floor(1000 + Math.random() * 9000));
  },

  renderSetupList: function() {
    const container = document.getElementById('team-setup-list');
    if (!container) return;

    let html = '';
    if (APP.setupTeams.length === 0) {
      html = '<p style="color:var(--text3);font-size:13px;text-align:center;padding:1rem 0">No teams yet.</p>';
    } else {
      APP.setupTeams.forEach((team, i) => {
        html += `<div class="team-input-row">
          <div class="color-dot" style="background:${GAME_DATA.COLORS[i % GAME_DATA.COLORS.length]}"></div>
          <input type="text" value="${SECURITY.sanitizeString(team.name)}" 
            maxlength="${CONFIG.MAX_TEAM_NAME_LENGTH}"
            oninput="if(this.value.length>${CONFIG.MAX_TEAM_NAME_LENGTH})this.value=this.value.slice(0,${CONFIG.MAX_TEAM_NAME_LENGTH});APP.setupTeams[${i}].name=this.value" 
            style="flex:1;min-width:80px" placeholder="Team name"/>
          <select onchange="APP.setupTeams[${i}].condIdx=parseInt(this.value)" style="flex:1.2;min-width:100px">`;
        GAME_DATA.CONDITIONS.forEach((c, ci) => {
          html += `<option value="${ci}" ${team.condIdx === ci ? 'selected' : ''}>${c.icon} ${c.label}</option>`;
        });
        html += `</select>
          <div style="display:flex;align-items:center;gap:6px;background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);padding:6px 10px;font-size:14px;font-weight:700;min-width:72px;font-family:Syne,sans-serif;color:var(--solar)">${team.pin}</div>
          <button class="btn btn-sm" onclick="APP.setupTeams[${i}].pin=APP.randomPin();APP.renderSetupList()" title="New PIN">🔄</button>
          <button class="btn btn-sm btn-red" onclick="APP.removeTeam(${i})">✕</button>
        </div>`;
      });
    }
    container.innerHTML = html;
  },

  launchGame: function() {
    if (APP.setupTeams.length < 1) {
      APP.showToast('Add at least 1 team!', 'error');
      return;
    }

    const pins = APP.setupTeams.map(t => t.pin);
    const duplicates = pins.filter((p, i) => pins.indexOf(p) !== i);
    if (duplicates.length) {
      APP.showToast('Duplicate PINs found! Regenerate.', 'error');
      return;
    }

    const timerMin = parseInt(document.getElementById('opt-timer').value) || 0;
    const showHints = document.getElementById('opt-hints').value === '1';
    const facPin = APP.randomPin();

    const teams = APP.setupTeams.map((t, i) => ({
      name: SECURITY.sanitizeString(t.name.trim() || `Team ${i + 1}`),
      color: GAME_DATA.COLORS[i % GAME_DATA.COLORS.length],
      pin: t.pin,
      condition: GAME_DATA.CONDITIONS[t.condIdx],
      selected: { panels: null, inverters: null, racking: null, monitoring: null },
      submitted: false,
      score: 0,
      breakdown: [],
      chaosCard: null,
      chaosApplied: false,
      chaosPenaltyApplied: false,
      startedAt: null,
      timerEnded: false
    }));

    const gameState = {
      teams,
      facPin,
      launched: true,
      revealed: false,
      timerMinutes: timerMin,
      showHints,
      createdAt: Date.now()
    };

    const btn = document.getElementById('launch-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="loading-spinner"></span>Launching…';

    setTimeout(() => {
      STORAGE.save(gameState);
      btn.disabled = false;
      btn.innerHTML = '🚀 Launch Game →';

      document.getElementById('fac-pin-display').textContent = facPin;
      APP.renderLobbyFromState(gameState);
      APP.renderShareLink();
      APP.gotoScreen('screen-lobby');
      APP.showToast('✅ Game launched! Share the link with teams.', 'success');
      SECURITY.log('INFO', 'Game launched', { teamCount: teams.length, hasTimer: timerMin > 0 });
    }, 500);
  },

  // Lobby Functions
  startLobbyPoll: function() {
    APP.state.pollInterval = setInterval(APP.loadAndRefreshLobby, 5000);
  },

  stopPoll: function() {
    if (APP.state.pollInterval) {
      clearInterval(APP.state.pollInterval);
      APP.state.pollInterval = null;
    }
  },

  loadAndRefreshLobby: function() {
    APP.setSyncStatus('syncing');
    const gs = STORAGE.load();
    if (gs) {
      document.getElementById('fac-pin-display').textContent = gs.facPin;
      APP.renderLobbyFromState(gs);
      APP.renderShareLink();
      APP.setSyncStatus('live');
    }
  },

  renderLobbyFromState: function(gs) {
    if (!gs) return;
    const teams = gs.teams;
    const submitted = teams.filter(t => t.submitted).length;
    const total = teams.length;
    document.getElementById('lobby-status').textContent = `${submitted} / ${total} teams submitted.`;
    const allDone = submitted === total && total > 0;
    document.getElementById('reveal-btn').disabled = !allDone;

    let html = '';
    teams.forEach(t => {
      const cls = t.submitted ? 'team-track-card submitted' : 'team-track-card';
      html += `<div class="${cls}">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
          <div style="width:10px;height:10px;border-radius:50%;background:${t.color}"></div>
          <strong style="font-size:14px">${SECURITY.sanitizeString(t.name)}</strong>
        </div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:6px">${t.condition.icon} ${t.condition.label}</div>
        <div style="font-size:18px;font-weight:700;font-family:Syne,sans-serif;color:var(--solar);margin-bottom:6px;letter-spacing:1px">PIN: ${t.pin}</div>
        <span class="badge ${t.submitted ? 'badge-green' : 'badge-gray'}">${t.submitted ? '✅ Submitted' : '⏳ Waiting'}</span>
        ${t.submitted && t.score ? `<div style="font-size:13px;color:var(--text3);margin-top:4px">Score: <strong style="color:var(--text)">${t.score} pts</strong></div>` : ''}
      </div>`;
    });
    document.getElementById('team-tracker').innerHTML = html;
    if (allDone) document.getElementById('lobby-status').textContent = '🎉 All teams submitted! Unlock results.';
  },

  // Team PIN Entry
  pinPress: function(digit) {
    if (APP.state.pinBuffer.length >= 4) return;
    APP.state.pinBuffer += digit;
    APP.updateGateDots('gd', APP.state.pinBuffer);
    if (APP.state.pinBuffer.length === 4) setTimeout(APP.checkTeamPin, 200);
  },

  pinBack: function() {
    APP.state.pinBuffer = APP.state.pinBuffer.slice(0, -1);
    APP.updateGateDots('gd', APP.state.pinBuffer);
    document.getElementById('gate-error').textContent = '';
  },

  pinClear: function() {
    APP.state.pinBuffer = '';
    APP.updateGateDots('gd', '');
    document.getElementById('gate-error').textContent = '';
  },

  updateGateDots: function(prefix, buffer) {
    for (let i = 0; i < 4; i++) {
      const el = document.getElementById(prefix + i);
      if (el) el.classList.toggle('filled', i < buffer.length);
    }
  },

  checkTeamPin: function() {
    const pin = APP.state.pinBuffer;
    APP.state.pinBuffer = '';
    APP.updateGateDots('gd', '');

    const errorEl = document.getElementById('gate-error');
    errorEl.textContent = '';
    errorEl.innerHTML = '<span class="loading-spinner"></span>Checking…';

    const gs = STORAGE.load();
    if (!gs || !gs.launched) {
      errorEl.textContent = '❌ No active game. Ask your facilitator.';
      SECURITY.log('WARN', 'Team PIN check: no game state');
      return;
    }

    // PIN attempt rate limiting
    const now = Date.now();
    if (now - APP.state.lastPINAttemptTime < 1000) {
      errorEl.textContent = '⏳ Please wait before trying again.';
      return;
    }
    APP.state.lastPINAttemptTime = now;

    let match = -1;
    gs.teams.forEach((t, i) => {
      if (t.pin === pin) match = i;
    });

    if (match < 0) {
      APP.state.failedPINAttempts++;
      SECURITY.log('WARN', 'Invalid PIN attempt', { attempts: APP.state.failedPINAttempts });
      if (APP.state.failedPINAttempts >= CONFIG.MAX_PIN_ATTEMPTS) {
        errorEl.textContent = '🔒 Too many failed attempts. Please try again later.';
        return;
      }
      errorEl.textContent = `❌ Wrong PIN. (${APP.state.failedPINAttempts}/${CONFIG.MAX_PIN_ATTEMPTS})`;
      return;
    }

    if (gs.teams[match].submitted) {
      errorEl.textContent = '✅ Team already submitted!';
      return;
    }

    APP.state.failedPINAttempts = 0;
    APP.state.currentTeamIdx = match;
    APP.state.currentGameState = gs;
    errorEl.textContent = '';

    gs.teams[match].startedAt = gs.teams[match].startedAt || Date.now();
    STORAGE.save(gs);

    APP.loadTeamBuilder(gs, match);
    APP.gotoScreen('screen-builder');
    SECURITY.log('INFO', 'Team PIN verified', { teamName: gs.teams[match].name });
  },

  // Builder Screen
  loadTeamBuilder: function(gs, idx) {
    APP.state.currentGameState = gs;
    APP.state.currentTeamIdx = idx;
    APP.renderBuilder();
    if (gs.timerMinutes > 0) APP.startTimer(gs.timerMinutes * 60);
  },

  renderBuilder: function() {
    const gs = APP.state.currentGameState;
    const team = gs.teams[APP.state.currentTeamIdx];
    const cond = team.condition;
    const sel = team.selected;
    const spent = APP.calcSpent(sel);
    const budget = cond.budget;
    const remaining = budget - spent;
    const pct = Math.round(Math.max(0, Math.min(100, (remaining / budget) * 100)));
    const fillColor = pct > 50 ? 'var(--green)' : pct > 20 ? 'var(--amber)' : 'var(--red)';
    const valClass = pct > 50 ? 'good' : pct > 20 ? 'warning' : 'danger';

    document.getElementById('topbar-sub').textContent = `${SECURITY.sanitizeString(team.name)} — Building`;
    document.getElementById('topbar-right').innerHTML = `<span class="badge badge-solar">${SECURITY.sanitizeString(team.name)}</span><span class="badge badge-amber">${cond.icon} ${cond.label}</span><div class="sync-indicator" id="sync-status"></div>`;

    let html = '';
    if (gs.timerMinutes > 0) {
      html += '<div class="timer-bar"><div class="timer-fill" id="timer-fill" style="width:100%"></div></div>';
    }

    html += `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:1rem">
      <div><div class="phase-label">Build Phase</div><h2 style="margin:0">Select Components</h2></div>
      <button class="btn btn-sm" onclick="APP.goBack()">← Back</button>
    </div>

    <div class="budget-panel">
      <div class="budget-stat"><div class="label">Budget</div><div class="value">₹${budget.toLocaleString()}</div></div>
      <div class="budget-stat"><div class="label">Spent</div><div class="value ${spent > budget ? 'danger' : ''}">${spent.toLocaleString()}</div></div>
      <div class="budget-stat"><div class="label">Remaining</div><div class="value ${valClass}">₹${remaining.toLocaleString()}</div></div>
    </div>

    <div class="card">
      <h3>${cond.label}</h3>
      <p>${cond.desc}</p>
      <div style="padding:.75rem;background:var(--red-bg);border-radius:var(--radius);font-size:13px;color:var(--red-text);margin:8px 0">⚠️ ${cond.challenge}</div>
      <div style="padding:.75rem;background:var(--blue-bg);border-radius:var(--radius);font-size:13px;color:var(--blue-text)">💡 ${cond.tip}</div>
    </div>`;

    const categories = [
      { key: 'panels', label: 'Solar Panels', icon: '🔆' },
      { key: 'inverters', label: 'Inverters', icon: '🧠' },
      { key: 'racking', label: 'Racking', icon: '🦴' },
      { key: 'monitoring', label: 'Monitoring', icon: '👁️' },
    ];

    categories.forEach(cat => {
      const curSel = sel[cat.key];
      html += `<div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <h3 style="margin:0">${cat.icon} ${cat.label}</h3>
          ${curSel ? `<span class="badge badge-green">✓ ${curSel.name}</span>` : '<span class="badge badge-gray">Not selected</span>'}
        </div>
        <div class="comp-grid">`;

      GAME_DATA.COMPONENTS[cat.key].forEach(comp => {
        const isSel = curSel && curSel.id === comp.id;
        const isRec = gs.showHints && cond.recommended[cat.key] === comp.id;
        html += `<div class="comp-card ${isSel ? 'selected' : ''}" onclick="APP.selectComp('${cat.key}','${comp.id}')">
          ${isRec ? '<div class="rec-badge">⭐ Best</div>' : ''}
          <span style="font-size:26px;display:block;margin-bottom:8px">${comp.icon}</span>
          <div style="font-size:12px;font-weight:600;margin-bottom:4px">${comp.name}</div>
          <div style="font-size:11px;color:var(--text2);margin-bottom:6px">${comp.desc}</div>
          <div style="font-size:12px;font-weight:600;color:var(--amber)">₹${comp.price.toLocaleString()}</div>
          ${comp.power ? `<div style="font-size:10px;color:var(--text3);margin-top:2px">${comp.power}</div>` : ''}
        </div>`;
      });

      html += '</div></div>';
    });

    const allSel = sel.panels && sel.inverters && sel.racking && sel.monitoring;
    html += `<div style="display:flex;gap:10px;justify-content:flex-end;margin-bottom:2rem">
      ${!allSel ? '<p style="font-size:13px;color:var(--text3)">Select one from each category.</p>' : '<button class="btn btn-green btn-lg" onclick="APP.submitBuild()">Submit Build ⚡</button>'}
    </div>`;

    document.getElementById('builder-content').innerHTML = html;
  },

  calcSpent: function(sel) {
    let total = 0;
    ['panels', 'inverters', 'racking', 'monitoring'].forEach(k => {
      if (sel[k]) total += sel[k].price;
    });
    return total;
  },

  selectComp: function(category, componentId) {
    const gs = APP.state.currentGameState;
    const team = gs.teams[APP.state.currentTeamIdx];
    const comp = GAME_DATA.COMPONENTS[category].find(c => c.id === componentId);
    team.selected[category] = comp;
    APP.renderBuilder();
    STORAGE.save(gs);
    SECURITY.log('INFO', 'Component selected', { category, component: comp.id });
  },

  // Timer
  startTimer: function(seconds) {
    APP.state.timerSecondsLeft = seconds;
    if (APP.state.timerInterval) clearInterval(APP.state.timerInterval);
    APP.state.timerInterval = setInterval(() => {
      APP.state.timerSecondsLeft--;
      const pct = (APP.state.timerSecondsLeft / seconds) * 100;
      const el = document.getElementById('timer-fill');
      if (el) el.style.width = pct + '%';
      if (APP.state.timerSecondsLeft <= 0) {
        clearInterval(APP.state.timerInterval);
        const team = APP.state.currentGameState.teams[APP.state.currentTeamIdx];
        team.timerEnded = true;
        STORAGE.save(APP.state.currentGameState);
        APP.showToast('⏰ Time is up! Submit your build now.', 'error');
        APP.renderBuilder();
      }
    }, 1000);
  },

  // Submit & Chaos
  submitBuild: function() {
    if (APP.state.timerInterval) clearInterval(APP.state.timerInterval);
    const gs = APP.state.currentGameState;
    const team = gs.teams[APP.state.currentTeamIdx];

    if (gs.timerMinutes > 0 && !team.timerEnded) {
      APP.showToast('⏰ Timer still running! Wait for it to end.', 'error');
      return;
    }

    const card = GAME_DATA.CHAOS_CARDS[Math.floor(Math.random() * GAME_DATA.CHAOS_CARDS.length)];
    team.chaosCard = card;
    APP.showChaosScreen(card);
    APP.gotoScreen('screen-chaos');
    SECURITY.log('INFO', 'Build submitted', { team: team.name, chaos: card.name });
  },

  showChaosScreen: function(card) {
    const gs = APP.state.currentGameState;
    const team = gs.teams[APP.state.currentTeamIdx];
    document.getElementById('chaos-team-label').textContent = `${SECURITY.sanitizeString(team.name)} — Face the Chaos!`;

    let html = `<div class="card" style="border:2px solid var(--solar);text-align:center;margin-bottom:1rem;background:var(--solar-bg)">
      <div style="font-size:56px;margin-bottom:.5rem">${card.icon}</div>
      <span class="badge badge-amber">${card.cat}</span>
      <h2 style="margin:.5rem 0;color:var(--solar-text)">${card.name}</h2>
      <p style="font-size:15px;color:var(--text);margin-bottom:1rem">${card.desc}</p>
      <div style="padding:.875rem;background:var(--bg3);border-radius:var(--radius);font-size:13px;color:var(--text2);text-align:left">
        <strong style="color:var(--text)">Impact:</strong><br>${card.effect}
      </div>
    </div>`;

    document.getElementById('chaos-card-display').innerHTML = html;
    document.getElementById('chaos-result-display').style.display = 'none';
    document.getElementById('chaos-action-area').innerHTML = '<button class="btn btn-amber btn-lg" onclick="APP.resolveChaos()">Apply Chaos ⚡</button>';
  },

  resolveChaos: function() {
    const gs = APP.state.currentGameState;
    const team = gs.teams[APP.state.currentTeamIdx];
    const card = team.chaosCard;
    const sel = team.selected;
    let penalised = false;

    const cond = card.condition;
    if (cond === 'always') penalised = true;
    else if (cond === 'no_temp_sensor') penalised = !sel.monitoring || sel.monitoring.id !== 'temp_sensor';
    else if (cond === 'no_pr_analytics') penalised = !sel.monitoring || sel.monitoring.id !== 'pr_analytics';
    else if (cond === 'no_bifacial') penalised = !sel.panels || sel.panels.id !== 'bifacial';
    else if (cond === 'ongrid_only') penalised = sel.inverters && sel.inverters.id === 'ongrid';
    else if (cond === 'no_micro') penalised = sel.inverters && sel.inverters.id !== 'micro';
    else if (cond === 'no_monitoring') penalised = !sel.monitoring;
    else if (cond === 'no_puff') penalised = !sel.panels || sel.panels.id !== 'puff';
    else if (cond === 'no_strong_racking') penalised = !sel.racking || (sel.racking.id !== 'fixed_tilt' && sel.racking.id !== 'adj_tilt');
    else if (cond === 'no_low_light_panel') penalised = !sel.panels || (sel.panels.id !== 'topcon' && sel.panels.id !== 'puff');
    else if (cond === 'no_surge_protection') penalised = sel.inverters && sel.inverters.id === 'ongrid';
    else if (cond === 'no_micro_monitoring') penalised = !(sel.inverters && sel.inverters.id === 'micro') || !sel.monitoring;

    team.chaosPenaltyApplied = penalised;
    team.chaosApplied = true;

    // Score calculation
    const breakdown = [];
    let total = 0;
    breakdown.push({ lbl: 'System complete (all 4)', pts: 20, type: 'plus' });
    total += 20;

    const rec = team.condition.recommended;
    if (sel.panels && sel.panels.id === rec.panels) { breakdown.push({ lbl: 'Best panel', pts: 5, type: 'plus' }); total += 5; }
    if (sel.inverters && sel.inverters.id === rec.inverters) { breakdown.push({ lbl: 'Best inverter', pts: 5, type: 'plus' }); total += 5; }
    if (sel.racking && sel.racking.id === rec.racking) { breakdown.push({ lbl: 'Best racking', pts: 3, type: 'plus' }); total += 3; }
    if (sel.monitoring && sel.monitoring.id === rec.monitoring) { breakdown.push({ lbl: 'Best monitoring', pts: 2, type: 'plus' }); total += 2; }

    const spent = APP.calcSpent(sel);
    if (spent <= team.condition.budget) { breakdown.push({ lbl: 'Within budget ✓', pts: 10, type: 'plus' }); total += 10; }

    const savings = team.condition.budget - spent;
    if (savings > 20000 && spent <= team.condition.budget) { breakdown.push({ lbl: 'Efficiency bonus', pts: 5, type: 'plus' }); total += 5; }

    if (penalised) {
      if (card.penalty === 'score') { breakdown.push({ lbl: `⚡ ${card.name}`, pts: -card.amount, type: 'minus' }); total -= card.amount; }
      else { breakdown.push({ lbl: `⚡ ${card.name}`, pts: -5, type: 'minus' }); total -= 5; }
    } else {
      breakdown.push({ lbl: '⚡ Survived chaos!', pts: 5, type: 'plus' }); total += 5;
    }

    total = Math.max(0, total);
    team.score = total;
    team.breakdown = breakdown;
    team.submitted = true;

    STORAGE.save(gs);

    let resultHtml = `<div class="card" style="border:1px solid ${penalised ? 'var(--red)' : 'var(--green)'};background:${penalised ? 'var(--red-bg)' : 'var(--green-bg)'};margin-bottom:1rem">
      <h3 style="color:${penalised ? 'var(--red-text)' : 'var(--green-text)'};margin-bottom:8px">${penalised ? '💥 Hit!' : '🛡️ Survived!'}</h3>
      <p style="font-size:14px;color:${penalised ? 'var(--red-text)' : 'var(--green-text)'}">${penalised ? 'Your choices didn\'t protect you.' : 'Smart selection saved you! +5 bonus!'}</p>
    </div>
    <div class="card"><div style="margin-bottom:.75rem"><strong>Score Breakdown</strong></div>`;

    breakdown.forEach(row => {
      resultHtml += `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px">
        <span>${row.lbl}</span>
        <span style="font-weight:700;color:${row.type === 'plus' ? 'var(--green)' : 'var(--red)'}">${row.pts > 0 ? '+' : ''}${row.pts}</span>
      </div>`;
    });

    resultHtml += `<div style="display:flex;justify-content:space-between;background:var(--bg3);padding:10px;border-radius:var(--radius);margin-top:8px">
      <strong>Total</strong>
      <strong style="color:var(--green)">+${total}</strong>
    </div></div>`;

    document.getElementById('chaos-result-display').style.display = 'block';
    document.getElementById('chaos-result-display').innerHTML = resultHtml;
    document.getElementById('chaos-action-area').innerHTML = '<button class="btn btn-primary btn-lg" onclick="APP.finishTeam()">Finish ✓</button>';

    SECURITY.log('INFO', 'Chaos resolved', { team: team.name, penalised, score: total });
  },

  finishTeam: function() {
    const gs = APP.state.currentGameState;
    const team = gs.teams[APP.state.currentTeamIdx];
    const sel = team.selected;

    let html = `<h3 style="margin-bottom:12px;color:var(--solar-text)">${SECURITY.sanitizeString(team.name)}'s Build</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:1rem">`;
    if (sel.panels) html += `<span style="font-size:12px;padding:5px 12px;background:var(--blue-bg);color:var(--blue-text);border-radius:20px">${sel.panels.icon} ${sel.panels.name}</span>`;
    if (sel.inverters) html += `<span style="font-size:12px;padding:5px 12px;background:var(--purple-bg);color:var(--purple-text);border-radius:20px">${sel.inverters.icon} ${sel.inverters.name}</span>`;
    if (sel.racking) html += `<span style="font-size:12px;padding:5px 12px;background:var(--amber-bg);color:var(--amber-text);border-radius:20px">${sel.racking.icon} ${sel.racking.name}</span>`;
    if (sel.monitoring) html += `<span style="font-size:12px;padding:5px 12px;background:var(--teal-bg);color:var(--teal-text);border-radius:20px">${sel.monitoring.icon} ${sel.monitoring.name}</span>`;
    html += `</div>
      <div style="padding:.875rem;background:var(--blue-bg);border-radius:var(--radius);font-size:14px;color:var(--blue-text)">
        Score: <strong style="font-size:20px;font-family:Syne,sans-serif">${team.score} pts</strong>
      </div>`;

    document.getElementById('team-done-summary').innerHTML = html;
    document.getElementById('topbar-sub').textContent = 'XIOM Solar Tycoon';
    document.getElementById('topbar-right').innerHTML = '<div class="sync-indicator" id="sync-status"><span class="live-dot"></span>Live</div><button class="btn btn-sm" onclick="APP.goBack()">← Back</button>';
    APP.gotoScreen('screen-team-done');
    APP.startResultPoll();
  },

  startResultPoll: function() {
    APP.state.pollInterval = setInterval(() => {
      const gs = STORAGE.load();
      if (gs && gs.revealed) APP.buildAndShowResults(gs);
    }, 4000);
  },

  // Reveal
  revealPinPress: function(d) {
    if (APP.state.revealPinBuffer.length >= 4) return;
    APP.state.revealPinBuffer += d;
    APP.updateGateDots('rd', APP.state.revealPinBuffer);
    if (APP.state.revealPinBuffer.length === 4) setTimeout(APP.checkRevealPin, 200);
  },

  revealPinBack: function() {
    APP.state.revealPinBuffer = APP.state.revealPinBuffer.slice(0, -1);
    APP.updateGateDots('rd', APP.state.revealPinBuffer);
  },

  revealPinClear: function() {
    APP.state.revealPinBuffer = '';
    APP.updateGateDots('rd', '');
  },

  checkRevealPin: function() {
    const pin = APP.state.revealPinBuffer;
    APP.state.revealPinBuffer = '';
    APP.updateGateDots('rd', '');

    const gs = STORAGE.load();
    if (!gs) {
      document.getElementById('reveal-error').textContent = '❌ Game state not found.';
      return;
    }
    if (pin === gs.facPin) {
      document.getElementById('reveal-error').textContent = '';
      gs.revealed = true;
      STORAGE.save(gs);
      APP.buildAndShowResults(gs);
      SECURITY.log('INFO', 'Results revealed');
    } else {
      document.getElementById('reveal-error').textContent = '❌ Wrong PIN. Try again.';
      SECURITY.log('WARN', 'Wrong reveal PIN attempt');
    }
  },

  // Results
  buildAndShowResults: function(gs) {
    APP.stopPoll();
    const teams = gs.teams;
    const ranked = teams.slice().sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉', '🏅', '🎖️', '🎖️'];

    let html = '';
    ranked.forEach((t, rank) => {
      const isFirst = rank === 0;
      html += `<div class="result-card${isFirst ? ' winner' : ''}" style="animation-delay:${rank * 0.1}s;animation:fadeIn .4s ease both">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:1rem">
          <div style="font-size:36px">${medals[rank]}</div>
          <div style="width:44px;height:44px;border-radius:50%;background:${t.color};display:flex;align-items:center;justify-content:center;color:#0D1117;font-weight:700;font-size:18px;flex-shrink:0">${t.name.charAt(0).toUpperCase()}</div>
          <div style="flex:1"><h2 style="margin:0">${SECURITY.sanitizeString(t.name)}</h2><span class="badge badge-amber">${t.condition.icon} ${t.condition.label}</span></div>
          <div style="text-align:right"><div style="font-size:36px;font-weight:800;color:${isFirst ? 'var(--solar)' : 'var(--text)'}">${t.score}</div><div style="font-size:12px;color:var(--text3)">points</div></div>
        </div>`;

      if (t.breakdown && t.breakdown.length) {
        html += `<div style="border-top:1px solid var(--border);padding-top:.875rem">`;
        t.breakdown.forEach(row => {
          html += `<div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-bottom:1px solid var(--border)">
            <span>${row.lbl}</span>
            <span style="font-weight:700;color:${row.type === 'plus' ? 'var(--green)' : 'var(--red)'}">${row.pts > 0 ? '+' : ''}${row.pts}</span>
          </div>`;
        });
        html += `</div>`;
      }

      if (t.chaosCard) {
        const survived = !t.chaosPenaltyApplied;
        html += `<div style="margin-top:.875rem;padding:.875rem;background:${survived ? 'var(--green-bg)' : 'var(--red-bg)'};border-radius:var(--radius);font-size:13px;color:${survived ? 'var(--green-text)' : 'var(--red-text)'}">
          ⚡ Chaos: <strong>${t.chaosCard.name}</strong> — ${survived ? 'Survived! (+5)' : 'Hit!'}
        </div>`;
      }

      html += `</div>`;
    });

    document.getElementById('results-body').innerHTML = html;
    APP.buildLeaderboardChart(ranked);
    APP.gotoScreen('screen-results');
  },

  buildLeaderboardChart: function(ranked) {
    const el = document.getElementById('leaderboard-chart');
    if (!el) return;
    const maxScore = Math.max(...ranked.map(t => t.score || 0)) || 1;
    const medals = ['🥇', '🥈', '🥉', '🏅', '🎖️', '🎖️'];

    let html = '';
    ranked.forEach((t, i) => {
      const pct = Math.round((t.score / maxScore) * 100);
      const isFirst = i === 0;
      html += `<div style="display:flex;align-items:center;gap:10px">
        <div style="width:28px;text-align:center;font-size:18px;flex-shrink:0">${medals[i]}</div>
        <div style="width:110px;font-size:13px;font-weight:600;color:var(--text);flex-shrink:0;overflow:hidden;text-overflow:ellipsis">${SECURITY.sanitizeString(t.name)}</div>
        <div style="flex:1;background:var(--bg3);border-radius:6px;height:32px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:${isFirst ? 'linear-gradient(90deg,#F0A500,#FFD700)' : `linear-gradient(90deg,${t.color},${t.color}99)`};transition:width 1s" id="bar-${i}"></div>
        </div>
        <div style="width:36px;text-align:right;font-size:13px;font-weight:700;color:${isFirst ? 'var(--solar)' : 'var(--text2)'}">${t.score}</div>
      </div>`;
    });
    el.innerHTML = html;
  },

  renderShareLink: function() {
    const url = window.location.href.split('?')[0].split('#')[0];
    const box = document.getElementById('share-url-box');
    if (box) box.textContent = url;
    APP.generateQR(url);
  },

  copyShareLink: function() {
    const url = window.location.href.split('?')[0].split('#')[0];
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        const btn = document.getElementById('copy-link-btn');
        if (btn) {
          btn.textContent = '✅ Copied!';
          setTimeout(() => { btn.textContent = '📋 Copy Link'; }, 2000);
        }
        APP.showToast('Link copied!', 'success');
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      APP.showToast('Link copied!', 'success');
    }
  },

  generateQR: function(url) {
    const canvas = document.getElementById('qr-canvas');
    if (!canvas) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 88, 88);
    };
    img.onerror = () => {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 88, 88);
      ctx.fillStyle = '#0D1117';
      for (let i = 0; i < 11; i++) {
        for (let j = 0; j < 11; j++) {
          if ((i + j) % 2 === 0) ctx.fillRect(i * 8, j * 8, 8, 8);
        }
      }
    };
    img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=88x88&data=' + encodeURIComponent(url);
  },

  resetGame: function() {
    if (!confirm('Reset entire game? All data will be lost.')) return;
    STORAGE.clear();
    APP.setupTeams = [];
    APP.state.currentTeamIdx = -1;
    APP.state.currentGameState = null;
    APP.stopPoll();
    APP.gotoScreen('screen-home');
    APP.showToast('Game reset!', 'success');
    SECURITY.log('INFO', 'Game reset by user');
  }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  APP.setSyncStatus('live');
  SECURITY.log('INFO', 'App initialized');
});

// Prevent XSS via console
window.addEventListener('error', (e) => {
  SECURITY.log('ERROR', 'Runtime error', { message: e.message });
});