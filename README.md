# TOUCHLESS 🤚

### Touch-Free Interaction Powered by Hand Gestures

TOUCHLESS is a mobile application that enables touchless interaction through real-time hand gesture recognition using the device's front camera.

Built with **Expo, React Native, TypeScript, MediaPipe, VisionCamera, and Shopify Skia**, the application detects hand landmarks directly on the device, interprets hand poses and movements, and visualizes hand tracking through a live camera overlay.

The goal is to create a natural, responsive, and privacy-focused interaction experience where users can control application interfaces using hand gestures without physically touching the screen.

---

## ✨ Features

- **Real-Time Hand Tracking** — Detects 21 hand landmarks using MediaPipe Hand Landmarker.
- **On-Device Processing** — Hand landmark detection runs locally without uploading camera frames to a server.
- **Live Camera Preview** — Uses the front-facing camera for continuous hand tracking.
- **Hand Skeleton Visualization** — Renders a real-time hand skeleton overlay using Shopify Skia.
- **Gesture Recognition** — Recognizes common static hand gestures.
- **Motion Gesture Detection** — Supports the development of directional swipe and dynamic movement recognition.
- **Landmark Smoothing** — Uses One Euro filtering to reduce tracking jitter while maintaining responsiveness.
- **Gesture Stabilization** — Prevents rapid gesture changes through temporal consistency filtering.
- **Gesture-Based Actions** — Provides an extensible architecture for mapping recognized gestures to application actions.
- **Performance HUD** — Displays camera, tracking, processing, gesture, FPS, and latency information.
- **Developer Debug Panel** — Provides tracking and gesture diagnostics for debugging and sensitivity tuning.
- **Camera Lifecycle Management** — Handles camera permissions, pause/resume, and app foreground/background transitions.
- **Platform Awareness** — Reports platform limitations honestly instead of displaying simulated tracking results.

---

## 🖐️ Supported Gestures

| Gesture | Description |
|---|---|
| Open Palm | Detects an open hand |
| Fist | Detects a closed hand |
| Pinch | Detects thumb and index finger proximity |
| Point | Detects an index finger pointing pose |
| Victory | Detects a two-finger victory pose |
| Swipe Left | Detects horizontal movement to the left |
| Swipe Right | Detects horizontal movement to the right |
| Swipe Up | Detects upward movement |
| Swipe Down | Detects downward movement |
| Hold Still | Detects a relatively stable hand position |

Gesture availability may depend on the current implementation and platform support.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Expo SDK 58 | Mobile application development platform |
| React Native 0.88 | Cross-platform mobile UI |
| React 19 | Component-based UI architecture |
| TypeScript | Strict type safety |
| Expo Router | File-based navigation |
| VisionCamera | High-performance camera access |
| worklets-core | Frame processor execution |
| MediaPipe Hand Landmarker | Real-time hand landmark detection |
| Shopify Skia | GPU-accelerated hand skeleton rendering |
| React Native Reanimated | Smooth UI animations |
| Zustand | Application state management |

---

## 🏗️ Architecture

TOUCHLESS follows a modular architecture that separates camera processing, landmark detection, gesture interpretation, rendering, and application state.

```text
Front Camera
     |
     v
VisionCamera Frame Processor
     |
     v
MediaPipe Hand Landmarker
     |
     v
21 Hand Landmarks
     |
     v
Landmark Smoothing
     |
     v
Gesture Recognition Engine
     |
     +----------------------+
     |                      |
     v                      v
Static Gesture        Motion Gesture
Recognition           Recognition
     |                      |
     +----------+-----------+
                |
                v
       Gesture Stabilizer
                |
                v
       Gesture Action Mapper
                |
                v
       Touchless Interaction
                |
                v
     Live HUD + Skia Overlay
```

### Core Components

- **Camera Layer:** Manages camera access, frame processing, and lifecycle events.
- **Landmark Detection Layer:** Extracts real hand landmark coordinates using MediaPipe.
- **Smoothing Layer:** Reduces landmark jitter using One Euro filtering.
- **Gesture Recognition Layer:** Interprets hand poses and motion patterns.
- **Stabilization Layer:** Prevents unstable gesture classification.
- **Action Mapping Layer:** Converts recognized gestures into application-level actions.
- **Rendering Layer:** Visualizes hand landmarks and skeleton connections using Skia.
- **State Management Layer:** Maintains camera, tracking, gesture, and performance state using Zustand.

---

## 📂 Project Structure

