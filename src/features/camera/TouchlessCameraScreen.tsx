import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';

import { HudOverlay } from '@/components/hud/HudOverlay';
import { MotionDebugPanel } from '@/components/debug/MotionDebugPanel';
import { HandOverlay } from '@/components/overlay/HandOverlay';
import { COLORS } from '@/constants/theme';
import { gestureActionMapper } from '@/features/actions/gestureActionMapper';
import { useHandTrackingFrameProcessor } from '@/features/hand-tracking/frame-processor';
import { getHandTrackingSupport } from '@/services/hand-tracking-support';
import { useInteractionStore } from '@/stores/interaction-store';
import { useMotionStore } from '@/stores/motion-store';
import { useTouchlessStore } from '@/stores/touchless-store';

const trackingSupport = getHandTrackingSupport();

export function TouchlessCameraScreen() {
  const device = useCameraDevice('front');
  const { hasPermission, requestPermission } = useCameraPermission();
  const cameraRef = useRef<Camera>(null);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const [cameraError, setCameraError] = useState<string | null>(null);
  const cameraEnabled = useTouchlessStore((s) => s.cameraEnabled);
  const setCameraEnabled = useTouchlessStore((s) => s.setCameraEnabled);
  const setCameraStatus = useTouchlessStore((s) => s.setCameraStatus);
  const setProcessingStatus = useTouchlessStore((s) => s.setProcessingStatus);
  const setPlatformSupport = useTouchlessStore((s) => s.setPlatformSupport);
  const setHandDetection = useTouchlessStore((s) => s.setHandDetection);

  const frameProcessor = useHandTrackingFrameProcessor();

  const isCameraActive = Boolean(hasPermission && cameraEnabled && appActive && device);

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setLayout({ width, height });
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
      if (state !== 'active') {
        setHandDetection(null);
        useMotionStore.getState().reset();
        gestureActionMapper.reset();
      }
    });
    return () => sub.remove();
  }, [setHandDetection]);

  // Route recognized gestures through the action mapper to the interaction layer.
  useEffect(() => {
    const unsubscribe = gestureActionMapper.subscribe((event) => {
      useInteractionStore.getState().applyAction(event);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!hasPermission) {
      void requestPermission();
    }
  }, [hasPermission, requestPermission]);

  useEffect(() => {
    setPlatformSupport(
      trackingSupport.supported ? 'supported' : 'unsupported',
      trackingSupport.reason,
    );
    if (!trackingSupport.supported) {
      setProcessingStatus('unsupported');
    }
  }, [setPlatformSupport, setProcessingStatus]);

  useEffect(() => {
    if (!hasPermission) {
      setCameraStatus('denied');
    } else if (!device) {
      setCameraStatus('unavailable');
    } else if (isCameraActive) {
      setCameraStatus('active');
    } else {
      setCameraStatus('paused');
    }
  }, [device, hasPermission, isCameraActive, setCameraStatus]);

  useEffect(
    () => () => {
      setHandDetection(null);
      useMotionStore.getState().reset();
      gestureActionMapper.reset();
    },
    [setHandDetection],
  );

  const toggleCamera = useCallback(() => {
    setCameraEnabled(!cameraEnabled);
    if (cameraEnabled) {
      setHandDetection(null);
      useMotionStore.getState().reset();
      gestureActionMapper.reset();
    }
  }, [cameraEnabled, setCameraEnabled, setHandDetection]);

  if (!hasPermission) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.centered}>
          <View style={styles.permissionCard}>
            <Text style={styles.eyebrow}>TOUCHLESS</Text>
            <Text style={styles.title}>Camera access required</Text>
            <Text style={styles.body}>
              TOUCHLESS uses the front camera to detect hand landmarks locally on your device. No frames are uploaded.
            </Text>
            <Pressable style={styles.primaryButton} onPress={() => void requestPermission()}>
              <Text style={styles.primaryButtonText}>Grant camera access</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.centered}>
          <View style={styles.permissionCard}>
            <Text style={styles.eyebrow}>TOUCHLESS</Text>
            <Text style={styles.title}>Front camera unavailable</Text>
            <Text style={styles.body}>
              No front-facing camera was found. Use a physical device with a front camera to test hand tracking.
            </Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root} onLayout={onLayout}>
      {cameraEnabled ? (
        <Camera
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isCameraActive}
          pixelFormat={trackingSupport.supported ? 'rgb' : 'yuv'}
          frameProcessor={trackingSupport.supported ? frameProcessor : undefined}
          onInitialized={() => setCameraError(null)}
          onError={(error) => setCameraError(error.message)}
          outputOrientation="device"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.cameraOff]}>
          <Text style={styles.cameraOffTitle}>Camera paused</Text>
          <Text style={styles.cameraOffBody}>Resume to continue local hand tracking.</Text>
        </View>
      )}

      <View style={styles.scrim} pointerEvents="none" />

      <HandOverlay width={layout.width} height={layout.height} mirrored />

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <HudOverlay
          cameraActive={isCameraActive}
          hasPermission={hasPermission}
          supportReason={trackingSupport.reason}
        />

        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Text style={styles.footerLabel}>Front camera · on-device</Text>
            <Text style={styles.footerHint}>
              {trackingSupport.supported
                ? 'Show one hand for live landmarks + gesture recognition.'
                : 'Android dev build required for live landmark detection.'}
            </Text>
            {cameraError ? <Text style={styles.errorText}>{cameraError}</Text> : null}
          </View>
          <Pressable
            onPress={toggleCamera}
            style={({ pressed }) => [styles.toggleButton, pressed && styles.toggleButtonPressed]}
          >
            <Text style={styles.toggleButtonText}>{cameraEnabled ? 'Pause' : 'Resume'}</Text>
          </Pressable>
        </View>

        <MotionDebugPanel />
      </SafeAreaView>

      {!cameraEnabled && (
        <View style={styles.pausedBadge} pointerEvents="none">
          <ActivityIndicator color={COLORS.cyan} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.10)',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  permissionCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surfaceStrong,
    borderColor: COLORS.border,
    borderWidth: 1,
    padding: 24,
    borderRadius: 24,
    gap: 12,
  },
  eyebrow: {
    color: COLORS.cyan,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.8,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
  },
  body: {
    color: COLORS.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  primaryButton: {
    marginTop: 8,
    backgroundColor: COLORS.violet,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surfaceStrong,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
  },
  footerLeft: {
    flex: 1,
    gap: 3,
  },
  footerLabel: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  footerHint: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 4,
  },
  toggleButton: {
    minWidth: 96,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.45)',
    alignItems: 'center',
  },
  toggleButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  toggleButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  cameraOff: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#090912',
    gap: 8,
  },
  cameraOffTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
  },
  cameraOffBody: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  pausedBadge: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -18,
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
