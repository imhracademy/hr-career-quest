export interface SpriteActionConfig {
  imageUrl: string;
  totalFrames: number;
  frameWidth: number;
  frameHeight: number;
  fps: number;
  loop?: boolean;
}

export interface SpriteAnimationState {
  currentAction: string;
  currentFrame: number;
  timer: number;
}

export class SpriteRenderer {
  private configs: Record<string, SpriteActionConfig>;

  constructor(configs: Record<string, SpriteActionConfig>) {
    this.configs = configs;
  }

  /**
   * Advances the animation state based on delta time.
   */
  getNextState(
    currentState: SpriteAnimationState,
    deltaTime: number,
  ): SpriteAnimationState {
    const config = this.configs[currentState.currentAction];
    if (!config) return currentState;

    const nextState = {...currentState};
    nextState.timer += deltaTime;
    const frameDuration = 1 / config.fps;

    if (nextState.timer >= frameDuration) {
      const framesToAdvance = Math.floor(nextState.timer / frameDuration);
      nextState.timer %= frameDuration;
      nextState.currentFrame =
        (nextState.currentFrame + framesToAdvance) % config.totalFrames;

      if (
        config.loop === false &&
        nextState.currentFrame < currentState.currentFrame
      ) {
        nextState.currentFrame = config.totalFrames - 1;
      }
    }
    return nextState;
  }

  /**
   * Draws the sprite to the canvas using preloaded images or cached offscreen canvases.
   */
  draw(
    ctx: CanvasRenderingContext2D,
    state: SpriteAnimationState,
    x: number,
    y: number,
    width: number,
    height: number,
    loadedImages: Record<string, HTMLImageElement | HTMLCanvasElement | null>,
  ) {
    const config = this.configs[state.currentAction];
    if (!config) return;

    const img = loadedImages[config.imageUrl];
    const isCanvas =
      typeof HTMLCanvasElement !== 'undefined' &&
      img instanceof HTMLCanvasElement;
    const imgW = isCanvas
      ? (img as HTMLCanvasElement).width
      : img && 'naturalWidth' in img
        ? (img as HTMLImageElement).naturalWidth
        : 0;
    const imgH = isCanvas
      ? (img as HTMLCanvasElement).height
      : img && 'naturalHeight' in img
        ? (img as HTMLImageElement).naturalHeight
        : 0;
    const ready = Boolean(
      img &&
        imgW > 0 &&
        imgH > 0 &&
        (isCanvas || ('complete' in img && (img as HTMLImageElement).complete)),
    );

    if (!img || !ready) {
      ctx.fillStyle = '#14967f';
      ctx.fillRect(x, y, width, height);
      return;
    }

    const totalFrames = Math.max(1, config.totalFrames);
    const frameIndex =
      ((Math.floor(state.currentFrame) % totalFrames) + totalFrames) %
      totalFrames;

    // Dynamically detect 1-row horizontal strip vs. 2D grid from actual image dimensions
    const isHorizontalStrip = imgW > imgH * 2;
    const cols = isHorizontalStrip
      ? totalFrames
      : Math.max(1, Math.round(Math.sqrt(totalFrames)));
    const rows = isHorizontalStrip
      ? 1
      : Math.max(1, Math.ceil(totalFrames / cols));

    const srcFrameW = imgW / cols;
    const srcFrameH = imgH / rows;
    const sourceX = (frameIndex % cols) * srcFrameW;
    const sourceY = Math.min(rows - 1, Math.floor(frameIndex / cols)) * srcFrameH;

    ctx.drawImage(
      img,
      sourceX,
      sourceY,
      srcFrameW,
      srcFrameH,
      x,
      y,
      width,
      height,
    );
  }
}
