# TOUCHLESS (Day 2) — Gesture + Smoothing Layer

Expo/React Native prototype that uses the **front camera + on-device MediaPipe Hand Landmarker** to detect one hand, smooth its 21 landmarks, recognize a small set of static gestures, and render everything over a live camera preview.

## What this Day 2 build includes

- Expo development-build app (Expo SDK 58 / RN 0.88 / React 19)
- Expo Router entry (`src/app`)
- Front-camera preview with VisionCamera
- Real frame processor pipeline (no mock landmarks)
- MediaPipe hand landmark detection (21 points, normalized coordinates)
- **One Euro landmark smoothing** to remove jitter without adding visible lag
- **Static gesture recognition**: open palm, fist, pinch, point, victory
- **Temporal gesture stabilizer** so gestures only change after 3 consistent frames
- **Gesture-tinted Skia overlay** (fingertips/connections change color per gesture)
- Zustand store for hand/gesture/telemetry state
- Premium dark HUD (camera/processing/tracking/gesture/FPS/latency/error)
- Camera pause/resume + foreground/background handling
- Local-only processing (no frame upload/network inference)

## Tech stack

- `expo` + `expo-dev-client`
- `react-native-vision-camera` (camera + frame processors)
- `react-native-worklets-core` (worklet runtime for frame processors)
- `expo-vision-camera-v4-mediapipe` (native MediaPipe hand landmarker plugin)
- `@shopify/react-native-skia` (overlay rendering)
- `react-native-reanimated`
- `zustand`
- TypeScript (strict)

## Project structure

```text
src/
  app/                    # Expo Router routes
  components/
    hud/                  # status UI overlay
    overlay/              # Skia hand skeleton overlay
  features/
    camera/               # camera screen + lifecycle/permissions
    hand-tracking/        # frame processor, smoothing, gesture recognition, pipeline
  services/               # platform/support checks
  stores/                 # Zustand state
  types/                  # shared types
  utils/                  # geometry/gesture labels/helpers
  constants/              # theme/connections
assets/
  models/hand_landmarker.task
```

## Native/setup notes (important)

- **Android:** supported for real hand landmark detection in this build (MediaPipe plugin is Android-native).
- **iOS:** camera preview/permissions work, but this specific MediaPipe frame-processor package does **not** provide an iOS hand-landmarker implementation. The app reports this honestly in the HUD (no fake landmarks).
- A **development build** is required (VisionCamera + native frame processor). Expo Go is not sufficient.
- Camera frames are processed on-device only.

## Install

```bash
npm install
```

The MediaPipe model file is already included at `assets/models/hand_landmarker.task` (and copied to `assets/hand_landmarker.task` for plugin discovery).

## Run (development build)

### Android (real device recommended)

```bash
npx expo run:android
```

Then start Metro if needed:

```bash
npx expo start --dev-client
```

### iOS (real device required for camera)

```bash
npx expo run:ios --device
```

Then:

```bash
npx expo start --dev-client
```

> iOS note: this Day 2 dependency set does not include an iOS MediaPipe hand-landmarker frame processor. You will get camera UI/permissions, but landmark detection is intentionally disabled on iOS by the support guard.

## Quality checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

## How to test on a physical phone

1. Build and install a dev client on a physical device (`npx expo run:android` or `npx expo run:ios --device`).
2. Open the app and grant camera permission.
3. Use the **front camera** and hold one hand in frame.
4. Confirm:
   - camera preview is live,
   - "Hand Tracking/Searching" status changes,
   - 21 landmark dots + skeleton lines follow your hand smoothly,
   - the **Gesture** pill updates and the overlay tint changes per gesture,
   - FPS/latency/status update in the HUD.
5. Try each static gesture and verify it appears after a brief (~100ms) stabilization delay:
   - **Open Palm** — all fingers + thumb extended
   - **Fist** — all fingers curled, thumb folded
   - **Pinch** — thumb and index tips close together
   - **Point** — index only
   - **Victory** — index + middle only
6. Tap **Pause/Resume** to verify camera enable/disable.
7. Background/foreground the app to verify camera session handling.

## Gesture tuning

Gesture thresholds live in `src/features/hand-tracking/gesture-recognition.ts`:
- `MIN_POINT` (0.5) controls how extended a finger must be to count.
- The pinch distance ratio (0.32 of hand size) and the `supportsPinch` guard prevent fists from reading as pinches.
- `STABLE_FRAMES` (3) controls how long a gesture must persist before the HUD/overlay updates.

Smoothing is tuned in `src/features/hand-tracking/landmark-smoother.ts` via the One Euro `minCutoff`/`beta` values. Raise `beta` for more responsiveness, lower `minCutoff` for less jitter.

## Known limitations (Day 2)

- Hand landmark detection is wired for **Android only** with the current plugin (`expo-vision-camera-v4-mediapipe`).
- iOS has no real hand-landmark plugin in this dependency set (no simulated fallback).
- Single-hand tracking only (`numHands: 1`).
- Gestures are **static-pose heuristics only** — no swipe/dynamic gestures yet.
- Gesture accuracy varies with camera angle, lighting, and how much of the hand is visible; thresholds may need per-device tuning.
- Performance depends on device GPU/CPU; lower-end devices may run below 30 FPS.
- Static checks were run in this environment; no physical-device runtime verification was performed here.

## Day 3 candidates

- Add swipe / motion gestures using palm-center velocity over a time window
- Add an iOS-native MediaPipe hand landmarker frame processor (or custom Expo module)
- Add a debug panel: per-finger extension scores, pinch ratio, confidence history
- Add an FPS graph and adaptive smoothing/perf tuning per device
- Support two hands (`numHands: 2`) and per-hand gesture state
