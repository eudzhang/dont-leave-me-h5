import type { PlayerId } from '../types';

export type PlayerAnimation = 'idle' | 'run' | 'jump';

export interface Skin {
  name: string;
  mode: 'graphics' | 'sprites';
  colors: {
    background: number;
    player1: number;
    player2: number;
    platform: number;
    button: number;
    buttonPressed: number;
    door: number;
    spike: number;
    key: number;
    exit: number;
  };
  assetKeys: Partial<Record<string, string>>;
  assets?: Record<string, string>;
  playerAnimations?: Record<PlayerId, Record<PlayerAnimation, string[]>>;
  playerScale?: Record<PlayerId, number>;
  fallbackToGraphics: boolean;
}
