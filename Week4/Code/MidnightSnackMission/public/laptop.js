/* DM3014 Interactive Devices, Ashley Hi 2026
 * Week 4 - Play Environments
 * Project: Midnight Snack Mission (laptop.js, the play environment)
 * By: Cabrini Lydia Lourdu Leo
 *
 * It's 2am. Walk right, climb stool -> counter -> shelf, grab a treat,
 * climb back down and drop it on the bed. Bounce on the bed on the way,
 * and raid the fridge for a bonus treat any time you pass it. Deliver
 * three treats and the mission is complete. You play it on the laptop
 * and control it from your phone.
 *
 * What I changed from the templates (2_handoff + the platformer guide):
 *  - Replaced the demo's moving shape with a whole bedroom level drawn in
 *    p5: bed, stool, counter, shelf, fridge and the sleepy girl in red
 *    satin pyjamas.
 *  - Grab / carry / drop / deliver logic for three treats, a bonus-treat
 *    menu inside the fridge, a delivered counter, a win screen and Replay.
 *  - Collision is the guide's landingOnPlatform check, run in a loop over
 *    every platform instead of one (the bed's top counts too, so you can
 *    bounce on it).
 *  - Hold-to-walk input from the phone, and the player stops if the
 *    phone disconnects instead of walking off forever.
 *
 * Attributions: p5.js and the Socket.IO client; the phone -> server ->
 * laptop relay is from the lecturer's 2_handoff demo; landingOnPlatform
 * is from the Week 4 platformer guide. Written with coding help from
 * Claude (Anthropic).
 */

let socket;

// input.left/right come from the phone (or the arrow keys below).
// jump/grab are one-shot actions applied the instant they arrive.
let input = { left: false, right: false };

let gravity = 0.6;
let speed = 4;
let jumpVy = -12;
let floorY = 500;

let player;
let platforms; // stool, counter, shelf, and the bed's own bouncy top
let bed;
let fridge;
let snacks;

let deliveredCount = 0;
let gameWon = false;
let replayButton = { x: 0, y: 0, w: 0, h: 0 };

// --- fridge raid minigame ---
let fridgeMenuOpen = false;
let fridgeSelection = 0;
let wasLeft = false;
let wasRight = false;
const BONUS_TREATS = [
  { type: 'icecream', w: 24, h: 34 },
  { type: 'cakeslice', w: 30, h: 26 },
  { type: 'chocolate', w: 30, h: 20 },
  { type: 'jelly', w: 24, h: 26 },
];

// floating "yum!" text when a bonus treat is enjoyed on the bed
let toast = null; // { text, x, y, life }

const GRAB_RADIUS = 50;

function setup() {
  createCanvas(1000, 560);
  textFont('sans-serif');

  bed = { x: 24, y: 460, w: 200, h: 40 };
  fridge = { x: 870, y: 190, w: 100, h: 310 };

  platforms = [
    { x: bed.x, y: bed.y, w: bed.w, h: 14, name: 'bed' },
    { x: 540, y: 410, w: 100, h: 18, name: 'stool' },
    { x: 650, y: 320, w: 170, h: 18, name: 'counter' },
    { x: 700, y: 230, w: 150, h: 18, name: 'shelf' },
  ];

  resetGame();

  socket = io();

  socket.on('connect', () => {
    document.getElementById('status').textContent = 'phone connected — waiting for input';
  });

  socket.on('control', (data) => {
    document.getElementById('status').textContent = 'receiving input from phone';
    if (typeof data.left === 'boolean') input.left = data.left;
    if (typeof data.right === 'boolean') input.right = data.right;
    if (data.jump) doJump();
    if (data.grab) doGrabOrDrop();
  });

  // if the phone drops the connection mid-walk, don't leave the character
  // sliding in one direction forever
  socket.on('phone-disconnected', () => {
    input.left = false;
    input.right = false;
    document.getElementById('status').textContent = 'phone disconnected — waiting for phone...';
  });
}

function resetGame() {
  player = { x: 90, y: floorY - 46, w: 30, h: 46, vy: 0, facing: 1, carrying: null };

  snacks = [
    makeSnack('donut',   577, 384, 30, 24, false),
    makeSnack('cupcake', 718, 296, 30, 28, false),
    makeSnack('macaron', 762, 192, 30, 34, false),
  ];

  deliveredCount = 0;
  gameWon = false;
  fridgeMenuOpen = false;
  fridgeSelection = 0;
  toast = null;
  input.left = false;
  input.right = false;
}

