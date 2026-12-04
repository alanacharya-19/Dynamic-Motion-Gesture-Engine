import { Platform } from 'react-native';

export type HandTrackingSupport = {
  supported: boolean;
  reason: string | null;
};

export function getHandTrackingSupport(): HandTrackingSupport {
  // expo-vision-camera-v4-mediapipe ships an Android-native frame processor plugin.
  // iOS support is not implemented by the package, so we fail honestly instead of faking.
  if (Platform.OS === 'android') {
    return { supported: true, reason: null };
  }

  if (Platform.OS === 'ios') {
    return {
      supported: false,
      reason:
        'The selected MediaPipe VisionCamera plugin is Android-only. This build shows the real camera preview, but hand landmarks are unavailable on iOS until an iOS plugin is added.',
    };
  }

  return {
    supported: false,
    reason: 'Hand tracking is only supported on Android devices in this Day 1 build.',
  };
}
