/* DM3014 Interactive Devices, Ashley Hi 2026
 * Week 6 - Teachable Machine
 * Project: Elemental Hands
 * By: Cabrini Lydia Lourdu Leo
 *
 * The live camera feed is the stage. Hold up a hand pose I trained in
 * Teachable Machine (Fire / Water / Earth / Air) and that element
 * appears over YOU. A fifth class, Nothing (no hand up), clears it:
 *   Fire  -> flame images rising and glowing (additive blend)
 *   Water -> rippling caustic water texture washing over the feed + drops
 *   Earth -> a soil/rock ground rising up, with crumbling chunks
 *   Air   -> flowing streams of wind spiralling around the canvas
 *
 * What I changed from the class example (ml5 imageClassifier + a
 * Teachable Machine model printing a label):
 *  - The label now drives a full visual instead of text: four particle /
 *    texture effects that crossfade into each other over the live video.
 *  - A prediction only takes over when it's confident AND stable for a
 *    few frames, so one noisy frame can't flip the element.
 *  - Loads my model from the local model/ folder if it's there, otherwise
 *    from its Teachable Machine link, and falls back to a keyboard
 *    preview (1-4) if neither loads.
 *
 * Attributions: p5.js, ml5.js (imageClassifier), Google Teachable Machine
 * for training. The fire / water / earth textures in assets/ were
 * generated procedurally with code (noise), not photos. Written with
 * coding help from Claude (Anthropic).
 */

// *** where my trained model lives. It tries the local copy in model/
// first (exported from Teachable Machine: model.json, metadata.json,
// weights.bin), and if that isn't there it loads the same model from its
// Teachable Machine shareable link.
const MODEL_SOURCES = [
  'model/',
  'https://teachablemachine.withgoogle.com/models/aVGfL2tml/',
];
let modelURL = ''; // whichever source actually loaded
let modelReady = false; // true once the classifier has loaded

let video;
let classifier;

// *** if you named your classes differently, map them here.
// 'Nothing' (no hand up) clears the screen back to just the camera.
const ELEMENT_FOR_LABEL = { fire: 'fire', water: 'water', earth: 'earth', air: 'air', nothing: 'none' };
const ELEMENTS = ['fire', 'water', 'earth', 'air'];

let fireImg, waterImg, earthImg;

// how "present" each element is, 0..1. The active one eases up to 1,
// the others ease down to 0, so elements crossfade over the camera.
let amt = { fire: 0, water: 0, earth: 0, air: 0 };
let targetElement = 'fire';
const FADE_SPEED = 0.05; // *** crossfade speed between elements

// debounce so one noisy prediction can't flip the element
let pendingLabel = null;
let pendingFrames = 0;
const STABLE_FRAMES = 5;    // *** frames a new label must hold before it takes over
const CONFIDENCE_MIN = 0.6; // *** ignore predictions below this confidence

let predictionLabel = '...';
let predictionConfidence = 0;

let flames = [];
let drops = [];
let chunks = [];
let windParticles = [];
let windLayer; // transparent layer where wind trails build up and fade
const WIND_COUNT = 140; // *** number of wind streamers

function preload() {
  // *** each has a fallback so a missing file never breaks the sketch
  fireImg = loadImage('assets/fire.png', () => {}, () => { fireImg = null; });
  waterImg = loadImage('assets/water.png', () => {}, () => { waterImg = null; });
  earthImg = loadImage('assets/earth.png', () => {}, () => { earthImg = null; });
}

function setup() {
  createCanvas(720, 540);
  pixelDensity(1);

  video = createCapture(VIDEO, { flipped: true });
  video.size(640, 480);
  video.hide();

  windLayer = createGraphics(width, height);
  windLayer.pixelDensity(1);
  for (let i = 0; i < WIND_COUNT; i++) windParticles.push(newWind(true));

  loadClassifier(0);
}

// check each model source is actually there before handing it to ml5, so a
// missing model moves on to the next source, and if none work it drops
// into preview mode instead of throwing an error
function loadClassifier(i) {
  if (i >= MODEL_SOURCES.length) {
    console.warn('No model found - preview mode, press 1-4.');
    return;
  }
  let url = MODEL_SOURCES[i];
  fetch(url + 'model.json')
    .then((r) => {
      if (!r.ok) throw new Error('no model.json');
      modelURL = url;
      classifier = ml5.imageClassifier(url + 'model.json', video, () => {
        modelReady = true;
        classifyVideo();
      });
    })
    .catch(() => loadClassifier(i + 1));
}

function classifyVideo() {
  classifier.classify(gotResult);
}

