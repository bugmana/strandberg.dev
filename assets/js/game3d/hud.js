import * as THREE from 'three';
import { ACTIONS, ICONS, LOADING_TIPS, MAX_LEVEL, isTouchDevice } from './config.js';
import { input } from './input.js';
import { Minimap } from './minimap.js';

export class HUD3D {
  constructor() {
    this._isMobile = isTouchDevice();
    this._bubblesContainer = document.getElementById('speech-bubbles-container');
    this._activeBubbles = [];
    this._bubbleVec = new THREE.Vector3();

    this._zoneEl = document.getElementById('zone-name');
    this._zoneText = document.getElementById('zone-text');
    this._zoneSub = document.getElementById('zone-sub');
    this._zoneTimeout = null;

    this._hpFill = document.getElementById('player-hp-fill');
    this._hpText = document.getElementById('player-hp-text');
    this._mpFill = document.getElementById('player-mp-fill');
    this._mpText = document.getElementById('player-mp-text');
    this._lastPlayerState = '';

    this._playerFrame = document.getElementById('player-frame');
    this._playerPortrait = document.getElementById('player-portrait');
    this._playerLevel = document.getElementById('player-level');
    if (this._playerPortrait) {
      this._playerPortrait.innerHTML = ICONS.shield;
    }

    this._xpFill = document.getElementById('xp-bar-fill');
    this._xpText = document.getElementById('xp-bar-text');

    this._targetFrame = document.getElementById('target-frame');
    this._targetName = document.getElementById('target-name');
    this._targetLevel = document.getElementById('target-level');
    this._targetPortrait = document.getElementById('target-portrait');
    this._targetHpFill = document.getElementById('target-hp-fill');
    this._targetHpText = document.getElementById('target-hp-text');
    this._currentTarget = null;

    this._chatEl = document.getElementById('chat-messages');
    this._chatInput = document.getElementById('chat-input');
    if (this._chatInput) {
      this._chatInput.placeholder = this._isMobile
        ? 'Tap here to chat...'
        : 'Press Enter or click to chat...';
    }

    this._interactEl = document.getElementById('interact-prompt');
    this._btnMobileInteract = document.getElementById('btn-mobile-interact');
    this._lastPromptState = '';

    this._dialogueBox = document.getElementById('dialogue-box');
    this._dialogueName = document.getElementById('dialogue-npc-name');
    this._dialogueText = document.getElementById('dialogue-text');
    document.getElementById('dialogue-close')?.addEventListener('click', () => this.closeDialogue());

    this._loadingScreen = document.getElementById('loading-screen');
    this._loadingFill = document.getElementById('loading-bar-fill');
    this._loadingStatus = document.getElementById('loading-status');
    this._loadingTip = document.getElementById('loading-tip');
    if (this._loadingTip) {
      const idx = Math.floor(Math.random() * LOADING_TIPS.length);
      this._loadingTip.textContent = LOADING_TIPS[idx];
    }

    this._minimap = new Minimap(document.getElementById('minimap-canvas'));

    this._deathOverlay = document.getElementById('death-overlay');
    this._onReleaseCallback = null;
    document.getElementById('btn-release')?.addEventListener('click', () => {
      if (this._onReleaseCallback) {
        this._onReleaseCallback();
      }
    });

    this.player = null;
    this._buildActionBar();
    this._bindChatEvents();
  }

  get isDialogueOpen() {
    return !this._dialogueBox.classList.contains('hidden');
  }

  get isChatInputActive() {
    return Boolean(this._chatInput && document.activeElement === this._chatInput);
  }

  get currentTarget() {
    return this._currentTarget;
  }

  _bindChatEvents() {
    window.addEventListener('keydown', e => {
      if (e.key !== 'Enter') {
        return;
      }
      if (this.isChatInputActive) {
        const text = this._chatInput.value.trim();
        if (text) {
          if (text.startsWith('/')) {
            this._processChatCommand(text);
          } else {
            this.addChat(`You: ${text}`);
            if (this.player?.group) {
              this.spawnSpeechBubble('player', this.player.group, text);
            }
          }
        }
        this._chatInput.value = '';
        this._chatInput.blur();
      } else {
        this._chatInput?.focus();
        e.preventDefault();
      }
    });

    this._chatEl?.addEventListener('click', () => {
      if (this._isMobile && !this.isChatInputActive) {
        this._chatInput?.focus();
      }
    });
  }

  setLoadingProgress(pct, status) {
    if (this._loadingFill) {
      this._loadingFill.style.width = `${pct}%`;
    }
    if (this._loadingStatus && status) {
      this._loadingStatus.textContent = status;
    }
  }

  hideLoading() {
    this._loadingScreen.classList.add('fade-out');
    setTimeout(() => {
      this._loadingScreen.style.display = 'none';
    }, 900);
  }

