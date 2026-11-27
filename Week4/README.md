# Week 4 · Midnight Snack Mission

**Play Environments** · Cabrini Lydia Lourdu Leo

A tiny platformer you play on your laptop and control with your phone. It's 2am, you're a sleepy girl in red satin pyjamas, and three treats are sitting up on the stool, the counter and the shelf. Climb up, grab one, climb back down and drop it on your bed. Deliver all three and the mission's complete. The fridge has a secret bonus menu too.

**Demo:** [`Documentation/`](Documentation/)

## Why I made it

This one comes from my friends in hall. We call ourselves the Midnight Snack Club. It's five or six of us, and late at night everyone brings out whatever snacks they have in their room. If one of them has murukku he brings murukku, I'll bring mixture, that kind of thing. I'm the only South Indian in a group of North Indians, and the snacks are honestly a whole difference on their own, so sometimes I bring my own food. And if nobody has anything left at 3 or 4am, we just walk to 7-Eleven.

That feeling of hunting for a snack in the middle of the night is what I wanted to turn into a play environment. In the game it's just you in your room: you climb up the furniture, grab a treat and carry it back to bed. The assignment was a phone remote, and that fits too, because at 2am your phone is already in your hand.

This game is also where my final project started. Snack Mission in Desi Mirror is its sequel.

## How it works

- **Three parts.** `server.js` is a small HTTPS + Socket.IO server. `phone.html` is the remote and `laptop.html` is the game. The phone sends a `control` message on every button press, and the server passes it straight to the laptop.
- **Phone remote.** Four buttons built for two thumbs: ◀ ▶ on the left (hold to walk, release to stop), JUMP and GRAB on the right (tap). It's multi-touch, so you can hold ▶ and tap JUMP at the same time. The buttons size themselves to the phone's real screen width so they never overlap.
- **Platforms.** Gravity (0.6), walk speed (4) and jump velocity (-12) are simple p5 variables. Collision is the platformer guide's `landingOnPlatform` check, run in a loop over every platform instead of just one. The bed's top counts as a platform too, which is what makes it bounceable.
- **Grab and deliver.** GRAB picks up the nearest treat within reach, or drops the one you're carrying where you stand. Drop it on the bed and it counts. After three, a win screen with Replay appears.
- **Fridge menu.** Stand at the fridge empty-handed and GRAB opens a bonus-treat menu. The same four buttons work there: ◀ ▶ to choose, GRAB to take, JUMP to cancel. Bonus treats are just for fun and don't count towards the mission.
- **Safety.** If the phone disconnects while you're holding ▶, the server tells the laptop and the player stops, instead of walking off the screen forever.

## What I changed from the class templates

The server and the phone-to-laptop relay are from the lecturer's `2_handoff` demo, and the collision check is from the platformer guide. Everything else is new for this assignment: the bedroom level and all the art (drawn in p5), the character, the three treats, grab/carry/drop/deliver, the fridge menu, the win screen and Replay, the four-button phone layout instead of the demo's drag pad, and the disconnect message on the server.

## Challenges and what I learnt

- **Making every platform reachable.** Each step up (stool → counter → shelf) is 90 px, and the maximum jump height with these numbers is about 120 px. I tuned the heights so every climb is possible without being too easy.
- **Holding and tapping at once.** Two separate taps aren't the same as two fingers down at the same time. I had to handle real multi-touch so walking and jumping can happen together.
- **Stuck input.** If the phone drops off Wi-Fi while you're holding ▶, the laptop never hears you let go, so the player would keep walking. The server's disconnect message stops the player.
- **Self-signed certificates.** The phone needs HTTPS for the remote, so both devices show a certificate warning the first time. That's expected for a local server.

## Run it

```bash
cd Code/MidnightSnackMission
npm install
npm start
```

The terminal prints two links. Open the **laptop** link (`https://localhost:3000/laptop.html`) on the laptop. Then, with your phone on the **same Wi-Fi**, open the **phone** link (`https://<your laptop's IP>:3000/phone.html`) and tap **tap to start remote**. Accept the certificate warning on both devices the first time ("Advanced" → "Proceed", or on iPhone "Show Details" → "visit this website").

No phone? Arrow keys walk, Space jumps, E grabs or drops.

`key.pem` and `cert.pem` are the self-signed certificate from the class demo. If they ever expire:

```bash
openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/CN=localhost"
```

## Credits

- Server, relay and phone start-up code: the lecturer's Week 4 `2_handoff` demo. Collision check: the Week 4 platformer guide.
- Libraries: p5.js, Express, Socket.IO.
- Concept, level design, testing on my phone and laptop: me. Code written with help from Claude (Anthropic).
