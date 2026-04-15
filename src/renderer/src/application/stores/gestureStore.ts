import { create } from 'zustand'
import { GestureType } from '@renderer/infrastructure/ws/gestureWs'

interface GestureState {
  isGestureMode: boolean
  isConnected: boolean
  lastGesture: GestureType | null
  handX: number
  handY: number
  leftX: number
  leftY: number
  rightX: number
  rightY: number
  setGestureMode: (active: boolean) => void
  setConnected: (connected: boolean) => void
  updateGesture: (gesture: GestureType, coords: {
    hand_x: number
    hand_y: number
    left_x: number
    left_y: number
    right_x: number
    right_y: number
  }) => void
}

export const useGestureStore = create<GestureState>((set) => ({
  isGestureMode: false,
  isConnected: false,
  lastGesture: null,
  handX: 0.5,
  handY: 0.5,
  leftX: 0.5,
  leftY: 0.5,
  rightX: 0.5,
  rightY: 0.5,
  setGestureMode: (isGestureMode) => set({ isGestureMode }),
  setConnected: (isConnected) => set({ isConnected }),
  updateGesture: (gesture, coords) => set({
    lastGesture: gesture,
    handX: coords.hand_x,
    handY: coords.hand_y,
    leftX: coords.left_x,
    leftY: coords.left_y,
    rightX: coords.right_x,
    rightY: coords.right_y
  })
}))
