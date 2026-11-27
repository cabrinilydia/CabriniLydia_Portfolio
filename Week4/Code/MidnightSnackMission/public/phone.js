/* DM3014 Interactive Devices, Ashley Hi 2026
 * Week 4 - Play Environments
 * Project: Midnight Snack Mission (phone.js, the phone remote)
 * By: Cabrini Lydia Lourdu Leo
 *
 * What I changed from the template (2_handoff's phone.js):
 *  - Replaced the demo's drag pad with four on-screen buttons, laid out
 *    for two thumbs:
 *      LEFT / RIGHT  -> hold to walk, release to stop
 *      JUMP          -> tap
 *      GRAB          -> tap (picks up a nearby treat, or drops the one
 *                       you're carrying)
 *  - Multi-touch, so you can hold a direction and tap JUMP at once.
 *  - Buttons size themselves to the phone's actual screen width.
 *  - No motion permission is needed any more: it only uses touch events,
 *    which iOS and Android allow without a prompt.
 *
 * Attributions: p5.js and the Socket.IO client; startRemote() and the
 * socket setup come from the lecturer's 2_handoff demo. Written with
 * coding help from Claude (Anthropic).
 */

let socket;
let started = false;
let buttons;

document.getElementById('permission-btn').addEventListener('click', startRemote);
document.getElementById('permission-btn').addEventListener('touchend', (e) => {
  e.preventDefault();
  startRemote();
});

function setup() {
  createCanvas(windowWidth, windowHeight);
  noLoop();
  computeLayout();
}

// lay the four buttons out for two-thumb play: walk on the left, act on the
// right. btnW is sized to fit whatever width the phone actually has (4
// buttons + 5 gaps), so LEFT/RIGHT and JUMP/GRAB can't overlap on a narrow
// screen the way a fixed button width would.
function computeLayout() {
  let pad = 14;
  let btnW = min(100, (width - pad * 5) / 4);
  let btnH = 130;
  let y = height - btnH - pad;

  let leftX = pad;
  let rightX = leftX + btnW + pad;
  let grabX = width - pad - btnW;
  let jumpX = grabX - pad - btnW;

  buttons = {
    left:  { x: leftX,  y, w: btnW, h: btnH, label: '◀',    pressed: false },
    right: { x: rightX, y, w: btnW, h: btnH, label: '▶',    pressed: false },
    jump:  { x: jumpX,  y, w: btnW, h: btnH, label: 'JUMP', pressed: false },
    grab:  { x: grabX,  y, w: btnW, h: btnH, label: 'GRAB', pressed: false },
  };
}

function startRemote() {
  document.getElementById('permission-btn').style.display = 'none';
  socket = io();
  started = true;
  loop();
}

function draw() {
  background(10, 16, 32);
  if (!started) return;

  for (let name in buttons) {
    let b = buttons[name];
    noStroke();
    fill(b.pressed ? '#f05a3c' : '#2a3350');
    rect(b.x, b.y, b.w, b.h, 14);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(18);
    text(b.label, b.x + b.w / 2, b.y + b.h / 2);
  }

  fill(150);
  textAlign(CENTER, CENTER);
  textSize(13);
  text('hold ◀ ▶ to walk  ·  tap JUMP  ·  tap GRAB to pick up / drop', width / 2, 36);
}

// --- touch handling -------------------------------------------------------
// touches is a p5 global holding every finger currently on the glass.
// Re-checking it on every start/move/end (rather than tracking touch ids)
// is enough here because the four buttons don't overlap, and it's what
// lets LEFT/RIGHT, JUMP and GRAB all be held or tapped at the same time.

function touchStarted() {
  updateButtons();
  return false;
}

function touchMoved() {
  updateButtons();
  return false;
}

function touchEnded() {
  updateButtons();
  return false;
}

function updateButtons() {
  if (!started) return;

  let wasLeft = buttons.left.pressed;
  let wasRight = buttons.right.pressed;
  let wasJump = buttons.jump.pressed;
  let wasGrab = buttons.grab.pressed;

  for (let name in buttons) buttons[name].pressed = false;

  for (let t of touches) {
    for (let name in buttons) {
      let b = buttons[name];
      if (t.x > b.x && t.x < b.x + b.w && t.y > b.y && t.y < b.y + b.h) {
        b.pressed = true;
      }
    }
  }

  // LEFT/RIGHT are holds: only emit when the held state actually changes
  if (buttons.left.pressed !== wasLeft) socket.emit('control', { left: buttons.left.pressed });
  if (buttons.right.pressed !== wasRight) socket.emit('control', { right: buttons.right.pressed });

  // JUMP/GRAB are taps: fire once on the rising edge, not every frame it's held
  if (buttons.jump.pressed && !wasJump) socket.emit('control', { jump: true });
  if (buttons.grab.pressed && !wasGrab) socket.emit('control', { grab: true });
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  computeLayout();
}
