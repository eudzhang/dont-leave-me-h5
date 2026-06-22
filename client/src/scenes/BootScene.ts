import Phaser from 'phaser';
import { cuteSkin } from '../skins/cute/skin';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    for (const [key, url] of Object.entries(cuteSkin.assets ?? {})) {
      this.load.image(key, url);
    }
  }

  create() {
    this.scene.start('game');
  }
}
