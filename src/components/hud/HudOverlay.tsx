import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/constants/theme';
import { ACTION_DEFINITIONS } from '@/features/actions/gestureActionMapper';
import { useInteractionStore } from '@/stores/interaction-store';
import { useMotionStore } from '@/stores/motion-store';
import { useTouchlessStore } from '@/stores/touchless-store';
import { formatFps } from '@/utils/geometry';
import {
  formatDirection,
  formatDynamicGesture,
  formatGesture,
} from '@/utils/gesture-labels';

type Props = {
  cameraActive: boolean;
  hasPermission: boolean;
  supportReason: string | null;
};

type Tone = 'default' | 'ok' | 'warn' | 'danger' | 'info';

function Pill({ label, tone = 'default' }: { label: string; tone?: Tone }) {
  const toneStyle =
    tone === 'ok'
      ? styles.pillOk
      : tone === 'warn'
        ? styles.pillWarn
        : tone === 'danger'
          ? styles.pillDanger
          : tone === 'info'
            ? styles.pillInfo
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

  const snapshot = useMotionStore((s) => s.snapshot);
  const lastDynamicGesture = useMotionStore((s) => s.lastDynamicGesture);
  const cooldownRemainingMs = useMotionStore((s) => s.cooldownRemainingMs);
  const isCoolingDown = useMotionStore((s) => s.isCoolingDown);

  const lastAction = useInteractionStore((s) => s.lastAction);
  const itemIndex = useInteractionStore((s) => s.itemIndex);
  const itemCount = useInteractionStore((s) => s.itemCount);
  const scrollOffset = useInteractionStore((s) => s.scrollOffset);
  const hoverMode = useInteractionStore((s) => s.hoverMode);
  const interactionPaused = useInteractionStore((s) => s.paused);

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

  const motionStateLabel =
    snapshot.motionState === 'moving'
      ? 'Moving'
      : snapshot.motionState === 'holding'
        ? 'Holding'
        : 'Idle';
  const motionTone: Tone =
    snapshot.motionState === 'moving'
      ? 'info'
      : snapshot.motionState === 'holding'
        ? 'ok'
        : 'default';

  const cooldownLabel =
    isCoolingDown || cooldownRemainingMs > 0
      ? `Cooling ${Math.ceil(cooldownRemainingMs)}ms`
      : 'Ready';
  const cooldownTone: Tone = isCoolingDown || cooldownRemainingMs > 0 ? 'warn' : 'ok';

  const lastDynamicLabel = formatDynamicGesture(lastDynamicGesture);
  const lastDynamicTone: Tone = lastDynamicGesture === 'none' ? 'default' : 'info';

  const lastActionLabel = lastAction ? ACTION_DEFINITIONS[lastAction].label : 'None';
  const interactionTone: Tone = interactionPaused
    ? 'warn'
    : hoverMode
      ? 'info'
      : 'default';

  const swipeProgressPercent = Math.round(snapshot.swipeProgress * 100);

  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.topRow}>
        <View style={styles.brandCard}>
          <Text style={styles.brandKicker}>TOUCHLESS / DAY 3</Text>
          <Text style={styles.brandTitle}>Motion Gesture Engine</Text>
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
          <Pill label={`Gesture ${gestureLabel}`} tone={gestureTone} />
          <Pill label={`Processor ${processorLabel}`} tone={processorTone} />
        </View>

        <View style={styles.statusRow}>
          <Pill label={`Motion ${motionStateLabel}`} tone={motionTone} />
          <Pill label={`Dir ${formatDirection(snapshot.direction)}`} tone={snapshot.direction === 'none' ? 'default' : 'info'} />
          <Pill label={`Last ${lastDynamicLabel}`} tone={lastDynamicTone} />
          <Pill label={cooldownLabel} tone={cooldownTone} />
        </View>

        <View style={styles.progressBlock}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${swipeProgressPercent}%` }]} />
          </View>
          <View style={styles.progressMeta}>
            <Text style={styles.metaText}>
              swipe {swipeProgressPercent}% · v {snapshot.speed.toFixed(2)}/s
            </Text>
            <Text style={styles.metaText}>
              d {snapshot.distance.toFixed(2)} · {Math.round(snapshot.durationMs)}ms
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            {handDetected
              ? `${handedness} · ${gestureLabel} ${(currentGesture.confidence * 100).toFixed(0)}% · ${formatDynamicGesture(snapshot.classification)}`
              : '21 landmarks · local-only'}
          </Text>
          <Text style={styles.metaText}>
            {latency > 0 ? `${latency}ms frame` : 'no frame yet'}
            {delegate ? ` · ${delegate}` : ''}
          </Text>
        </View>

        <View style={[styles.actionRow, interactionTone === 'warn' ? styles.actionRowPaused : null]}>
          <Text style={styles.actionText} numberOfLines={1}>
            Action · {lastActionLabel} · Item {itemIndex + 1}/{itemCount} · Scroll {scrollOffset}
            {hoverMode ? ' · Hover' : ''}
            {interactionPaused ? ' · Paused' : ''}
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
    paddingBottom: 150,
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
  pillInfo: {
    backgroundColor: 'rgba(34, 211, 238, 0.10)',
    borderColor: 'rgba(34, 211, 238, 0.35)',
  },
  pillText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  progressBlock: {
    gap: 6,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.cyan,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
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
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.07)',
    paddingTop: 8,
  },
  actionRowPaused: {
    borderTopColor: 'rgba(251, 191, 36, 0.35)',
  },
  actionText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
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
