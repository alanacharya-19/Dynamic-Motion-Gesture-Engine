import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/constants/theme';
import { useTouchlessStore } from '@/stores/touchless-store';
import { formatFps } from '@/utils/geometry';
import { formatGesture } from '@/utils/gesture-labels';

type Props = {
  cameraActive: boolean;
  hasPermission: boolean;
  supportReason: string | null;
};

type Tone = 'default' | 'ok' | 'warn' | 'danger';

function Pill({ label, tone = 'default' }: { label: string; tone?: Tone }) {
  const toneStyle =
    tone === 'ok'
      ? styles.pillOk
      : tone === 'warn'
        ? styles.pillWarn
        : tone === 'danger'
          ? styles.pillDanger
          : null;
  return (
    <View style={[styles.pill, toneStyle]}>
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

export function HudOverlay({ cameraActive, hasPermission, supportReason }: Props) {
  const handDetected = useTouchlessStore((s) => s.handDetected);
  const handedness = useTouchlessStore((s) => s.handedness);
  const currentGesture = useTouchlessStore((s) => s.currentGesture);
  const processingStatus = useTouchlessStore((s) => s.processingStatus);
  const platformSupport = useTouchlessStore((s) => s.platformSupport);
  const fps = useTouchlessStore((s) => s.fps);
  const latency = useTouchlessStore((s) => s.latency);
  const delegate = useTouchlessStore((s) => s.delegate);
  const error = useTouchlessStore((s) => s.error);

  const supported = platformSupport === 'supported';

  const cameraLabel = !hasPermission ? 'No Access' : cameraActive ? 'On' : 'Off';
  const cameraTone: Tone = !hasPermission ? 'danger' : cameraActive ? 'ok' : 'warn';

  const trackingStatus = supported ? (handDetected ? 'Tracking' : 'Searching') : 'Unsupported';
  const trackingTone: Tone = !supported ? 'warn' : handDetected ? 'ok' : 'default';

  const gestureLabel = formatGesture(currentGesture.name);
  const gestureTone: Tone = currentGesture.name === 'unknown' ? 'default' : 'ok';

  const processorLabel =
    processingStatus === 'processing'
      ? 'Processing'
      : processingStatus === 'unsupported'
        ? 'Off'
        : processingStatus === 'error'
          ? 'Error'
          : 'Idle';
  const processorTone: Tone =
    processingStatus === 'error'
      ? 'danger'
      : processingStatus === 'unsupported'
        ? 'warn'
        : processingStatus === 'processing'
          ? 'ok'
          : 'default';

  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.topRow}>
        <View style={styles.brandCard}>
          <Text style={styles.brandKicker}>TOUCHLESS / DAY 2</Text>
          <Text style={styles.brandTitle}>Gesture + Smoothing Layer</Text>
        </View>
        <View style={styles.fpsCard}>
          <Text style={styles.fpsValue}>{formatFps(fps)}</Text>
          <Text style={styles.fpsLabel}>FPS</Text>
        </View>
      </View>

      <View style={styles.bottomCard}>
        <View style={styles.statusRow}>
          <Pill label={`Camera ${cameraLabel}`} tone={cameraTone} />
          <Pill label={`MediaPipe ${supported ? 'Ready' : 'Off'}`} tone={supported ? 'ok' : 'warn'} />
          <Pill label={`Hand ${trackingStatus}`} tone={trackingTone} />
          <Pill label={`Hands ${handDetected ? 1 : 0}`} tone={handDetected ? 'ok' : 'default'} />
          <Pill label={`Gesture ${gestureLabel}`} tone={gestureTone} />
          <Pill label={`Processor ${processorLabel}`} tone={processorTone} />
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            {handDetected
              ? `${handedness} hand · ${gestureLabel} ${(currentGesture.confidence * 100).toFixed(0)}% · smoothed`
              : '21 landmarks · local-only'}
          </Text>
          <Text style={styles.metaText}>
            {latency > 0 ? `${latency}ms frame` : 'no frame yet'}
            {delegate ? ` · ${delegate}` : ''}
          </Text>
        </View>
        {supportReason ? <Text style={styles.warningText}>{supportReason}</Text> : null}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 130,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  brandCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    maxWidth: 260,
  },
  brandKicker: {
    color: COLORS.cyan,
    fontSize: 11,
    letterSpacing: 1.6,
    fontWeight: '700',
    marginBottom: 4,
  },
  brandTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
  },
  fpsCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    minWidth: 72,
  },
  fpsValue: {
    color: COLORS.violet,
    fontSize: 26,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  fpsLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    letterSpacing: 1.2,
    fontWeight: '600',
  },
  bottomCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 18,
    gap: 10,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  pillOk: {
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
    borderColor: 'rgba(52, 211, 153, 0.35)',
  },
  pillWarn: {
    backgroundColor: 'rgba(251, 191, 36, 0.10)',
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  pillDanger: {
    backgroundColor: 'rgba(251, 113, 133, 0.10)',
    borderColor: 'rgba(251, 113, 133, 0.35)',
  },
  pillText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 12,
    flexShrink: 1,
  },
  warningText: {
    color: COLORS.warning,
    fontSize: 12,
    lineHeight: 17,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    lineHeight: 17,
  },
});
