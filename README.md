# TOUCHLESS (Day 3) — Dynamic Motion Gesture Engine

Expo / React Native prototype that uses the **front camera + on-device MediaPipe
Hand Landmarker** to track one hand, smooth its 21 landmarks, recognize static
poses **and dynamic hand motion (swipes, hold)**, map gestures to in-app actions,
and render everything over a live camera preview.

All processing is local. No frames are uploaded and there is no mock landmark
data — gestures are computed from the real detected landmarks.

## What this Day 3 build adds

- **Motion tracking engine** — bounded rolling history of the smoothed palm
  center; normalized velocity, distance, direction, duration and consistency.
- **Dynamic gesture recognition** — Swipe Left / Right / Up / Down and Hold
  Still, plus an optional (off by default) Push Forward using depth.
- **Temporal motion stabilizer** — one-shot recognition, dead-zone for
  accidental motion, latch + cooldown so one physical swipe fires once.
- **Gesture → action mapping layer** — recognition is decoupled from execution
  via typed events and a subscribable mapper.
- **In-app interaction target** — swipes/pinches/palms drive a demonstrative
  item carousel, scroll offset, select and hover state (no OS-level control).
- **Upgraded live HUD** — static gesture, motion state, direction, velocity,
  swipe progress bar, last dynamic gesture and cooldown.
- **Collapsible Motion Debug panel** — live readouts and typed controls for
  velocity/distance thresholds, cooldown, sensitivity and hold time.
- Throttled motion UI updates, bounded history, graceful tracking-loss handling.

Everything from Day 1 and Day 2 is preserved: real MediaPipe detection, One Euro
smoothing, static gesture recognition + stabilizer, Skia skeleton overlay,
Zustand state, camera lifecycle and honest platform reporting.

## Static gestures (Day 2, preserved)

Open Palm · Fist · Pinch · Point · Victory — recognized from smoothed landmarks
and debounced over 3 consistent frames.

## Dynamic gestures (Day 3)

| Gesture | Detection | Default action |
| --- | --- | --- |
| Swipe Left | dominant horizontal motion, left | Previous item |
| Swipe Right | dominant horizontal motion, right | Next item |
| Swipe Up | dominant vertical motion, up | Scroll up |
| Swipe Down | dominant vertical motion, down | Scroll down |
| Hold Still | speed below threshold for a duration | Toggle hover mode |
| Pinch (static) | thumb–index distance below ratio | Select / Confirm |
| Open Palm (static) | held still after a dwell | Pause / Resume interaction |
| Fist (static) | held still after a dwell | Stop interaction |
| Push Forward | depth decreases toward camera (optional, off) | Select |

Static poses only fire after a short still-dwell (`STATIC_ACTION_DWELL_MS`) so an
open palm used during a swipe does not accidentally toggle actions.

## Motion architecture

```text
frame processor (worklet)
  └─ MediaPipe landmarks ──runOnJS──▶ hand-tracking-pipeline (JS thread)
        ├─ LandmarkSmoother (One Euro)
        ├─ GestureStabilizer + recognizeGesture        → static gesture
        └─ MotionEngine
              ├─ MotionTracker            → palm velocity / distance / direction
              ├─ recognizeDynamicGesture  → swipe / hold / push candidate
              └─ MotionGestureStabilizer  → one-shot + cooldown + latch
        └─ RecognizedGestureEvent[] ──▶ gestureActionMapper ──▶ interaction store
```

- **MotionTracker** (`src/services/motionTracker.ts`) — rolling samples, velocity
  over a short trailing window, displacement from a motion anchor that re-bases
  at rest, straightness (consistency), bounded history (`maxHistorySamples`).
- **Dynamic recognizer** (`src/services/dynamicGestureRecognizer.ts`) —
  stateless classification against configurable thresholds.
- **Stabilizer** (`src/services/motionGestureStabilizer.ts`) — requires N stable
  frames, enforces a cooldown, and latches until motion resets so a single swipe
  cannot retrigger.
- **MotionEngine** (`src/features/gestures/motion/motion-engine.ts`) — composes
  the three services and emits `MotionUpdate` per frame.
- **Action mapper** (`src/features/actions/gestureActionMapper.ts`) — typed
  gesture→action map, subscribe/dispatch, per-gesture rate limiting, configurable.
- The frame processor **only runs detection + FPS/latency**; motion math runs on
  the JS thread inside the existing `runOnJS` bridge, so the worklet stays light.

## Tech stack

- `expo` + `expo-dev-client`, Expo Router (`src/app`)
- `react-native-vision-camera` + `react-native-worklets-core` frame processors
- `expo-vision-camera-v4-mediapipe` (native MediaPipe hand landmarker, Android)
- `@shopify/react-native-skia` overlay, `react-native-reanimated`, `zustand`
- TypeScript (strict)

## Project structure (Day 3 additions)

