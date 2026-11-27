# Week 6 · Elemental Hands

**Teachable Machine** · Cabrini Lydia Lourdu Leo

Your live webcam feed is the stage. Hold up one of four hand poses I trained in Teachable Machine and that element takes over the screen around you:

- **Fire:** flames rise and glow over you
- **Water:** a rippling water surface washes over the video, with falling drops
- **Earth:** soil and rock rise up from the bottom and crumble
- **Air:** streams of wind spiral and flow around the frame

Switching poses doesn't cut. The elements crossfade into each other, and putting your hand down fades everything back to just the camera.

**Demo:** [`Documentation/`](Documentation/)

## Why I made it

I wanted my hand to feel like it was doing something, not just making a label appear in the corner. Teachable Machine on its own tells you "this is class 2, 87%". I wanted that same output to make the whole frame react, so a fist or an open palm feels like it actually calls up fire or water. I also wanted the live camera to stay visible underneath, so you see yourself inside the effect instead of watching a separate animation.

## How it works

- **Training.** In Teachable Machine I made an image model with five classes: `Fire` (fist), `Water` (open palm), `Earth` (thumbs up), `Air` (peace sign) and `Nothing` (no hand up). Each has samples at different angles and distances. The `Nothing` class matters because without it the model has to pick an element even when you're just sitting there.
- **Classifying.** `ml5.imageClassifier()` loads my model and classifies the webcam continuously. It uses the exported copy in `model/` if it's there, otherwise the same model from its Teachable Machine link.
- **Debouncing.** A prediction only takes over if it's at least 60% confident (`CONFIDENCE_MIN`) and the same for 5 frames in a row (`STABLE_FRAMES`). Without this, one blurry frame would flicker the screen to another element.
- **Crossfades.** Each element has a "presence" from 0 to 1. The active one eases up to 1 and the others ease down, so elements blend into each other.
- **The four effects:**
  - Fire uses flame images drawn with `blendMode(ADD)` so they glow where they overlap.
  - Water scrolls two layers of a water texture in different directions with `SCREEN`, plus falling drops.
  - Earth clips a soil texture to a noisy ridge line that rises up, and drops chunks cut from it.
  - Air moves 140 streamers using a swirl plus Perlin noise, drawn on a layer that slowly fades, so they leave flowing trails.

## What I changed from the class example

The class workflow (train in Teachable Machine, load it with ml5's `imageClassifier`, read the label) is the base. What I added:

- The label drives four full visual effects over the live video instead of text.
- Confidence and stability checks so it doesn't flicker.
- Smooth crossfades between elements.
- The model loads from a local `model/` folder first and falls back to the shareable link, so the project still runs if one of them isn't available. If neither loads, it drops into preview mode (press 1 to 4) instead of breaking.

## Challenges and what I learnt

- **Training data matters more than the code.** A hand pose looks very different close up, far away or at an angle, so the samples need that variety too. Otherwise the model only recognises the one position you trained it in.
- **Noisy predictions.** Even a good model jumps around frame to frame. Waiting for 5 stable frames made it feel deliberate.
- **Effects that sit on the video.** Picking the right blend mode for each element (ADD for fire, SCREEN for water) is what makes it look like the element is in the room with you, rather than pasted on top.

## Run it

```bash
cd Code/ElementalHands
python3 -m http.server 8080
```

Open `http://localhost:8080` in Chrome and allow the camera. Hold up a pose: fist for fire, open palm for water, thumbs up for earth, peace sign for air. Put your hand down to clear it. Press 1, 2, 3 or 4 to preview fire, water, earth or air without the model, and 0 to clear.

**My trained model:** https://teachablemachine.withgoogle.com/models/aVGfL2tml/ (five classes: Fire, Water, Earth, Air, Nothing). The sketch loads it from that link. If you export it from Teachable Machine as TensorFlow.js and put `model.json`, `metadata.json` and `weights.bin` in `Code/ElementalHands/model/`, it uses that local copy instead and works offline.

## Credits

- Class example: ml5 `imageClassifier` with a Teachable Machine model (Week 6).
- Tools and libraries: Google Teachable Machine, p5.js, ml5.js.
- The fire, water and earth textures in `assets/` were generated with code (noise), not photos.
- Code written with help from Claude (Anthropic); the concept, the trained model and the testing are mine.