function makeSnack(type, homeX, homeY, w, h, bonus) {
  return { type, homeX, homeY, x: homeX, y: homeY, w, h, state: 'placed', bonus };
}

function draw() {
  if (gameWon) {
    drawWinScreen();
    return;
  }

  updatePlayerPhysics();
  drawBackground();
  drawBed();
  drawFridge();
  drawPlatforms();
  drawSnacks();
  drawPlayer();
  if (fridgeMenuOpen) drawFridgeMenu();
  drawHUD();
  updateToast();
}

// ---------------------------------------------------------------------
// PHYSICS - walking, gravity, landing on any platform (bed included)
// ---------------------------------------------------------------------

function updatePlayerPhysics() {
  let moveLeft = input.left || keyIsDown(LEFT_ARROW);
  let moveRight = input.right || keyIsDown(RIGHT_ARROW);

  if (fridgeMenuOpen) {
    // while the fridge menu is open, the same two buttons cycle the
    // selection instead of walking — only on the rising edge, so holding
    // the button doesn't spin through the list
    if (moveRight && !wasRight) fridgeSelection = (fridgeSelection + 1) % BONUS_TREATS.length;
    if (moveLeft && !wasLeft) fridgeSelection = (fridgeSelection - 1 + BONUS_TREATS.length) % BONUS_TREATS.length;
  } else if (moveLeft && !moveRight) {
    player.x -= speed;
    player.facing = -1;
  } else if (moveRight && !moveLeft) {
    player.x += speed;
    player.facing = 1;
  }
  wasLeft = moveLeft;
  wasRight = moveRight;

  player.x = constrain(player.x, 0, width - player.w);

  player.vy += gravity;
  player.y += player.vy;

  // same landingOnPlatform check as the platformer guide, tried against
  // every platform in the room — the bed's top is just another entry
  let landedOnPlatform = false;
  for (let plat of platforms) {
    let landingOnPlatform =
      player.x + player.w > plat.x &&
      player.x < plat.x + plat.w &&
      player.y + player.h > plat.y &&
      player.y + player.h < plat.y + plat.h + 10 &&
      player.vy >= 0;

    if (landingOnPlatform) {
      player.y = plat.y - player.h;
      player.vy = 0;
      landedOnPlatform = true;
    }
  }

  // nothing caught the fall - check the floor itself
  if (!landedOnPlatform && player.y + player.h > floorY) {
    player.y = floorY - player.h;
    player.vy = 0;
  }
}

function doJump() {
  if (fridgeMenuOpen) {
    // JUMP backs out of the fridge menu without taking anything
    fridgeMenuOpen = false;
    return;
  }
  if (player.vy === 0) {
    player.vy = jumpVy;
  }
}

// ---------------------------------------------------------------------
// GRAB / DROP - the interaction the whole game is built around
// ---------------------------------------------------------------------

function doGrabOrDrop() {
  if (fridgeMenuOpen) {
    confirmFridgeSelection();
  } else if (player.carrying) {
    dropCarriedSnack();
  } else if (nearFridge()) {
    fridgeMenuOpen = true;
    fridgeSelection = 0;
  } else {
    grabNearestSnack();
  }
}

function nearFridge() {
  let standingOnFloor = player.y + player.h >= floorY - 2;
  let inFrontOfFridge = player.x + player.w > fridge.x - 50 && player.x < fridge.x + fridge.w;
  return standingOnFloor && inFrontOfFridge;
}

function confirmFridgeSelection() {
  let pick = BONUS_TREATS[fridgeSelection];
  let bonusSnack = makeSnack(pick.type, fridge.x, fridge.y, pick.w, pick.h, true);
  bonusSnack.state = 'held';
  player.carrying = bonusSnack;
  snacks.push(bonusSnack);
  fridgeMenuOpen = false;
}

function grabNearestSnack() {
  for (let snack of snacks) {
    if (snack.state !== 'placed' && snack.state !== 'dropped') continue;

    let dx = (player.x + player.w / 2) - (snack.x + snack.w / 2);
    let dy = (player.y + player.h / 2) - (snack.y + snack.h / 2);
    if (Math.hypot(dx, dy) < GRAB_RADIUS) {
      snack.state = 'held';
      player.carrying = snack;
      return; // carry one snack at a time
    }
  }
}

