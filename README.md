# TOUCHLESS (Day 1) — Real-time Hand Tracking Foundation

Expo/React Native prototype that uses the **front camera + on-device MediaPipe Hand Landmarker** to detect one hand and render 21 landmarks over a live camera preview.

## What this Day 1 build includes

- Expo development-build app (Expo SDK 58 / RN 0.88 / React 19)
- Expo Router entry (`src/app`)
- Front-camera preview with VisionCamera
- Real frame processor pipeline (no mock landmarks)
- MediaPipe hand landmark detection (21 points, normalized coordinates)
- Skia overlay for landmark points + skeleton connections
- Zustand store for hand/telemetry state
- Premium dark HUD (camera/processing/tracking/FPS/latency/error)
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
    hand-tracking/        # frame processor + detection bridge
  services/               # platform/support checks
  stores/                 # Zustand state
  types/                  # shared types
  utils/                  # geometry/helpers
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

> iOS note: this Day 1 dependency set does not include an iOS MediaPipe hand-landmarker frame processor. You will get camera UI/permissions, but landmark detection is intentionally disabled on iOS by the support guard.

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
   - 21 landmark dots + skeleton lines follow your hand,
   - FPS/latency/status update in the HUD.
5. Tap **Pause/Resume** to verify camera enable/disable.
6. Background/foreground the app to verify camera session handling.

## Known limitations (Day 1)

- Hand landmark detection is wired for **Android only** with the current plugin (`expo-vision-camera-v4-mediapipe`).
- iOS has no real hand-landmark plugin in this dependency set (no simulated fallback).
- Single-hand tracking only (`numHands: 1`).
- No gesture classification yet (landmarks only).
- Performance depends on device GPU/CPU; lower-end devices may run below 30 FPS.
- Static checks were run in this environment; no physical-device runtime verification was performed here.

## Day 2 candidates

- Add an iOS-native MediaPipe hand landmarker frame processor (or custom Expo module)
- Add gesture recognizer (pinch/open palm/fist/swipe)
- Add smoothing/temporal filtering for jitter
- Add landmark confidence visualization and debug panel
- Add FPS graph and perf tuning per device