function gotResult(error, results) {
  if (error) { console.error(error); return; }
  let top = results[0];
  predictionLabel = top.label;
  predictionConfidence = top.confidence;

  let key = ELEMENT_FOR_LABEL[top.label.toLowerCase().trim()];
  if (key && top.confidence >= CONFIDENCE_MIN) {
    if (key === pendingLabel) pendingFrames++;
    else { pendingLabel = key; pendingFrames = 1; }
    if (pendingFrames >= STABLE_FRAMES) targetElement = key;
  }
  classifyVideo();
}

function draw() {
  background(0);

  // live camera feed
  image(video, 0, 0, width, height);

  // ease each element's presence toward 1 (active) or 0 (inactive)
  for (let el of ELEMENTS) {
    let goal = el === targetElement ? 1 : 0;
    amt[el] += (goal - amt[el]) * FADE_SPEED * 2;
    if (abs(goal - amt[el]) < 0.003) amt[el] = goal;
  }

  if (amt.water > 0.01) drawWater(amt.water);
  if (amt.earth > 0.01) drawEarth(amt.earth);
  if (amt.fire > 0.01) drawFire(amt.fire);
  drawWind(amt.air); // always runs so existing trails can fade out

  drawHUD();
}

/* ---------------- FIRE ---------------- */
function drawFire(a) {
  // warm dim + glow so the flames light the scene
  noStroke();
  fill(60, 10, 0, 90 * a);
  rect(0, 0, width, height);

  // spawn flames along the bottom
  if (targetElement === 'fire' && flames.length < 70 && random() < 0.9) {
    flames.push({
      x: random(width * 0.05, width * 0.95),
      y: height + 20,
      vy: random(-3.2, -1.8),
      s: random(0.7, 1.5),
      w: random(TWO_PI),
      life: 1,
      decay: random(0.008, 0.016),
    });
  }

  blendMode(ADD);
  for (let i = flames.length - 1; i >= 0; i--) {
    let f = flames[i];
    f.w += 0.1;
    f.x += sin(f.w) * 0.9;
    f.y += f.vy;
    f.life -= f.decay;
    if (f.life <= 0) { flames.splice(i, 1); continue; }
    let al = 255 * f.life * a;
    if (fireImg) {
      tint(255, al);
      let fw = 90 * f.s * (0.5 + 0.5 * f.life);
      let fh = 140 * f.s * (0.5 + 0.5 * f.life);
      image(fireImg, f.x - fw / 2, f.y - fh, fw, fh);
    } else {
      noStroke(); fill(255, 140, 20, al);
      ellipse(f.x, f.y, 30 * f.s * f.life, 50 * f.s * f.life);
    }
  }
  noTint();
  blendMode(BLEND);
}

/* ---------------- WATER ---------------- */
function drawWater(a) {
  noStroke();
  fill(0, 60, 110, 80 * a); // cool blue wash over the camera
  rect(0, 0, width, height);

  if (waterImg) {
    // two layers of the water texture drifting in different directions
    // make the ripples interfere, which reads as moving water
    let t = frameCount;
    blendMode(SCREEN);
    tint(255, 105 * a);
    drawTiled(waterImg, (t * 0.6) % 512, (t * 0.35) % 512, 512);
    tint(255, 60 * a);
    drawTiled(waterImg, (-t * 0.4) % 512, (t * 0.5) % 512, 384);
    noTint();
    blendMode(BLEND);
  }

  // falling drops with a small highlight
  if (targetElement === 'water' && drops.length < 90 && random() < 0.7) {
    drops.push({ x: random(width), y: -10, vy: random(4, 8), s: random(3, 7) });
  }
  noStroke();
  for (let i = drops.length - 1; i >= 0; i--) {
    let d = drops[i];
    d.y += d.vy;
    fill(170, 225, 255, 190 * a);
    ellipse(d.x, d.y, d.s * 0.8, d.s * 2);
    fill(255, 255, 255, 200 * a);
    ellipse(d.x - d.s * 0.15, d.y - d.s * 0.4, d.s * 0.25, d.s * 0.5);
    if (d.y > height + 10) drops.splice(i, 1);
  }
}

function drawTiled(img, ox, oy, size) {
  for (let x = -size + ox; x < width; x += size) {
    for (let y = -size + oy; y < height; y += size) {
      image(img, x, y, size, size);
    }
  }
}