function dropCarriedSnack() {
  let snack = player.carrying;
  let overBed = player.x + player.w > bed.x && player.x < bed.x + bed.w;
  let settled = player.vy === 0; // standing on the floor OR bouncing-settled on the bed

  if (settled && overBed) {
    if (snack.bonus) {
      // bonus treats are just for fun - enjoy it, no mission credit
      showToast('yum!', player.x + player.w / 2, player.y);
      snacks.splice(snacks.indexOf(snack), 1);
    } else {
      snack.state = 'delivered';
      deliveredCount++;
      let required = snacks.filter((s) => !s.bonus).length;
      if (deliveredCount >= required) {
        gameWon = true;
      }
    }
  } else {
    // dropped away from the bed - leave it right at the player's feet,
    // on whatever surface the player is currently standing on, so it's
    // always reachable again
    snack.state = 'dropped';
    snack.x = player.x + player.w / 2 - snack.w / 2;
    snack.y = player.y + player.h - snack.h;
  }

  player.carrying = null;
}

function showToast(text, x, y) {
  toast = { text, x, y, life: 60 };
}

function updateToast() {
  if (!toast) return;
  toast.y -= 0.6;
  toast.life--;
  if (toast.life <= 0) toast = null;
}

// ---------------------------------------------------------------------
// DRAWING - pink & burgundy palette
// ---------------------------------------------------------------------

function drawBackground() {
  // same lerpColor-by-height trick from the platformer guide: deep
  // burgundy down by the bed, blushing a little pinker the higher the
  // player climbs toward the kitchen
  let deepColor = { r: 46, g: 10, b: 28 };
  let warmColor = { r: 255, g: 170, b: 205 };
  let t = constrain(map(player.y, floorY, 0, 0, 1), 0, 1);
  let bg = lerpColor(
    color(deepColor.r, deepColor.g, deepColor.b),
    color(warmColor.r, warmColor.g, warmColor.b),
    t * 0.22
  );
  background(bg);

  // moon
  noStroke();
  fill(255, 225, 235, 230);
  circle(90, 70, 50);
  fill(255, 225, 235, 40);
  circle(90, 70, 80);

  // floor
  fill(58, 16, 36);
  rect(0, floorY, width, height - floorY);
}

function drawBed() {
  fill(150, 40, 70);
  rect(bed.x, bed.y + 18, bed.w, bed.h - 18, 4); // base
  fill(250, 170, 195);
  rect(bed.x - 4, bed.y, bed.w + 8, 20, 8); // pillow/blanket mound
}

function drawFridge() {
  // the one warm light source in an otherwise pink-and-burgundy room
  noStroke();
  fill(235, 225, 230);
  rect(fridge.x, fridge.y, fridge.w, fridge.h, 6);

  // freezer/fridge seam, so the shape actually reads as an appliance
  fill(205, 150, 175);
  rect(fridge.x, fridge.y + fridge.h * 0.3, fridge.w, 5);

  // door handles
  fill(130, 40, 75);
  rect(fridge.x + fridge.w - 14, fridge.y + 12, 5, fridge.h * 0.2);
  rect(fridge.x + fridge.w - 14, fridge.y + fridge.h * 0.38, 5, fridge.h * 0.5);

  // warm light spilling out of a cracked-open door
  fill(255, 210, 170, 90);
  rect(fridge.x - 14, fridge.y + fridge.h * 0.36, fridge.w * 0.6, fridge.h * 0.56, 8); // glow spill
  fill(255, 225, 190);
  rect(fridge.x + 10, fridge.y + fridge.h * 0.4, fridge.w * 0.4, fridge.h * 0.48, 4); // door light itself

  if (nearFridge() && !fridgeMenuOpen && !player.carrying) {
    fill(255, 235, 240);
    textAlign(CENTER, CENTER);
    textSize(13);
    text('GRAB to open the fridge', fridge.x + fridge.w / 2, fridge.y - 16);
  }
}

function drawPlatforms() {
  for (let plat of platforms) {
    if (plat.name === 'bed') continue; // the bed draws itself in drawBed()

    fill(130, 55, 80);
    rect(plat.x, plat.y, plat.w, plat.h, 4);

    if (plat.name === 'stool') drawStool(plat);
    if (plat.name === 'counter') drawCounter(plat);
    if (plat.name === 'shelf') drawShelf(plat);
  }
}

