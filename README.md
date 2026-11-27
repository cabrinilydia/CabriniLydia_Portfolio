# Portfolio · DM3014 Interactive Devices 2026

**Cabrini Lydia Lourdu Leo**

Four of my weekly assignments, cleaned up and documented. Each week has its own folder with a `Code/` folder, a `Documentation/` folder (demo video and images) and a `README.md` write-up: why I made it, how it works, what I changed from the class template, and how to run it.

| Week | Project | Topic | In one line |
|---|---|---|---|
| [Week 4](Week4/) | **Midnight Snack Mission** | Play Environments | A 2am snack-raid platformer on the laptop, controlled with your phone, based on my hall's Midnight Snack Club. |
| [Week 5](Week5/) | **Flour Trail** | Computer Vision | Your movement on the webcam leaves a trail of pink sprinkles that settle like flour. |
| [Week 6](Week6/) | **Elemental Hands** | Teachable Machine | Hold up a trained hand pose and fire, water, earth or air takes over the live camera around you. |
| [Week 8](Week8/) | **Peekaboo Flap** | Microcontrollers & Sensors | An ultrasonic sensor and a servo flap that peeks open, then opens fully, as your hand comes closer. |

## Why these four

Together they cover the parts of the module I enjoyed most: a phone as a controller (Week 4), the webcam as an input (Week 5), machine learning with my own trained model (Week 6) and a physical device built from a microcontroller, a sensor and a motor (Week 8). They also led straight into my final project, *Desi Mirror*. Its Snack Mission chapter is the sequel to Midnight Snack Mission, and the rest of it builds on the webcam and hand-tracking work from Weeks 5 and 6.

## Folder structure

```
CabriniLydia_Portfolio/
├── Week4/
│   ├── Code/MidnightSnackMission/   Node server + phone remote + laptop game
│   ├── Documentation/
│   └── README.md
├── Week5/
│   ├── Code/FlourTrail/             p5.js webcam sketch
│   ├── Documentation/
│   └── README.md
├── Week6/
│   ├── Code/ElementalHands/         p5.js + ml5 sketch, model/ = trained Teachable Machine model
│   ├── Documentation/
│   └── README.md
└── Week8/
    ├── Code/PeekabooFlap/           Arduino sketch for the ESP32-C3
    ├── Documentation/
    └── README.md
```

## Credits

Each week's README credits the class template it was built on. Across all four I used p5.js, ml5.js, Socket.IO, Express, Google Teachable Machine and the ESP32Servo library. I used Claude (Anthropic) as a coding assistant to write and debug code from my ideas; the concepts, design decisions, the trained model, the hardware build and all the testing are mine.