```text
TOUCHLESS/
├── src/
│   ├── app/
│   │   └── index.tsx
│   │
│   ├── components/
│   │   ├── camera/
│   │   ├── overlay/
│   │   └── hud/
│   │
│   ├── features/
│   │   ├── camera/
│   │   ├── handTracking/
│   │   ├── gestures/
│   │   │   ├── static/
│   │   │   └── motion/
│   │   └── actions/
│   │
│   ├── services/
│   │   ├── handLandmarker.ts
│   │   ├── landmarkSmoothing.ts
│   │   ├── gestureRecognizer.ts
│   │   ├── motionTracker.ts
│   │   └── dynamicGestureRecognizer.ts
│   │
│   ├── stores/
│   │   ├── cameraStore.ts
│   │   └── gestureStore.ts
│   │
│   ├── types/
│   ├── utils/
│   ├── constants/
│   └── theme/
│
├── assets/
├── plugins/
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

*The structure represents the intended modular organization; individual filenames may vary as implementation evolves.*

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Expo development environment
- Android device with a front-facing camera
- Android development tools and SDK
- Xcode and macOS for iOS native development
- Physical device recommended for camera and real-time hand tracking

### Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/TOUCHLESS.git
```

Navigate to the project:

```bash
cd TOUCHLESS
```

Install dependencies:

```bash
npm install
```

### Android Development

Generate or configure the native Android project as required by the existing Expo setup:

```bash
npx expo prebuild
```

Build and run:

```bash
npx expo run:android
```

Start the Metro development server:

```bash
npx expo start
```

> TOUCHLESS uses native camera and MediaPipe integrations. A standard Expo Go environment is not sufficient for these native dependencies. Use a compatible development build or native application build.

---

## 📱 Platform Support

| Platform | Status |
|---|---|
| Android | Real hand landmark detection supported |
| iOS | Native hand landmarker integration pending |
| Web | Not currently supported |

Platform availability depends on the native MediaPipe integration and compatible camera/frame processor implementations.

Unsupported platforms should display an explicit support message rather than simulated tracking data.

---

## 🔒 Privacy

TOUCHLESS is designed around privacy-first hand tracking.

- Camera frames are processed locally on the device.
- Hand landmark detection does not require uploading camera frames.
- No cloud-based image processing is required.
- The application requests camera permission to enable hand tracking.
- Camera access can be paused or resumed by the user.

---

## ⚡ Performance

The application is designed for responsive real-time interaction.

Performance considerations include:

- Frame processor-based landmark detection
- Lightweight landmark filtering
- Efficient gesture calculations
- Bounded motion history
- GPU-accelerated skeleton rendering
- Controlled HUD update frequency
- Gesture stabilization to minimize false triggers

FPS and processing latency are monitored through the application's performance HUD.

Actual performance depends on the device, camera resolution, and native processing configuration.

---

## 🧪 Development and Testing

Testing focuses on:

- Camera permission handling
- Real hand landmark detection
- Landmark tracking stability
- Static gesture recognition accuracy
- Dynamic gesture detection
- False-positive prevention
- Gesture cooldown behavior
- Tracking loss and recovery
- Camera pause/resume
- App foreground/background transitions
- Real-time processing performance

---

## 🗺️ Roadmap

- [x] Front camera integration
- [x] Real-time MediaPipe hand landmark detection
- [x] 21-point hand tracking
- [x] One Euro landmark smoothing
- [x] Static gesture recognition
- [x] Temporal gesture stabilization
- [x] Skia hand skeleton overlay
- [x] Live performance HUD
- [x] Android platform support guard
- [ ] Dynamic swipe gesture recognition
- [ ] Gesture-to-action mapping system
- [ ] Advanced gesture debugging tools
- [ ] FPS graph and performance tuning
- [ ] Two-hand tracking
- [ ] Native iOS hand landmark detection
- [ ] Customizable touchless interaction controls
- [ ] Expanded gesture library

---

## 🎯 Vision

The long-term vision of TOUCHLESS is to transform traditional touch-based mobile interaction into a gesture-driven experience.

By combining real-time computer vision, motion tracking, and responsive UI controls, TOUCHLESS aims to make mobile interaction more intuitive, accessible, and hands-free.

---

## 🤝 Contributing

Contributions, ideas, and improvements are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your changes on a supported device.
5. Submit a pull request.

---

## 📄 License

Choose an appropriate open-source license for the project, such as the MIT License, before publishing the repository.

---

**TOUCHLESS — Interact without touching.** 🤚
```

---