function drawStool(plat) {
  // round seat sitting just under the collision platform, plus two legs
  fill(175, 90, 115);
  ellipse(plat.x + plat.w / 2, plat.y + plat.h - 2, plat.w * 0.85, 16);
  fill(150, 65, 90);
  rect(plat.x + 14, plat.y + plat.h, 8, 70);
  rect(plat.x + plat.w - 22, plat.y + plat.h, 8, 70);
}

function drawCounter(plat) {
  fill(90, 35, 55);
  rect(plat.x, plat.y + plat.h, plat.w, 180);
}

function drawShelf(plat) {
  fill(110, 45, 65);
  rect(plat.x, plat.y - 2, plat.w, 6);
}

function drawSnacks() {
  for (let snack of snacks) {
    if (snack.state === 'delivered') continue;

    let x = snack.x;
    let y = snack.y;

    if (snack.state === 'held') {
      // carried just in front of the player's chest
      x = player.x + player.w / 2 - snack.w / 2 + player.facing * 6;
      y = player.y + 10;
    }

    drawSnackIcon(snack.type, x, y, snack.w, snack.h);
  }
}

function drawSnackIcon(type, x, y, w, h) {
  noStroke();

  if (type === 'donut') {
    fill(200, 120, 90);
    circle(x + w / 2, y + h / 2, w);
    fill(240, 150, 190);
    circle(x + w / 2, y + h / 2 - 2, w * 0.82);
    fill(58, 16, 36);
    circle(x + w / 2, y + h / 2 - 2, w * 0.3);
    fill(255, 255, 255, 220);
    for (let i = 0; i < 5; i++) {
      let a = i * (TWO_PI / 5);
      circle(x + w / 2 + cos(a) * w * 0.3, y + h / 2 - 2 + sin(a) * w * 0.3, 3);
    }
  } else if (type === 'cupcake') {
    fill(230, 210, 190);
    rect(x + w * 0.15, y + h * 0.55, w * 0.7, h * 0.4, 2);
    fill(245, 150, 185);
    triangle(x, y + h * 0.55, x + w, y + h * 0.55, x + w / 2, y);
    circle(x + w / 2, y - 2, 8);
    fill(200, 40, 60);
    circle(x + w / 2, y - 10, 7); // cherry on top
  } else if (type === 'macaron') {
    // a little stack of three pastel macarons
    let colors = [color(250, 180, 205), color(220, 190, 235), color(180, 225, 210)];
    for (let i = 0; i < 3; i++) {
      let my = y + h - (i + 1) * (h / 3) + 2;
      fill(colors[i]);
      ellipse(x + w / 2, my, w * 0.85, h * 0.32);
      fill(255, 255, 255, 160);
      rect(x + w * 0.1, my - 2, w * 0.8, 3, 2); // the filling line
    }
  } else if (type === 'icecream') {
    fill(220, 170, 120);
    triangle(x + w * 0.3, y + h * 0.45, x + w * 0.7, y + h * 0.45, x + w / 2, y + h);
    fill(250, 190, 210);
    circle(x + w / 2, y + h * 0.32, w * 0.75);
    fill(255, 255, 255, 180);
    circle(x + w / 2 - 4, y + h * 0.26, 5);
  } else if (type === 'cakeslice') {
    fill(240, 200, 215);
    triangle(x, y + h, x + w, y + h, x + w / 2, y);
    fill(220, 140, 170);
    triangle(x + w * 0.15, y + h * 0.65, x + w * 0.85, y + h * 0.65, x + w / 2, y + h * 0.2);
    fill(200, 40, 60);
    circle(x + w / 2, y - 2, 6); // cherry
  } else if (type === 'chocolate') {
    fill(90, 50, 40);
    rect(x, y, w, h, 3);
    stroke(120, 75, 60);
    strokeWeight(2);
    for (let i = 1; i < 3; i++) line(x, y + (h / 3) * i, x + w, y + (h / 3) * i);
    for (let i = 1; i < 2; i++) line(x + (w / 2) * i, y, x + (w / 2) * i, y + h);
    noStroke();
  } else if (type === 'jelly') {
    fill(235, 215, 225);
    rect(x + w * 0.1, y + h * 0.3, w * 0.8, h * 0.7, 3); // cup
    fill(245, 90, 140);
    ellipse(x + w / 2, y + h * 0.3, w * 0.8, h * 0.22); // wobbly jelly top
  }
}

