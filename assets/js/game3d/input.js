import { ICONS, isTouchDevice } from './config.js';

export const input = {
  forward: false,
  back: false,
  turnLeft: false,
  turnRight: false,
  strafeLeft: false,
  strafeRight: false,
  running: false,
  interact: false,
  jump: false,
  cameraYaw: 0,
  isSteering: false,
  actionSlot: 0,
};

let interactConsumed = false;

export function clearMovementInput() {
  input.forward = false;
  input.back = false;
  input.turnLeft = false;
  input.turnRight = false;
  input.strafeLeft = false;
  input.strafeRight = false;
  input.running = false;
  input.jump = false;
}

window.addEventListener('blur', () => {
  clearMovementInput();
  input.interact = false;
  interactConsumed = false;
});

window.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    clearMovementInput();
    return;
  }

  if (document.activeElement && document.activeElement.tagName === 'INPUT') {
    return;
  }

  const key = e.key.toLowerCase();
  switch (key) {
    case 'w':
    case 'arrowup':
      input.forward = true;
      break;
    case 's':
    case 'arrowdown':
      input.back = true;
      break;
    case 'a':
    case 'arrowleft':
      input.turnLeft = true;
      break;
    case 'd':
    case 'arrowright':
      input.turnRight = true;
      break;
    case 'q':
      input.strafeLeft = true;
      break;
    case 'e':
      input.strafeRight = true;
      break;
    case 'f':
      if (!interactConsumed) {
        input.interact = true;
        interactConsumed = true;
      }
      break;
    case 'shift':
      input.running = true;
      break;
    case ' ':
      input.jump = true;
      break;
    case '1':
    case '2':
    case '3':
      input.actionSlot = parseInt(key, 10);
      break;
  }

  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    e.preventDefault();
  }
});

// Never guard keyup on activeElement so key releases always clear held movement
window.addEventListener('keyup', e => {
  switch (e.key.toLowerCase()) {
    case 'w':
    case 'arrowup':
      input.forward = false;
      break;
    case 's':
    case 'arrowdown':
      input.back = false;
      break;
    case 'a':
    case 'arrowleft':
      input.turnLeft = false;
      break;
    case 'd':
    case 'arrowright':
      input.turnRight = false;
      break;
    case 'q':
      input.strafeLeft = false;
      break;
    case 'e':
      input.strafeRight = false;
      break;
    case 'f':
      input.interact = false;
      interactConsumed = false;
      break;
    case 'shift':
      input.running = false;
      break;
    case ' ':
      input.jump = false;
      break;
  }
});

export function initMobileControls() {
  if (!isTouchDevice()) {
    return;
  }

  document.getElementById('mobile-controls')?.classList.remove('hidden');
  document.getElementById('joystick-container')?.classList.remove('hidden');
  document.body.classList.add('is-mobile');

  const base = document.getElementById('joystick-base');
  const knob = document.getElementById('joystick-knob');
  const btnJump = document.getElementById('btn-mobile-jump');
  const btnInteract = document.getElementById('btn-mobile-interact');
  const btnRun = document.getElementById('btn-mobile-run');

  if (btnJump) {
    btnJump.innerHTML = ICONS.jump;
  }
  if (btnInteract) {
    btnInteract.innerHTML = ICONS.talk;
  }
  if (btnRun) {
    btnRun.innerHTML = ICONS.sprint;
  }

  if (base && knob) {
    let joystickTouchId = null;
    let centerX = 0;
    let centerY = 0;
    let maxRadius = 36;

    const resetJoystick = () => {
      joystickTouchId = null;
      knob.style.transform = 'translate(0px, 0px)';
      input.forward = false;
      input.back = false;
      input.strafeLeft = false;
      input.strafeRight = false;
    };

    base.addEventListener(
      'touchstart',
      e => {
        if (joystickTouchId !== null) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        const t = e.changedTouches[0];
        joystickTouchId = t.identifier;
        const rect = base.getBoundingClientRect();
        centerX = rect.left + rect.width / 2;
        centerY = rect.top + rect.height / 2;
        maxRadius = rect.width * 0.4;
      },
      { passive: false }
    );

    base.addEventListener(
      'touchmove',
      e => {
        if (joystickTouchId === null) {
          return;
        }
        for (const t of e.changedTouches) {
          if (t.identifier !== joystickTouchId) {
            continue;
          }
          e.preventDefault();
          e.stopPropagation();
          let dx = t.clientX - centerX;
          let dy = t.clientY - centerY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > maxRadius) {
            dx = (dx / dist) * maxRadius;
            dy = (dy / dist) * maxRadius;
          }
          knob.style.transform = `translate(${dx}px, ${dy}px)`;

          const normX = dx / maxRadius;
          const normY = dy / maxRadius;
          input.forward = dist > 8 && normY < -0.35;
          input.back = dist > 8 && normY > 0.35;
          input.strafeLeft = dist > 8 && normX < -0.35;
          input.strafeRight = dist > 8 && normX > 0.35;
          break;
        }
      },
      { passive: false }
    );

    const onJoystickEnd = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joystickTouchId) {
          resetJoystick();
          break;
        }
      }
    };
    base.addEventListener('touchend', onJoystickEnd);
    base.addEventListener('touchcancel', onJoystickEnd);
  }

  if (btnJump) {
    btnJump.addEventListener(
      'touchstart',
      e => {
        e.preventDefault();
        e.stopPropagation();
        input.jump = true;
      },
      { passive: false }
    );
    const stopJump = () => {
      input.jump = false;
    };
    btnJump.addEventListener('touchend', stopJump);
    btnJump.addEventListener('touchcancel', stopJump);
  }

  if (btnInteract) {
    btnInteract.addEventListener(
      'touchstart',
      e => {
        e.preventDefault();
        e.stopPropagation();
        input.interact = true;
      },
      { passive: false }
    );
    const stopInteract = () => {
      input.interact = false;
    };
    btnInteract.addEventListener('touchend', stopInteract);
    btnInteract.addEventListener('touchcancel', stopInteract);
  }

  if (btnRun) {
    btnRun.addEventListener(
      'touchstart',
      e => {
        e.preventDefault();
        e.stopPropagation();
        input.running = !input.running;
        btnRun.classList.toggle('active', input.running);
      },
      { passive: false }
    );
  }
}
