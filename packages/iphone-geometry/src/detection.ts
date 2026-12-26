import { inferDuoLayout } from './duo-layout.ts';
import { inferIPhone, type ScreenMetrics } from './iphone-corners.ts';
import { getScreenCornerProfile } from './corner-profile.ts';
import type { CornerCurve } from './screen-corner-profiles.ts';
import { getDesktopModeSafariMajorVersion, getMobileSafariMajorVersion, getSafariDocumentTopInset, getSafariTopInset, getSafariToolbarSideInset, inferSafariToolbarMode, type SafariToolbarMode, type SafariViewportMetrics } from './safari-layout.ts';

// Fitted from the two divider-side Safari window contours on iOS 27.2.
const duoSplitCorner: CornerCurve = [42, 21.08, 8.79, 6.31];

// Safari UA identification is independent of the narrower geometry signature.
export function isSafari(userAgent: string) {
  return /\bSafari\//.test(userAgent) && /\bVersion\//.test(userAgent) &&
    !/\b(?:CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium|Edg|OPR|DuckDuckGo|GSA|YaBrowser)\//i.test(userAgent);
}

// A standalone viewport has no collapsing toolbar. The document can start
// below the status bar or span the full screen with a translucent status bar.
function getPWATopInset(device: ReturnType<typeof inferIPhone>, metrics: SafariViewportMetrics) {
  const { viewportWidth, viewportHeight: height, smallViewportHeight, largeViewportHeight, scale } = metrics;
  if (scale !== 1 || viewportWidth !== device.width || height === undefined) return null;
  // On iOS 27.2, 100lvh can span the screen while 100svh matches either
  // 100lvh or innerHeight below the status bar. Ignore keyboard-driven visualViewport changes.
  if (largeViewportHeight !== device.height && largeViewportHeight !== height) return null;
  if (smallViewportHeight !== largeViewportHeight && smallViewportHeight !== height) return null;
  const statusBar = getSafariTopInset(device, metrics);
  if (statusBar === null) return null;
  const top = device.height - height;
  // 11 Pro and the mini models share the same logical screen dimensions.
  const shared = device.width === 375 && device.height === 812 && device.dpr === 3;
  return top === 0 || top === statusBar || (shared && top === 44) ? top : null;
}

// WebKit -apple-system-body, ordered XS through XXXL, then AX1 through AX5.
// Match exactly so a new measurement cannot silently become a nearby setting.
const bodySizes = [14, 15, 16, 17, 19, 21, 23, 28, 33, 40, 47, 53];

export function inferEnvironment(screen: ScreenMetrics, metrics: SafariViewportMetrics, override = NaN) {
  const isPWA = metrics.standalone === true;
  const safari = isSafari(metrics.userAgent);
  const reportedIOSVersion = safari ? getMobileSafariMajorVersion(metrics.userAgent)
    : Number(/\biPhone OS (\d+)/i.exec(metrics.userAgent)?.[1]);
  const reportedDevice = inferIPhone({...screen, userAgent: metrics.userAgent});
  const desktopVersion = safari && !reportedDevice.isIPhone ? getDesktopModeSafariMajorVersion(metrics) : NaN;
  const desktopCandidate = desktopVersion >= 26;
  const duo = safari && ((reportedDevice.isIPhone && reportedIOSVersion >= 27) || desktopVersion >= 27)
    ? inferDuoLayout(screen, metrics) : null;
  const candidate = duo || desktopCandidate
    ? inferIPhone({...(duo ?? screen), dpr: screen.dpr}, true)
    : reportedDevice;
  const standardMode: SafariToolbarMode | 'not-applicable' = safari && !duo ? inferSafariToolbarMode(candidate, metrics) : 'not-applicable';
  const standard = standardMode === 'compact' || standardMode === 'bottom' || standardMode === 'top';
  // iPadOS can report the same desktop UA and touch count. Confirm the viewport signature first.
  const desktopIPhone = desktopCandidate && (duo !== null || standard);
  const device = duo || desktopIPhone ? candidate : reportedDevice;
  const iosMajorVersion = desktopIPhone ? desktopVersion : reportedIOSVersion;
  const measuredProfile = getScreenCornerProfile(device);
  // Rotation puts either both hinge-side or both outer-edge corners at the bottom.
  const landscapeCover = duo?.duoMode === 'cover-landscape' ||
    (duo?.duoMode === 'cover-full-width' && duo.width > duo.height);
  const duoMirroredCover = landscapeCover && metrics.orientation === 'landscape-primary';
  const coverBottomCorner = duoMirroredCover ? measuredProfile?.left : measuredProfile?.right;
  let profile = measuredProfile && coverBottomCorner && landscapeCover && duo.top !== null
    ? {...measuredProfile, left: coverBottomCorner, right: coverBottomCorner, asymmetric: false}
    : measuredProfile;
  const split = duo?.duoMode === 'split-view';
  if (split) {
    profile = {id: 'iPhone Duo (Split View)', left: duoSplitCorner, right: duoSplitCorner, asymmetric: false};
  }
  const ios26OrAbove = device.isIPhone && iosMajorVersion >= 26;
  const mode = isPWA ? 'not-applicable' : duo?.mode ?? standardMode;
  const hasCornerData = profile !== null;
  // Geometry is available when a recognized layout establishes the document
  // origin, independently of whether a component can use the corner profile.
  const measuredTopInset = duo ? duo.top
    : isPWA && safari ? getPWATopInset(device, metrics)
    : standard ? getSafariDocumentTopInset(device, metrics, standardMode) : null;
  const topInset = measuredTopInset !== null && !isPWA && !split && Number.isFinite(override)
    ? override : measuredTopInset;
  const coverPortraitBottom = duo?.duoMode === 'cover-portrait' && duo.mode === 'bottom';
  const coverLandscapeBottom = duo?.duoMode === 'cover-landscape' && duo.mode === 'bottom';
  // The Duo already measures the address pill. Portrait and Split View
  // center it within the page. The landscape cover centers it on the display.
  const toolbarInsetIsPageRelative = (split && mode === 'bottom') || coverPortraitBottom;
  const toolbarSideInset = toolbarInsetIsPageRelative ? 24
    : coverLandscapeBottom ? 172
    : standard && !duo ? getSafariToolbarSideInset(device, standardMode) : null;
  const displayWidth = duo?.width ?? device.width;
  const toolbarBaseWidth = toolbarInsetIsPageRelative ? metrics.viewportWidth ?? displayWidth : displayWidth;
  const toolbarWidth = toolbarSideInset === null ? null : toolbarBaseWidth - 2 * toolbarSideInset;
  const compactExpandedBottom = !duo && standardMode === 'bottom' && metrics.largeViewportHeight != null
    ? metrics.largeViewportHeight - 40 : null;
  const screenWidth = duo?.width ?? screen.width;
  const screenHeight = duo?.height ?? screen.height;
  const verticalTabs = mode === 'vertical' || mode === 'vertical-expanded';
  const hasRail = !isPWA && duo && duo.top !== null && (duo.duoMode.startsWith('cover-') || verticalTabs);
  const duoToolbarRail = hasRail ? Math.max(0, screenWidth - (metrics.viewportWidth ?? screenWidth)) : 0;
  // Duo standalone can report a zero-height visual viewport after resuming.
  // The full-width signature already confirms innerHeight spans the panel.
  const visible = metrics.visualViewportHeight;
  const visibleBottom = duo?.duoMode === 'cover-full-width' && !(visible && visible > 0)
    ? screenHeight
    : visible !== undefined && Number.isFinite(visible) ? visible + (metrics.visualViewportOffsetTop ?? 0) : null;
  const systemFontSizeLevel = device.isIPhone ? (bodySizes.indexOf(metrics.dynamicTypeBodySize ?? NaN) + 1 || null) : null;
  return { device, systemFontSizeLevel, isSafari: safari, isPWA, iosMajorVersion, landscape: screenWidth > screenHeight, largeViewportHeight: metrics.largeViewportHeight ?? null, ios26OrAbove, mode, profile, hasCornerData, topInset, visibleBottom, toolbarSideInset, toolbarWidth, compactExpandedBottom, screenWidth, screenHeight, duoToolbarRail, duoMirroredCover, duoMode: duo?.duoMode ?? null };
}

