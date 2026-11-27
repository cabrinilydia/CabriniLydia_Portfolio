/*
  DM3014 Interactive Devices, Ashley Hi 2026
  Week 8 - Microcontrollers & Sensors
  Project: Peekaboo Flap
  By: Cabrini Lydia Lourdu Leo

  An HC-SR04 ultrasonic sensor watches how close your hand is, and a
  servo flap and the ESP32-C3's built-in LED react in three zones:

    CLOSE  (< NEAR_CM)        flap swings wide open (180), LED stays ON
    MIDDLE (NEAR_CM..FAR_CM)  flap peeks open halfway (90), LED BLINKS
    FAR    (> FAR_CM)         flap closes (0),             LED OFF

  What I changed from the template (esp32c3_sensorservo):
   - Three distance zones instead of one on/off threshold, so the flap
     "peeks" halfway before it fully opens.
   - Added the built-in LED: solid when close, blinking (non-blocking,
     with millis()) in the middle zone, off when far.
   - pulseIn() now has a 30 ms timeout, and no echo counts as "far".
     In the template, no echo reads as 0 cm, which looks like a hand
     touching the sensor and would make the flap snap open.
   - The servo only moves when the zone changes, so it doesn't jitter.
   - Servo moved to GPIO 2 to match the wiring in the slides.

  Wiring: sensor VCC to 5V, TRIG to GPIO 3, ECHO to GPIO 4, GND to GND.
          servo orange (signal) to GPIO 2, red to 5V, brown to GND.
  Board: ESP32C3 Dev Module, USB CDC On Boot: Enabled. Library: ESP32Servo.

  Attributions: sensor and servo setup from the lecturer's
  esp32c3_sensorservo example; ESP32Servo library by Kevin Harrington and
  John K. Bennett. Written with coding help from Claude (Anthropic).
*/

// ====== Reference Libraries ======
#include <ESP32Servo.h>

// ====== Set Servo ======
#define SERVO_PIN 2   // *** the slides wire the servo's orange wire to GPIO 2 (the demo code used 7)

// ====== Set Built-in LED ======
#define LED_PIN 8     // this ESP32-C3 board's built-in LED is on pin 8
#define LED_ON  LOW   // *** many ESP32-C3 boards light the LED when the pin is LOW. If yours is backwards, swap LOW and HIGH here
#define LED_OFF HIGH

// ====== Set HC-SR04 Sensor ======
#define TRIG_PIN  3
#define ECHO_PIN  4
#define NEAR_CM   10  // *** closer than this = fully open (in cm)
#define FAR_CM    25  // *** farther than this = closed (in cm)

// *** edit the servo rotations here (within range: 0 - 180)
#define ANGLE_CLOSED 0
#define ANGLE_HALF   90
#define ANGLE_OPEN   180

#define BLINK_MS 150  // *** how fast the LED blinks in the middle zone

// ====== Create Servo Objects ======
Servo servo;

// ====== Sensor Variables ======
float duration_us, distance_cm;
unsigned long lastBlink = 0;
bool blinkState = false;
int lastAngle = -1;

void setup() {
  // ====== Setup Serial Monitor ======
  Serial.begin(115200);

  // ====== Setup Sensor / Servo / LED ======
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LED_OFF);

  ESP32PWM::allocateTimer(0);
  ESP32PWM::allocateTimer(1);
  ESP32PWM::allocateTimer(2);
  ESP32PWM::allocateTimer(3);
  servo.setPeriodHertz(50);
  servo.attach(SERVO_PIN, 500, 2000);
  servo.write(ANGLE_CLOSED);
}

void loop() {
  // ====== Read Sensor ======
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  duration_us = pulseIn(ECHO_PIN, HIGH, 30000);  // give up after 30 ms
  distance_cm = 0.017 * duration_us;

  // no echo came back (nothing in range) = treat as very far,
  // otherwise 0 would look like "hand touching the sensor"
  if (duration_us == 0) distance_cm = 999;

  // ====== Servo + LED Output ======
  int angle;
  if (distance_cm < NEAR_CM) {
    angle = ANGLE_OPEN;
    digitalWrite(LED_PIN, LED_ON);
  } else if (distance_cm < FAR_CM) {
    angle = ANGLE_HALF;
    if (millis() - lastBlink >= BLINK_MS) {
      lastBlink = millis();
      blinkState = !blinkState;
      digitalWrite(LED_PIN, blinkState ? LED_ON : LED_OFF);
    }
  } else {
    angle = ANGLE_CLOSED;
    digitalWrite(LED_PIN, LED_OFF);
  }

  // only move the servo when the target changes, so it doesn't jitter
  if (angle != lastAngle) {
    servo.write(angle);
    lastAngle = angle;
  }

  // ====== Serial Output ======
  Serial.print("Distance: ");
  if (distance_cm == 999) Serial.println("out of range");
  else { Serial.print(distance_cm); Serial.println(" cm"); }

  delay(50);
}