  showZone(name, subName = 'Elwynn Forest') {
    this._zoneText.textContent = name;
    this._zoneSub.textContent = subName;
    this._zoneEl.classList.add('visible');
    clearTimeout(this._zoneTimeout);
    this._zoneTimeout = setTimeout(() => this._zoneEl.classList.remove('visible'), 4000);
  }

  updatePlayer(hp, maxHp, mp, maxMp) {
    const rHp = Math.round(hp);
    const rMp = Math.round(mp);
    const key = `${rHp}/${maxHp}|${rMp}/${maxMp}`;
    if (key === this._lastPlayerState) {
      return;
    }
    this._lastPlayerState = key;

    this._hpFill.style.width = `${(hp / maxHp) * 100}%`;
    this._mpFill.style.width = `${(mp / maxMp) * 100}%`;
    this._hpText.textContent = `${rHp} / ${maxHp}`;
    this._mpText.textContent = `${rMp} / ${maxMp}`;
  }

  setTarget(npc) {
    this._currentTarget = npc;
    if (!npc) {
      this._targetFrame.classList.add('hidden');
      return;
    }
    this._targetFrame.classList.remove('hidden');
    this._targetName.textContent = npc.name;
    this._targetLevel.textContent = `Lv ${npc.def.level}`;
    this._targetPortrait.innerHTML = ICONS[npc.def.icon] || '';
    this._targetPortrait.className = `unit-portrait ${npc.def.portraitClass || 'class-generic'}`;
    this.updateTargetHp(npc.hp, npc.maxHp);
  }

  updateTargetHp(hp, maxHp) {
    const clamped = Math.max(0, Math.round(hp));
    this._targetHpFill.style.width = `${(clamped / maxHp) * 100}%`;
    this._targetHpText.textContent = `${clamped} / ${maxHp}`;
  }

  showInteractPrompt(show, isHostile = false) {
    const stateKey = show ? (isHostile ? 'hostile' : 'friendly') : 'hidden';
    if (stateKey === this._lastPromptState) {
      return;
    }
    this._lastPromptState = stateKey;

    if (this._btnMobileInteract) {
      this._btnMobileInteract.innerHTML = show && isHostile ? ICONS.sword : ICONS.talk;
    }

    if (show) {
      this._interactEl.innerHTML = isHostile
        ? this._isMobile
          ? 'Tap sword to attack'
          : 'Press <kbd>F</kbd> or Right-Click to attack'
        : this._isMobile
          ? 'Tap chat to speak'
          : 'Press <kbd>F</kbd> or Right-Click to speak';
      this._interactEl.classList.remove('hidden');
    } else {
      this._interactEl.classList.add('hidden');
    }
  }

  showDeathScreen(onRelease) {
    this._deathOverlay.classList.remove('hidden');
    document.body.classList.add('dead');
    this._onReleaseCallback = onRelease;
  }

  hideDeathScreen() {
    this._deathOverlay.classList.add('hidden');
    document.body.classList.remove('dead');
    this._onReleaseCallback = null;
  }

  updatePlayerLevel(level) {
    if (!this._playerLevel) {
      return;
    }
    if (level >= MAX_LEVEL) {
      this._playerLevel.textContent = `Lv ${level} (Elite)`;
      this._playerFrame?.classList.add('elite-frame');
    } else {
      this._playerLevel.textContent = `Lv ${level}`;
      this._playerFrame?.classList.remove('elite-frame');
    }
  }

  updateXpBar(xp, maxXp) {
    if (!this._xpFill || !this._xpText) {
      return;
    }
    if (maxXp === 0) {
      this._xpFill.style.width = '100%';
      this._xpText.textContent = 'Level Cap Reached';
    } else {
      const pct = Math.min(100, Math.max(0, (xp / maxXp) * 100));
      this._xpFill.style.width = `${pct}%`;
      this._xpText.textContent = `XP: ${xp} / ${maxXp}`;
    }
  }

  flashLevelUp() {
    if (!this._playerPortrait) {
      return;
    }
    this._playerPortrait.classList.add('level-up-flash');
    setTimeout(() => this._playerPortrait.classList.remove('level-up-flash'), 1500);
  }

  showDialogue(npcName, text) {
    this._dialogueName.textContent = npcName;
    this._dialogueText.textContent = text;
    this._dialogueBox.classList.remove('hidden');
  }

  closeDialogue() {
    this._dialogueBox.classList.add('hidden');
  }

  addChat(text, type = 'normal') {
    const existing = this._chatEl.querySelectorAll('.chat-line');
    if (existing.length >= 30) {
      existing[0].remove();
    }
    const el = document.createElement('div');
    el.className = `chat-line ${type}`;
    el.textContent = text;
    this._chatEl.appendChild(el);
    this._chatEl.scrollTop = this._chatEl.scrollHeight;
    setTimeout(() => el.remove(), 12000);
  }

