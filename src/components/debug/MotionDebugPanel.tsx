import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { COLORS } from '@/constants/theme';
import { useMotionStore } from '@/stores/motion-store';
import { clamp } from '@/utils/geometry';
import { formatDynamicGesture } from '@/utils/gesture-labels';

type StepperProps = {
  label: string;
  value: number;
  display: string;
  step: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

function Stepper({ label, value, display, step, min, max, onChange }: StepperProps) {
  const adjust = (delta: number) => {
    const next = Math.round((value + delta) * 1000) / 1000;
    onChange(clamp(next, min, max));
  };
  return (
    <View style={styles.stepperRow}>
      <Text style={styles.stepperLabel} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.stepperControls}>
        <Pressable
          onPress={() => adjust(-step)}
          style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
        >
          <Text style={styles.stepButtonText}>−</Text>
        </Pressable>
        <Text style={styles.stepperValue}>{display}</Text>
        <Pressable
          onPress={() => adjust(step)}
          style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
        >
          <Text style={styles.stepButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readout}>
      <Text style={styles.readoutLabel}>{label}</Text>
      <Text style={styles.readoutValue}>{value}</Text>
    </View>
  );
}

export function MotionDebugPanel() {
  const [open, setOpen] = useState(false);
  const snapshot = useMotionStore((s) => s.snapshot);
  const config = useMotionStore((s) => s.config);
  const lastDynamicGesture = useMotionStore((s) => s.lastDynamicGesture);
  const lastDynamicTimestamp = useMotionStore((s) => s.lastDynamicTimestamp);
  const cooldownRemainingMs = useMotionStore((s) => s.cooldownRemainingMs);
  const isCoolingDown = useMotionStore((s) => s.isCoolingDown);
  const updateConfig = useMotionStore((s) => s.updateConfig);
  const resetConfig = useMotionStore((s) => s.resetConfig);

  const lastAge =
    lastDynamicTimestamp > 0 && snapshot.timestamp > 0
      ? `${Math.max(0, Math.round((snapshot.timestamp - lastDynamicTimestamp) / 100) / 10)}s ago`
      : '—';

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {open ? (
        <View style={styles.panel}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>MOTION DEBUG</Text>
            <Pressable
              onPress={resetConfig}
              style={({ pressed }) => [styles.resetButton, pressed && styles.pressed]}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.readoutGrid}>
              <Readout label="Palm X" value={snapshot.palm.x.toFixed(3)} />
              <Readout label="Palm Y" value={snapshot.palm.y.toFixed(3)} />
              <Readout label="Vel X" value={`${snapshot.velocityX.toFixed(2)}/s`} />
              <Readout label="Vel Y" value={`${snapshot.velocityY.toFixed(2)}/s`} />
              <Readout label="Speed" value={`${snapshot.speed.toFixed(2)}/s`} />
              <Readout label="Distance" value={snapshot.distance.toFixed(3)} />
              <Readout label="Duration" value={`${Math.round(snapshot.durationMs)}ms`} />
              <Readout label="Consistency" value={snapshot.consistency.toFixed(2)} />
              <Readout label="Still" value={`${Math.round(snapshot.stillDurationMs)}ms`} />
              <Readout label="Progress" value={`${Math.round(snapshot.swipeProgress * 100)}%`} />
              <Readout label="Class" value={formatDynamicGesture(snapshot.classification)} />
              <Readout label="State" value={snapshot.motionState} />
              <Readout label="Last gesture" value={formatDynamicGesture(lastDynamicGesture)} />
              <Readout label="Last at" value={lastAge} />
              <Readout
                label="Cooldown"
                value={isCoolingDown ? `${Math.ceil(cooldownRemainingMs)}ms` : 'ready'}
              />
              <Readout label="Depth Δ" value={snapshot.depthDelta.toFixed(3)} />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>THRESHOLDS</Text>
              <Stepper
                label="Velocity"
                value={config.minSwipeSpeed}
                display={`${config.minSwipeSpeed.toFixed(2)}/s`}
                step={0.05}
                min={0.1}
                max={2}
                onChange={(minSwipeSpeed) => updateConfig({ minSwipeSpeed })}
              />
              <Stepper
                label="Distance"
                value={config.minSwipeDistance}
                display={config.minSwipeDistance.toFixed(2)}
                step={0.01}
                min={0.05}
                max={0.4}
                onChange={(minSwipeDistance) => updateConfig({ minSwipeDistance })}
              />
              <Stepper
                label="Cooldown"
                value={config.cooldownMs}
                display={`${Math.round(config.cooldownMs)}ms`}
                step={50}
                min={100}
                max={2000}
                onChange={(cooldownMs) => updateConfig({ cooldownMs })}
              />
              <Stepper
                label="Sensitivity"
                value={config.sensitivity}
                display={`${config.sensitivity.toFixed(1)}x`}
                step={0.1}
                min={0.5}
                max={2}
                onChange={(sensitivity) => updateConfig({ sensitivity })}
              />
              <Stepper
                label="Hold time"
                value={config.holdDurationMs}
                display={`${Math.round(config.holdDurationMs)}ms`}
                step={100}
                min={300}
                max={2000}
                onChange={(holdDurationMs) => updateConfig({ holdDurationMs })}
              />
              <Pressable
                onPress={() =>
                  updateConfig({ enablePushGesture: !config.enablePushGesture })
                }
                style={({ pressed }) => [styles.toggleRow, pressed && styles.pressed]}
              >
                <Text style={styles.stepperLabel}>Push forward (depth)</Text>
                <View
                  style={[
                    styles.toggleIndicator,
                    config.enablePushGesture && styles.toggleIndicatorOn,
                  ]}
                >
                  <Text style={styles.toggleIndicatorText}>
                    {config.enablePushGesture ? 'ON' : 'OFF'}
                  </Text>
                </View>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      ) : null}

      <Pressable
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
      >
        <Text style={styles.fabText}>{open ? 'CLOSE DEBUG' : 'MOTION DEBUG'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 14,
    bottom: 104,
    alignItems: 'flex-start',
  },
  fab: {
    marginTop: 8,
    backgroundColor: 'rgba(34, 211, 238, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  fabText: {
    color: COLORS.cyan,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  panel: {
    width: 300,
    maxHeight: 420,
    backgroundColor: COLORS.surfaceStrong,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    gap: 8,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  panelTitle: {
    color: COLORS.cyan,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  resetButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  resetButtonText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 4,
  },
  readoutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  readout: {
    width: '47%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  readoutLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    flexShrink: 1,
  },
  readoutValue: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  section: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.07)',
    paddingTop: 8,
  },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepperLabel: {
    color: COLORS.text,
    fontSize: 11,
    flexShrink: 1,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepButton: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.4)',
  },
  stepButtonText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
  },
  stepperValue: {
    minWidth: 62,
    textAlign: 'center',
    color: COLORS.cyan,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 2,
  },
  toggleIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  toggleIndicatorOn: {
    backgroundColor: 'rgba(52, 211, 153, 0.14)',
    borderColor: 'rgba(52, 211, 153, 0.4)',
  },
  toggleIndicatorText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