function drawPlayer() {
  let x = player.x;
  let y = player.y;
  let w = player.w;
  let h = player.h;

  // pink fuzzy slippers
  fill(245, 180, 205);
  rect(x + 2, y + h - 6, 10, 6, 2);
  rect(x + w - 12, y + h - 6, 10, 6, 2);

  // red satin pyjama, with a lighter diagonal sheen so it reads as satin
  fill(165, 20, 40);
  rect(x, y + 14, w, h - 20, 6);
  fill(220, 70, 85, 160);
  rect(x + 4, y + 18, w - 8, 6, 3);

  // head - brown skin
  fill(140, 95, 65);
  circle(x + w / 2, y + 8, 18);

  // hair puffs
  fill(35, 22, 18);
  circle(x + 2, y + 4, 12);
  circle(x + w - 2, y + 4, 12);
  arc(x + w / 2, y + 2, 20, 16, PI, TWO_PI);
}

function drawHUD() {
  fill(255, 240, 245);
  textAlign(RIGHT, TOP);
  textSize(18);
  text('Snacks in bed: ' + deliveredCount + '/3', width - 20, 20);

  if (player.carrying) {
    textAlign(RIGHT, TOP);
    textSize(13);
    fill(255, 215, 230);
    text('carrying: ' + player.carrying.type, width - 20, 48);
  }

  if (toast) {
    fill(255, 235, 245, map(toast.life, 0, 60, 0, 255));
    textAlign(CENTER, CENTER);
    textSize(16);
    text(toast.text, toast.x, toast.y);
  }
}

function drawFridgeMenu() {
  let panelW = 260;
  let panelH = 140;
  let px = constrain(fridge.x - panelW - 20, 10, width - panelW - 10);
  let py = fridge.y + 40;

  fill(40, 10, 24, 235);
  stroke(250, 180, 205);
  strokeWeight(2);
  rect(px, py, panelW, panelH, 10);
  noStroke();

  fill(255, 235, 240);
  textAlign(CENTER, TOP);
  textSize(13);
  text('◀ ▶ choose  ·  GRAB to take  ·  JUMP to close', px + panelW / 2, py + 10);

  let slotW = panelW / BONUS_TREATS.length;
  for (let i = 0; i < BONUS_TREATS.length; i++) {
    let sx = px + i * slotW;
    let sy = py + 36;

    if (i === fridgeSelection) {
      fill(250, 180, 205, 90);
      rect(sx + 4, sy - 6, slotW - 8, 90, 8);
    }

    let item = BONUS_TREATS[i];
    drawSnackIcon(item.type, sx + slotW / 2 - item.w / 2, sy + 10, item.w, item.h);
  }
}

function drawWinScreen() {
  background(46, 10, 28);

  fill(58, 16, 36);
  rect(0, floorY, width, height - floorY);
  drawBed();

  // tucked-in character, centered on the mattress
  let tuckX = bed.x + bed.w * 0.4;
  fill(250, 170, 195);
  rect(bed.x - 4, bed.y - 10, bed.w + 8, 30, 8);
  fill(140, 95, 65);
  circle(tuckX, bed.y - 2, 22);
  fill(35, 22, 18);
  arc(tuckX, bed.y - 6, 24, 18, PI, TWO_PI);

  fill(255, 240, 245);
  textAlign(LEFT, CENTER);
  textSize(16);
  text('Zzz', tuckX + 24, bed.y - 18);

  fill(255, 240, 245);
  textAlign(CENTER, CENTER);
  textSize(28);
  text('Mission complete. Back to sleep.', width / 2, height / 2 - 40);

  replayButton = { x: width / 2 - 70, y: height / 2 + 10, w: 140, h: 44 };
  fill(225, 60, 110);
  rect(replayButton.x, replayButton.y, replayButton.w, replayButton.h, 8);
  fill(255);
  textSize(16);
  text('Replay', width / 2, replayButton.y + replayButton.h / 2 + 1);
}

// ---------------------------------------------------------------------
// INPUT - keyboard mirrors the phone for testing on the Mac alone
// ---------------------------------------------------------------------

function keyPressed() {
  if (key === ' ') doJump();
  if (keyCode === 69) doGrabOrDrop(); // E
}

function mousePressed() {
  if (!gameWon) return;
  let inside =
    mouseX > replayButton.x && mouseX < replayButton.x + replayButton.w &&
    mouseY > replayButton.y && mouseY < replayButton.y + replayButton.h;
  if (inside) resetGame();
}
