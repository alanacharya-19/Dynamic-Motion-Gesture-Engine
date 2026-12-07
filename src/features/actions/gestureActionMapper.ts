import type {
  ActionGesture,
  GestureActionDefinition,
  GestureActionEvent,
  GestureActionId,
  GestureActionListener,
  RecognizedGestureEvent,
} from '@/types/actions';

export const ACTION_DEFINITIONS: Record<GestureActionId, GestureActionDefinition> = {
  previous_item: {
    id: 'previous_item',
    label: 'Previous item',
    description: 'Move selection to the previous item.',
  },
  next_item: {
    id: 'next_item',
    label: 'Next item',
    description: 'Move selection to the next item.',
  },
  scroll_up: {
    id: 'scroll_up',
    label: 'Scroll up',
    description: 'Scroll the active surface up.',
  },
  scroll_down: {
    id: 'scroll_down',
    label: 'Scroll down',
    description: 'Scroll the active surface down.',
  },
  toggle_interaction: {
    id: 'toggle_interaction',
    label: 'Pause / Resume',
    description: 'Toggle the touchless interaction layer.',
  },
  stop_interaction: {
    id: 'stop_interaction',
    label: 'Stop interaction',
    description: 'Pause all touchless actions.',
  },
  select: {
    id: 'select',
    label: 'Select / Confirm',
    description: 'Select the current item.',
  },
  activate_hover: {
    id: 'activate_hover',
    label: 'Hover mode',
    description: 'Toggle hover preview mode.',
  },
};

/**
 * Default gesture -> action mapping. Deliberately only maps gestures that have
 * well-defined in-app actions (point/victory are left unmapped).
 */
export const DEFAULT_ACTION_MAPPING: Partial<Record<ActionGesture, GestureActionId>> = {
  swipe_left: 'previous_item',
  swipe_right: 'next_item',
  swipe_up: 'scroll_up',
  swipe_down: 'scroll_down',
  pinch: 'select',
  open_palm: 'toggle_interaction',
  fist: 'stop_interaction',
  hold_still: 'activate_hover',
  push_forward: 'select',
};

/**
 * Decouples gesture recognition from action execution.
 * Recognizers emit `RecognizedGestureEvent`s; subscribers receive typed
 * `GestureActionEvent`s. Repeated identical gestures are rate-limited.
 */
export class GestureActionMapper {
  private mapping: Partial<Record<ActionGesture, GestureActionId>> = {
    ...DEFAULT_ACTION_MAPPING,
  };
  private readonly listeners = new Set<GestureActionListener>();
  private readonly lastDispatch = new Map<ActionGesture, number>();

  constructor(private readonly minIntervalMs = 180) {}

  subscribe(listener: GestureActionListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  handle(event: RecognizedGestureEvent): GestureActionEvent | null {
    const actionId = this.mapping[event.gesture];
    if (!actionId) return null;

    const last = this.lastDispatch.get(event.gesture) ?? 0;
    if (event.timestamp - last < this.minIntervalMs) return null;
    this.lastDispatch.set(event.gesture, event.timestamp);

    const actionEvent: GestureActionEvent = {
      actionId,
      sourceGesture: event.gesture,
      confidence: event.confidence,
      timestamp: event.timestamp,
      direction: event.direction,
    };
    for (const listener of this.listeners) {
      listener(actionEvent);
    }
    return actionEvent;
  }

  setMapping(gesture: ActionGesture, actionId: GestureActionId | null): void {
    const next = { ...this.mapping };
    if (actionId === null) {
      delete next[gesture];
    } else {
      next[gesture] = actionId;
    }
    this.mapping = next;
  }

  getMapping(): Partial<Record<ActionGesture, GestureActionId>> {
    return this.mapping;
  }

  reset(): void {
    this.lastDispatch.clear();
  }
}

/** Shared instance used by the camera pipeline and the interaction layer. */
export const gestureActionMapper = new GestureActionMapper();