/* ---------------- EARTH ---------------- */
function drawEarth(a) {
  noStroke();
  fill(30, 20, 5, 70 * a);
  rect(0, 0, width, height);

  // ground rises from the bottom as the element settles in,
  // top edge is a wobbly noise ridge so it looks like uneven land
  let groundTop = height - (height * 0.42) * a;
  let ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 12) {
    ctx.lineTo(x, groundTop + (noise(x * 0.012, 7) - 0.5) * 70);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.clip();
  if (earthImg) {
    image(earthImg, 0, groundTop - 40, width, height - groundTop + 80);
  } else {
    fill(110, 75, 40); rect(0, groundTop - 40, width, height);
  }
  // darker toward the bottom for depth
  fill(0, 0, 0, 90);
  rect(0, height - 80, width, 80);
  ctx.restore();

  // crumbling chunks cut out of the same texture
  if (targetElement === 'earth' && chunks.length < 40 && random() < 0.5) {
    chunks.push({
      x: random(width), y: -20, vx: random(-0.5, 0.5), vy: random(1, 3),
      s: random(14, 34), rot: random(TWO_PI), vr: random(-0.05, 0.05),
      sx: random(0, 400), sy: random(0, 400), life: 1,
    });
  }
  for (let i = chunks.length - 1; i >= 0; i--) {
    let c = chunks[i];
    c.vy += 0.15; c.x += c.vx; c.y += c.vy; c.rot += c.vr;
    let floorY = groundTop + 10 + (c.s % 30);
    if (c.y > floorY) { c.y = floorY; c.vy = 0; c.vx *= 0.5; c.vr = 0; c.life -= 0.02; }
    if (c.life <= 0) { chunks.splice(i, 1); continue; }
    push();
    translate(c.x, c.y);
    rotate(c.rot);
    tint(255, 255 * c.life * a);
    if (earthImg) image(earthImg, -c.s / 2, -c.s / 2, c.s, c.s, c.sx, c.sy, 100, 100);
    else { fill(110, 75, 40, 255 * c.life * a); rect(-c.s / 2, -c.s / 2, c.s, c.s, 3); }
    pop();
  }
  noTint();
}

/* ---------------- AIR ---------------- */
function newWind(randomStart) {
  let ang = random(TWO_PI);
  let r = randomStart ? random(40, 380) : random(300, 420);
  return {
    x: width / 2 + cos(ang) * r,
    y: height / 2 + sin(ang) * r * 0.75,
    px: 0, py: 0,
    speed: random(1.6, 3.4),
    hue: random(),
    age: 0,
    maxAge: random(120, 260),
  };
}

function drawWind(a) {
  // fade existing trails a little every frame (erase, not paint over,
  // so the live camera underneath stays visible)
  windLayer.erase(14 + (1 - a) * 40, 0);
  windLayer.rect(0, 0, width, height);
  windLayer.noErase();

  if (a > 0.02) {
    windLayer.strokeCap(ROUND);
    for (let p of windParticles) {
      p.px = p.x; p.py = p.y;

      // direction = swirl around the centre + inward pull (a spiral)
      // + smooth noise (turbulence), so streams curve and flow
      let dx = p.x - width / 2;
      let dy = (p.y - height / 2) / 0.75;
      let dist = max(1, sqrt(dx * dx + dy * dy));
      let tangent = atan2(dy, dx) + HALF_PI;
      let n = noise(p.x * 0.004, p.y * 0.004, frameCount * 0.004);
      let turb = (n - 0.5) * 3.2;
      let inward = 0.012 * dist / 100; // tightens the spiral
      let vx = cos(tangent + turb) * p.speed - (dx / dist) * inward * 20;
      let vy = sin(tangent + turb) * p.speed - (dy / dist) * inward * 20;
      p.x += vx;
      p.y += vy;
      p.age++;

      let fade = sin(PI * constrain(p.age / p.maxAge, 0, 1));
      let w = 1 + 2.2 * fade;
      windLayer.stroke(225 + p.hue * 30, 240, 255, 170 * fade * a);
      windLayer.strokeWeight(w);
      windLayer.line(p.px, p.py, p.x, p.y);

      if (p.age > p.maxAge || dist < 12) Object.assign(p, newWind(false));
    }
  }

  blendMode(SCREEN);
  image(windLayer, 0, 0);
  blendMode(BLEND);

  if (a > 0.02) {
    noStroke();
    fill(150, 190, 230, 40 * a); // faint cool haze
    rect(0, 0, width, height);
  }
}

/* ---------------- HUD ---------------- */
function drawHUD() {
  noStroke();
  fill(0, 120);
  rect(0, 0, width, 64);
  fill(255, 235);
  textSize(22);
  textStyle(BOLD);
  text(targetElement === 'none' ? 'Show me a hand' : targetElement.charAt(0).toUpperCase() + targetElement.slice(1), 16, 32);
  textStyle(NORMAL);
  textSize(13);
  fill(255, 190);
  text(modelReady
    ? `seeing: ${predictionLabel} (${nf(predictionConfidence * 100, 1, 0)}%)  ·  1-4 to preview, 0 to clear`
    : 'loading model... press 1-4 to preview fire / water / earth / air',
    16, 53);
}

function keyPressed() {
  let m = { '0': 'none', '1': 'fire', '2': 'water', '3': 'earth', '4': 'air' };
  if (m[key]) targetElement = m[key];
}
