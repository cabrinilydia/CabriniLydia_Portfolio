/* DM3014 Interactive Devices, Ashley Hi 2026
 * Week 5 - Computer Vision
 * Project: Flour Trail
 * By: Cabrini Lydia Lourdu Leo
 *
 * Move in front of the webcam and a trail of pink-to-burgundy sprinkles
 * scatters wherever you moved, then fades out over about a second, like
 * flour settling after it's been disturbed.
 *
 * How it works: each grid cell compares its brightness to what it was
 * last frame. A big enough jump means motion, so that cell lights up
 * with a sprinkle and fades out over time.
 *
 * What I changed from the template (the 5_webcamDrawing demo):
 *  - Captures the webcam directly at the grid's own resolution with
 *    capture.size(cols, rows), instead of full-size video plus
 *    createImage() / filter() three times a frame. Same idea, far less
 *    work per frame, so it stays smooth on my laptop.
 *  - Fixed the motion threshold: it is a brightness jump out of 255, not
 *    a 0-1 fraction, which is why my first version fired on camera noise.
 *  - Task 1, dynamic colour: lerpColor() between pink and burgundy, mixed
 *    from the cell's position and how freshly it was triggered.
 *  - Task 2, image instead of a shape: a sprinkle PNG recoloured per cell
 *    with tint(), with its alpha driving the fade.
 *
 * Attributions: p5.js; motion-grid idea from the lecturer's
 * 5_webcamDrawing demo; assets/sprinkle.png was made for this project.
 * Written with coding help from Claude (Anthropic).
 */

let capture;
let prevBrightness = [];
let noteStates = [];
let cols, rows;

let cellSize = 24;    // *** grid density - bigger cells = fewer sprinkles to draw = faster. 16 looked nicer but was noticeably heavier.
let threshold = 35;   // *** brightness jump (0-255) needed to count as motion - raise if it triggers on its own, lower if it misses real movement
let fadeAmt = 0.06;   // *** how fast a triggered cell fades back out

let img;          // the sprinkle image, loaded once in preload()
let colorA, colorB;

function preload() {
  img = loadImage('assets/sprinkle.png');
}

function setup() {
  createCanvas(640, 480); // *** fixed size instead of windowWidth/windowHeight - lighter, and predictable on any screen
  pixelDensity(1);

  cols = floor(width / cellSize);
  rows = floor(height / cellSize);

  capture = createCapture(VIDEO, { flipped: true });
  capture.size(cols, rows); // *** capture AT the grid resolution - the browser downscales, so there is no per-frame resizing/filtering left to do
  capture.hide();

  noteStates = new Array(cols * rows).fill(0);
  prevBrightness = new Array(cols * rows).fill(0);

  // pink -> burgundy, same palette as last week's Midnight Snack Mission
  colorA = color(245, 110, 160);
  colorB = color(120, 20, 55);
}

function draw() {
  background(25, 8, 18);

  // dim the live camera feed behind the trail, mostly so it's obvious
  // the sprinkles are reacting to YOU and not appearing on their own
  tint(255, 90);
  image(capture, 0, 0, width, height);
  noTint();

  updateMotion();
  drawSprinkles();

  fill(255, 230, 240);
  noStroke();
  textSize(13);
  text('move to leave a trail  ·  click to reset', 10, height - 10);
}

function updateMotion() {
  capture.loadPixels();
  if (capture.pixels.length === 0) return; // camera not ready yet

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let i = x + y * cols;
      let idx = i * 4;
      let bright = (capture.pixels[idx] + capture.pixels[idx + 1] + capture.pixels[idx + 2]) / 3;
      let diff = abs(bright - prevBrightness[i]);

      if (diff > threshold) {
        noteStates[i] = 1;
      }
      prevBrightness[i] = bright;
    }
  }

  for (let i = 0; i < noteStates.length; i++) {
    noteStates[i] -= fadeAmt;
    noteStates[i] = constrain(noteStates[i], 0, 1);
  }
}

function drawSprinkles() {
  noStroke();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let i = x + y * cols;
      let amount = noteStates[i];
      if (amount <= 0) continue;

      // *** dynamic colour: lerpColor() mixed from this cell's position
      // across the grid (left = pinker, right = more burgundy - same
      // idea as the guide's `0.0009 * i` example) and how freshly it was
      // triggered (fresher = pinker, about to fade = burgundy)
      let positionAmt = x / cols;
      let freshnessAmt = 1 - amount;
      let lerpAmt = constrain(positionAmt * 0.5 + freshnessAmt * 0.5, 0, 1);
      let c = lerpColor(colorA, colorB, lerpAmt);

      // *** image instead of a shape: the one sprinkle PNG, recoloured
      // per-cell with tint(), with its alpha driving the fade.
      // c.levels[] reads the colour's components directly, which is
      // cheaper than calling red()/green()/blue() three separate times
      // on every active cell, every frame
      tint(c.levels[0], c.levels[1], c.levels[2], amount * 255);

      let px = x * cellSize + cellSize / 2;
      let py = y * cellSize + cellSize / 2;
      image(img, px - cellSize / 2, py - cellSize / 4, cellSize, cellSize / 2);
    }
  }
  noTint();
}

function mousePressed() {
  noteStates.fill(0); // click to clear the trail
}
