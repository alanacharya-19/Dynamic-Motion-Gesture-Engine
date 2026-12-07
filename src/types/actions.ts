import type { GestureName } from '@/types/hand-tracking';
import type { DynamicGestureName, MotionDirection } from '@/types/motion';

/** Every gesture that can be mapped to an in-app action. */
export type ActionGesture = Exclude<GestureName, 'unknown'> | DynamicGestureName;

export type GestureEventKind = 'static' | 'dynamic';

export type GestureActionId =
  | 'previous_item'
  | 'next_item'
  | 'scroll_up'
  | 'scroll_down'
  | 'toggle_interaction'
  | 'stop_interaction'
  | 'select'
  | 'activate_hover';

export interface GestureActionDefinition {
  id: GestureActionId;
  label: string;
  description: string;
}

/** Emitted by the motion/static pipeline before action mapping. */
export interface RecognizedGestureEvent {
  gesture: ActionGesture;
  kind: GestureEventKind;
  confidence: number;
  timestamp: number;
  direction?: MotionDirection;
}

/** Emitted by the action mapper after a gesture resolves to an action. */
export interface GestureActionEvent {
  actionId: GestureActionId;
  sourceGesture: ActionGesture;
  confidence: number;
  timestamp: number;
  direction?: MotionDirection;
}

export type GestureActionListener = (event: GestureActionEvent) => void;