```text
src/
  app/                         # Expo Router routes
  components/
    hud/                       # status + motion HUD
    overlay/                   # Skia hand skeleton overlay
    debug/MotionDebugPanel.tsx # collapsible motion debug panel
  constants/
    theme.ts
    motionConfig.ts            # motion tuning defaults + UI refresh rate
  features/
    camera/                    # camera screen + lifecycle/permissions
    hand-tracking/             # frame processor, smoothing, static gestures, pipeline
    gestures/motion/           # motion engine composition
    actions/gestureActionMapper.ts
  services/
    hand-tracking-support.ts
    motionTracker.ts
    dynamicGestureRecognizer.ts
    motionGestureStabilizer.ts
  stores/
    touchless-store.ts         # camera/hand/gesture/performance
    motion-store.ts            # throttled motion telemetry + config
    interaction-store.ts       # in-app action target
  types/
    hand-tracking.ts
    motion.ts
    actions.ts
  utils/                       # geometry, gesture labels, hand connections
scripts/
  motion-sim.ts                # headless motion-engine sanity check
```

## Install

```bash
npm install
```

The MediaPipe model is included at `assets/models/hand_landmarker.task` (and
copied to `assets/hand_landmarker.task` for plugin discovery).

## Run (development build required)

VisionCamera frame processors + the native MediaPipe plugin do **not** work in
Expo Go.

```bash
# Android (real device recommended)
npx expo run:android
npx expo start --dev-client

# iOS (camera works; hand-landmarker plugin is Android-only)
npx expo run:ios --device
npx expo start --dev-client
```

## Quality checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
npx tsx scripts/motion-sim.ts   # headless motion-engine checks (no device)
```

`scripts/motion-sim.ts` simulates palm motion and asserts swipe/hold detection,
jitter rejection, slow-drift rejection and re-arming after rest.

## How to test on a physical phone

1. Install a dev client (`npx expo run:android`).
2. Grant camera permission and hold **one hand** in frame with the front camera.
3. Confirm the skeleton follows your hand and the HUD shows `Hand Tracking`.
4. **Static poses:** show Open Palm, Fist, Pinch, Point, Victory — the Gesture
   pill and overlay tint update.
5. **Swipes:** from a resting hand, swipe left / right / up / down. The `Last`
   pill and the action strip update once per swipe; the cooldown pill shows the
   remaining re-arm time.
6. **Hold still:** keep the hand steady; `Hold Still` fires once and toggles
   hover mode.
7. **Cooldown / no duplicates:** perform one fast swipe and keep moving — it
   should only fire once until the hand settles.
8. **Tracking loss:** remove your hand mid-swipe — motion resets, no false swipe.
9. **Camera pause/resume** and **app background/foreground** — tracking stops
   cleanly and resumes without stale velocity.
10. Open **MOTION DEBUG** to watch palm/velocity/distance/consistency and tune
    thresholds live.

## Tuning

Defaults live in `src/constants/motionConfig.ts` (see `MotionConfig`):

- `minSwipeDistance` (0.16) — normalized travel required for a swipe.
- `minSwipeSpeed` (0.5/s) — normalized velocity gate (ignores small moves).
- `minConsistency` (0.55) — net/path straightness required.
- `cooldownMs` (450) — re-arm delay after a recognized gesture.
- `holdDurationMs` (700) — stillness required for Hold Still.
- `sensitivity` (1) — divides the distance/velocity thresholds (>1 = easier).
- `mirrorX` (true) — matches the mirrored front-camera preview.
- `enablePushGesture` (false) — optional depth push (z is noisy).

All of these are editable at runtime from the Motion Debug panel except mirroring
and push thresholds, which are in the config constant.

## Gesture → action mapping

`DEFAULT_ACTION_MAPPING` in `src/features/actions/gestureActionMapper.ts`. Remap
at runtime with `gestureActionMapper.setMapping(gesture, actionId | null)`.
Actions are applied by `src/stores/interaction-store.ts` to an in-app demo target
(item index, scroll offset, selection, hover, pause). The app never tries to
control the OS or other apps.

## Known limitations (Day 3)

- Hand-landmark detection is **Android-only** with the current plugin; iOS shows
  the camera preview but reports landmark tracking as unsupported (no fake data).
- Single-hand tracking (`numHands: 1`).
- Motion is 2D (x/y) for swipes; depth push is optional and off by default
  because MediaPipe `z` is noisy and device-dependent.
- Static pose actions require a short still-dwell; thresholds may need per-device
  tuning for lighting, camera angle and how much of the hand is visible.
- Motion sweeps assume the hand stays roughly palm-facing; extreme angles reduce
  accuracy.
- `scripts/motion-sim.ts` validates the math headlessly; physical-device runtime
  verification (real lighting/camera) is still required.
- Performance depends on device CPU/GPU; lower-end devices may run below 30 FPS.

## Day 4 candidates

- Continuous "air scroll" / drag using velocity integration with momentum.
- Two-hand support (`numHands: 2`) with per-hand gesture + motion state.
- Circle / rotate / grab-and-drag dynamic gestures.
- Confidence history graphs and adaptive per-device threshold auto-tuning.
- Custom Expo module for an iOS MediaPipe hand landmarker frame processor.
- Persist/remap gestures from a settings screen; haptic + sound feedback.