export type IPhoneEnvironment = ReturnType<typeof inferEnvironment>;

function createFontProbe() {
  if (!CSS.supports('font', '-apple-system-body')) return null;
  const font = document.createElement('span');
  font.style.cssText = 'all:initial;position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;font:-apple-system-body;width:1em;height:0';
  document.documentElement.append(font);
  return font;
}

export function detectEnvironment(override = NaN): IPhoneEnvironment {
  const probes = createProbes();
  try {
    return measureEnvironment(override, probes);
  } finally {
    probes.remove();
  }
}

function createProbes() {
  const font = createFontProbe();
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  const small = document.createElement('div');
  const large = document.createElement('div');
  small.style.cssText = 'all:initial;display:block;height:100svh';
  large.style.cssText = 'all:initial;display:block;height:100lvh';
  probe.append(small, large);
  document.documentElement.append(probe);
  return { small, large, font, remove() { probe.remove(); font?.remove(); } };
}

function measureEnvironment(override: number, { small, large, font }: ReturnType<typeof createProbes>) {
  const smallViewportHeight = parseFloat(getComputedStyle(small).height);
  const largeViewportHeight = parseFloat(getComputedStyle(large).height);
  return inferEnvironment({width: screen.width, height: screen.height, dpr: devicePixelRatio}, {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    dynamicTypeBodySize: font ? parseFloat(getComputedStyle(font).fontSize) : undefined,
    orientation: screen.orientation?.type,
    portrait: screen.width < screen.height && matchMedia('(orientation: portrait)').matches,
    largeViewportHeight,
    smallViewportHeight,
    viewportWidth: innerWidth,
    viewportHeight: innerHeight,
    scale: visualViewport?.scale,
    visualViewportHeight: visualViewport?.height,
    visualViewportOffsetTop: visualViewport?.offsetTop,
    // A Home Screen web app can still match browser on iOS, even with a Safari UA.
    standalone: (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches,
    browserMode: matchMedia('(display-mode: browser)').matches,
  }, override);
}

/** Subscribe to browser geometry and Dynamic Type changes and report an initial sample. */
export function subscribeEnvironment(listener: (environment: IPhoneEnvironment) => void, override = NaN) {
  const viewport = window.visualViewport;
  const orientation = window.screen.orientation;
  // Safari may settle svh/lvh after pageshow without resizing the visual viewport.
  const probes = createProbes();
  const refresh = () => listener(measureEnvironment(override, probes));
  const observer = new ResizeObserver(refresh);
  observer.observe(probes.small);
  observer.observe(probes.large);
  if (probes.font) observer.observe(probes.font);
  refresh();
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  orientation?.addEventListener('change', refresh);
  viewport?.addEventListener('resize', refresh);
  viewport?.addEventListener('scroll', refresh);
  return () => {
    observer.disconnect();
    probes.remove();
    window.removeEventListener('resize', refresh);
    window.removeEventListener('pageshow', refresh);
    orientation?.removeEventListener('change', refresh);
    viewport?.removeEventListener('resize', refresh);
    viewport?.removeEventListener('scroll', refresh);
  };
}
