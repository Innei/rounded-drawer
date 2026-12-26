import type { IPhoneEnvironment } from 'iphone-geometry';

/** Screen alignment requires both a known corner and a recognized Safari or Home Screen web app document origin. */
export function canRenderUnderToolbar(environment: IPhoneEnvironment): boolean {
  // Keep the short cover in the viewport. Inner landscape and Split View
  // have their own supported geometry.
  if (environment.duoMode === 'cover-landscape' ||
      (environment.duoMode === 'cover-full-width' && environment.landscape)) return false;
  return environment.device.isIPhone && environment.isSafari && environment.ios26OrAbove &&
    environment.hasCornerData && environment.topInset !== null && Number.isFinite(environment.topInset);
}
