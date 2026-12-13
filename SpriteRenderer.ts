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
    const ready = !img
      ? false
      : isCanvas
        ? img.width > 0 && img.height > 0
        : 'complete' in img && img.complete && img.naturalWidth > 0;

    if (!img || !ready) {
      ctx.fillStyle = '#14967f';
      ctx.fillRect(x, y, width, height);
      return;
    }

    const actualW = isCanvas
      ? (img as HTMLCanvasElement).width
      : (img as HTMLImageElement).naturalWidth;
    const actualH = isCanvas
      ? (img as HTMLCanvasElement).height
      : (img as HTMLImageElement).naturalHeight;
    const srcFrameW = Math.max(
      1,
      Math.floor(actualW / Math.max(1, config.totalFrames)),
    );
    const srcFrameH = Math.max(1, actualH);

    const framesPerRow = Math.max(1, Math.floor(actualW / srcFrameW));
    const sourceX = (state.currentFrame % framesPerRow) * srcFrameW;
    const sourceY = Math.floor(state.currentFrame / framesPerRow) * srcFrameH;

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
