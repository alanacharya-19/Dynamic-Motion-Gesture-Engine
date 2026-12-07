import { create } from 'zustand';

import type {
  ActionGesture,
  GestureActionEvent,
  GestureActionId,
} from '@/types/actions';

export interface ActionLogEntry {
  actionId: GestureActionId;
  gesture: ActionGesture;
  timestamp: number;
  ignored: boolean;
}

interface InteractionState {
  itemCount: number;
  itemIndex: number;
  scrollOffset: number;
  maxScroll: number;
  hoverMode: boolean;
  paused: boolean;
  selectedIndex: number | null;
  lastAction: GestureActionId | null;
  lastGesture: ActionGesture | null;
  lastActionAt: number;
  actionCount: number;
  log: ActionLogEntry[];
  applyAction: (event: GestureActionEvent) => void;
  reset: () => void;
}

const MAX_LOG = 12;

const initialState = {
  itemCount: 5,
  itemIndex: 0,
  scrollOffset: 0,
  maxScroll: 20,
  hoverMode: false,
  paused: false,
  selectedIndex: null as number | null,
  lastAction: null as GestureActionId | null,
  lastGesture: null as ActionGesture | null,
  lastActionAt: 0,
  actionCount: 0,
  log: [] as ActionLogEntry[],
};

/**
 * Minimal in-app interaction target. Demonstrates that recognized gestures can
 * drive real state changes without attempting to control the OS or other apps.
 */
export const useInteractionStore = create<InteractionState>((set, get) => ({
  ...initialState,
  applyAction: (event) => {
    const state = get();
    const { actionId } = event;

    const canMutate =
      !state.paused ||
      actionId === 'toggle_interaction' ||
      actionId === 'stop_interaction';

    let itemIndex = state.itemIndex;
    let scrollOffset = state.scrollOffset;
    let hoverMode = state.hoverMode;
    let paused = state.paused;
    let selectedIndex = state.selectedIndex;
    let ignored = false;

    if (!canMutate) {
      ignored = true;
    } else {
      switch (actionId) {
        case 'previous_item':
          itemIndex =
            (state.itemIndex - 1 + state.itemCount) % state.itemCount;
          break;
        case 'next_item':
          itemIndex = (state.itemIndex + 1) % state.itemCount;
          break;
        case 'scroll_up':
          scrollOffset = Math.max(0, state.scrollOffset - 1);
          break;
        case 'scroll_down':
          scrollOffset = Math.min(state.maxScroll, state.scrollOffset + 1);
          break;
        case 'toggle_interaction':
          paused = !state.paused;
          if (paused) hoverMode = false;
          break;
        case 'stop_interaction':
          paused = true;
          hoverMode = false;
          break;
        case 'select':
          selectedIndex = state.itemIndex;
          break;
        case 'activate_hover':
          hoverMode = !state.hoverMode;
          break;
        default:
          break;
      }
    }

    const entry: ActionLogEntry = {
      actionId,
      gesture: event.sourceGesture,
      timestamp: event.timestamp,
      ignored,
    };

    set({
      itemIndex,
      scrollOffset,
      hoverMode,
      paused,
      selectedIndex,
      lastAction: actionId,
      lastGesture: event.sourceGesture,
      lastActionAt: event.timestamp,
      actionCount: state.actionCount + 1,
      log: [entry, ...state.log].slice(0, MAX_LOG),
    });
  },
  reset: () => set({ ...initialState }),
}));
