# Week 8 · Peekaboo Flap

**Microcontrollers & Sensors** · Cabrini Lydia Lourdu Leo

An ultrasonic sensor watches how close your hand is, and a servo flap peeks open as you come closer. Bring your hand in and it opens halfway with the LED blinking. Come closer and it swings fully open with the LED on. Pull away and it closes again.

| Hand distance | Flap (servo) | Built-in LED |
|---|---|---|
| under 10 cm | 180° (open) | on |
| 10 to 25 cm | 90° (half, peeking) | blinking |
| over 25 cm | 0° (closed) | off |

**Demo:** [`Documentation/`](Documentation/)

## Why I made it

The class example was a switch: closer than 10 cm, the servo turns. I wanted it to feel more like it was reacting to you, a bit shy, like a game of peekaboo. So instead of one on/off moment there are three stages. When you get near it peeks out halfway and the light flickers like it's unsure, and only when you're really close does it open all the way. The LED blinking in the middle zone is what makes that "unsure" moment readable.

## How it works

- **Measuring distance.** The ESP32-C3 sends a 10 µs pulse on TRIG, and the HC-SR04 holds ECHO high for as long as the sound takes to bounce back. `pulseIn()` measures that time, and `distance_cm = 0.017 × duration_us` (the speed of sound, halved because it goes there and back).
- **Zones.** The distance is sorted into close, middle or far using `NEAR_CM = 10` and `FAR_CM = 25`, and each zone has its own servo angle and LED behaviour.
- **Non-blocking blink.** The middle-zone blink uses `millis()` instead of `delay()`, so the sensor keeps reading while the LED blinks.
- **No jitter.** The servo is only told to move when the zone changes, not every loop.

## What I changed from the class template

Based on the `esp32c3_sensorservo` example:

- three zones instead of one threshold, so the flap can peek halfway
- the built-in LED: on, blinking or off depending on the zone
- a 30 ms timeout on `pulseIn()`, with "no echo" treated as far away (in the template, no echo reads as 0 cm, which looks like a hand right on the sensor and would make the flap snap open)
- the servo only moves when the zone changes
- servo signal on GPIO 2, to match the wiring in the slides

## Challenges and what I learnt

- **No echo looks like a hand.** With nothing in front of the sensor, `pulseIn()` returns 0, which reads as 0 cm, the same as a hand right on the sensor. That would make the flap snap open for no reason, so a timeout plus treating 0 as "far" handles it.
- **Keeping the servo calm.** The loop runs every 50 ms, and re-sending the same angle that often can make a servo twitch. It only gets a new angle when the zone actually changes.
- **Inverted LED.** On this ESP32-C3 board the built-in LED turns on when the pin is LOW, so `LED_ON` and `LED_OFF` are defined at the top and easy to swap.

## Wiring

- HC-SR04: VCC → 5V, TRIG → GPIO 3, ECHO → GPIO 4, GND → GND
- Servo: orange (signal) → GPIO 2, red → 5V, brown → GND
- Built-in LED: GPIO 8

## Upload

Open `Code/PeekabooFlap/PeekabooFlap.ino` in the Arduino IDE. Board: **ESP32C3 Dev Module**, with **USB CDC On Boot: Enabled**. Install the **ESP32Servo** library. Upload, then open the Serial Monitor at 115200 baud to see the live distance.

All the values you'd want to tune are marked `***` at the top: `NEAR_CM`, `FAR_CM`, the three `ANGLE_` values and `BLINK_MS`.

## Credits

- Template: the lecturer's Week 8 `esp32c3_sensorservo` example.
- Library: ESP32Servo (Kevin Harrington, John K. Bennett).
- Wiring, building and testing the circuit: me. Code written with help from Claude (Anthropic).
