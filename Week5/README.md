# Week 5 · Flour Trail

**Computer Vision** · Cabrini Lydia Lourdu Leo

Move in front of the webcam and a trail of pink-to-burgundy sprinkles scatters wherever you moved, then fades away over about a second, like flour settling after you've disturbed it. Stand still and it clears. Click to wipe the trail.

**Demo:** [`Documentation/`](Documentation/)

## Why I made it

I wanted computer vision to feel soft and a bit messy instead of technical. A motion detector is really just "what changed since last frame?", and I liked the idea of answering that with something you'd see on a kitchen counter: a puff of flour that shows exactly where your hand just went, then settles. I kept the pink and burgundy palette from my Week 4 game, so the two pieces feel like they live in the same world.

## How it works

- **A grid over the camera.** The canvas is split into 24 × 24 px cells. Each frame, every cell's brightness is compared with what it was in the last frame.
- **Motion = a brightness jump.** If a cell's brightness changes by more than 35 (out of 255), something moved there, so that cell lights up.
- **Fade.** Every lit cell loses a little each frame (`fadeAmt = 0.06`), so the trail disappears in about a second.
- **Task 1, dynamic colour.** Each sprinkle's colour is `lerpColor()` between pink and burgundy. The mix comes from the cell's position (pinker on the left, deeper on the right) and how fresh it is (new sprinkles are pink, fading ones turn burgundy).
- **Task 2, an image instead of a shape.** Every cell draws one sprinkle PNG, recoloured per cell with `tint()`. The tint's alpha is what fades it out.
- The live video sits dimmed underneath, so it's obvious the sprinkles are following you.

## What I changed from the class template

The idea (webcam → motion detection → a grid that reacts) is from the lecturer's `5_webcamDrawing` demo, but I rebuilt it to be much lighter:

- **Capture at grid size.** Instead of capturing full-size video and running `createImage()` plus `filter()` three times every frame, I capture the webcam directly at the grid's resolution with `capture.size(cols, rows)`. The browser does the shrinking, so each frame only loops over about 500 cells.
- **Fixed canvas (640 × 480)**, so it runs the same on any screen size.
- **The two tasks** above, built into the sprinkle drawing.

## Challenges and what I learnt

My first version was so laggy that nothing seemed to happen, and then it fired sprinkles everywhere even when I stood still. Two lessons:

1. **Doing less per frame matters more than anything.** Resizing and filtering full HD video three times a frame was most of the lag. Capturing at grid size fixed it.
2. **Check what scale your numbers are on.** I had a threshold of `0.1`, copied from a `filter("threshold")` call that uses 0-1. My comparison was in 0-255, so 0.1 meant "any change at all", including camera noise. Changing it to 35 made it react only to real movement.

## Run it

Browsers only allow the webcam on `localhost` or https, so don't double-click the file.

```bash
cd Code/FlourTrail
python3 -m http.server 8080
```

Open `http://localhost:8080` in Chrome and allow the camera. Move around to leave a trail and click to clear it.

## Credits

- Motion-grid idea: the lecturer's Week 5 `5_webcamDrawing` demo.
- Library: p5.js. `assets/sprinkle.png` was made for this project.
- Code written with help from Claude (Anthropic); the concept, tuning and testing are mine.