  _processChatCommand(text) {
    const lower = text.toLowerCase();
    if (lower.startsWith('/help')) {
      this.addChat('Commands: /help, /roll, /resume, /clear', 'sys');
    } else if (lower.startsWith('/roll')) {
      const roll = Math.floor(Math.random() * 100) + 1;
      this.addChat(`You roll ${roll} (1-100).`, 'sys');
    } else if (lower.startsWith('/resume') || lower.startsWith('/about')) {
      window.location.href = '/resume/';
    } else if (lower.startsWith('/clear')) {
      this._chatEl.innerHTML = '';
    } else {
      this.addChat('Unknown command. Type /help.', 'err');
    }
  }

  spawnSpeechBubble(entityId, entityGroup, text) {
    const existingIndex = this._activeBubbles.findIndex(b => b.id === entityId);
    if (existingIndex !== -1) {
      this._activeBubbles[existingIndex].el.remove();
      clearTimeout(this._activeBubbles[existingIndex].timeoutId);
      this._activeBubbles.splice(existingIndex, 1);
    }

    const el = document.createElement('div');
    el.className = 'speech-bubble';
    el.textContent = text;
    this._bubblesContainer.appendChild(el);
    setTimeout(() => el.classList.add('visible'), 20);

    const timeoutId = setTimeout(() => {
      el.classList.remove('visible');
      setTimeout(() => {
        el.remove();
        const idx = this._activeBubbles.findIndex(b => b.el === el);
        if (idx !== -1) {
          this._activeBubbles.splice(idx, 1);
        }
      }, 250);
    }, 4000);

    this._activeBubbles.push({ id: entityId, el, group: entityGroup, timeoutId });
  }

  updateSpeechBubbles(camera) {
    if (this._activeBubbles.length === 0) {
      return;
    }
    const v = this._bubbleVec;
    for (const b of this._activeBubbles) {
      b.group.getWorldPosition(v);
      v.y += 2.4;
      v.project(camera);

      if (v.z > 1) {
        b.el.style.display = 'none';
      } else {
        b.el.style.display = 'block';
        b.el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
        b.el.style.top = `${(v.y * -0.5 + 0.5) * window.innerHeight}px`;
      }
    }
  }

  drawMinimap(playerPos, playerYaw, npcs) {
    this._minimap.draw(playerPos, playerYaw, npcs);
  }

  _buildActionBar() {
    const slotsEl = document.getElementById('action-slots');
    slotsEl.innerHTML = '';
    this._slotEls = [];
    this._cooldowns = new Array(ACTIONS.length).fill(0);

    ACTIONS.forEach((action, i) => {
      const slot = document.createElement('div');
      slot.className = 'action-slot';
      slot.title = `${action.name} (${i + 1})${action.energy > 0 ? ` — ${action.energy} Energy` : ''}`;

      const iconSpan = document.createElement('span');
      iconSpan.className = 'slot-icon';
      iconSpan.innerHTML = ICONS[action.icon] || '';

      const cdOverlay = document.createElement('div');
      cdOverlay.className = 'slot-cooldown';

      const cdText = document.createElement('span');
      cdText.className = 'slot-cd-text';

      const keySpan = document.createElement('span');
      keySpan.className = 'slot-key';
      keySpan.textContent = i + 1;

      slot.append(iconSpan, cdOverlay, cdText, keySpan);
      slot.addEventListener('click', () => {
        input.actionSlot = i + 1;
      });
      slotsEl.appendChild(slot);
      this._slotEls.push({ slot, cdOverlay, cdText, active: false });
    });
  }

  triggerAction(slotIndex) {
    if (slotIndex < 0 || slotIndex >= ACTIONS.length || this._cooldowns[slotIndex] > 0) {
      return null;
    }
    const action = ACTIONS[slotIndex];
    if (this.player && action.energy > 0 && this.player.mp < action.energy) {
      this.addChat('Not enough energy.', 'err');
      return null;
    }
    this._cooldowns[slotIndex] = action.cd;
    this._slotEls[slotIndex].slot.classList.add('action-active');
    setTimeout(() => this._slotEls[slotIndex].slot.classList.remove('action-active'), 150);
    return action;
  }

  updateCooldowns(delta) {
    for (let i = 0; i < ACTIONS.length; i++) {
      const el = this._slotEls[i];
      if (this._cooldowns[i] > 0) {
        this._cooldowns[i] = Math.max(0, this._cooldowns[i] - delta);
        const pct = (this._cooldowns[i] / ACTIONS[i].cd) * 100;
        el.cdOverlay.style.height = `${pct}%`;
        el.cdText.textContent = this._cooldowns[i] > 0 ? this._cooldowns[i].toFixed(1) : '';
        if (!el.active) {
          el.slot.classList.add('on-cooldown');
          el.active = true;
        }
      } else if (el.active) {
        el.cdOverlay.style.height = '0%';
        el.cdText.textContent = '';
        el.slot.classList.remove('on-cooldown');
        el.active = false;
      }
    }
  }
}
