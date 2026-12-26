# iphone-geometry

A dependency-free library for iPhone model inference, screen corners, and Safari viewport geometry.

## Usage

```sh
npm install iphone-geometry
```

```ts
import { detectEnvironment, subscribeEnvironment } from "iphone-geometry"

const env = detectEnvironment()
console.log(env.device.models, env.profile, env.mode)

const unsubscribe = subscribeEnvironment(console.log)
```

Call `unsubscribe()` to stop receiving updates.

## API

| Function | Description |
| --- | --- |
| `detectEnvironment(override?)` | Detect the current browser environment. |
| `subscribeEnvironment(listener, override?)` | Observe geometry and Dynamic Type changes. Returns an unsubscribe function. |
| `inferEnvironment(screen, metrics, override?)` | Infer geometry from supplied measurements without a DOM. |
| `inferIPhone(screenWithUserAgent)` | Infer iPhone models and radii. |
| `getScreenCornerProfile(device)` | Return a corner profile or `null`. |

The first three functions report an `IPhoneEnvironment` with these fields:

| Fields | Description |
| --- | --- |
| `device` | Candidate models, logical dimensions, DPR, and corner radii. |
| `profile`, `hasCornerData` | Matched left/right corner curves and availability. |
| `isPWA` | Current standalone launch mode from `navigator.standalone` or `(display-mode: standalone)`. Independent of the Safari UA and installation status. |
| `isSafari`, `iosMajorVersion`, `ios26OrAbove` | Browser and iOS detection. |
| `systemFontSizeLevel` | Effective iPhone Dynamic Type level, 1–7 for standard sizes (4 is the default), 8–12 for accessibility sizes, or `null` if unavailable. |
| `screenWidth`, `screenHeight`, `landscape` | Screen dimensions in the current orientation. |
| `mode` | `compact`, `bottom`, `top`, `single`, `separate`, `vertical`, `vertical-expanded`, `unknown`, or `not-applicable`. |
| `topInset`, `visibleBottom`, `largeViewportHeight`, `compactExpandedBottom` | Document and viewport geometry. |
| `toolbarWidth`, `toolbarSideInset` | Expanded Safari bar width and side inset. In Bottom mode these describe the address pill. Duo cover portrait and Split View insets are page-relative. Other measured insets are screen-relative. |
| `duoMode` | `cover-full-width`, `cover-portrait`, `cover-landscape`, `inner-portrait`, `inner-landscape`, `split-view`, or `null`. |
| `duoToolbarRail`, `duoMirroredCover` | Rail width and mirrored outer display orientation. Vertical uses a left rail without mirroring the inner screen corners. |

All dimensions are in CSS pixels. Model names are candidates inferred from screen size and DPR.

On iPhone Duo, read `duoMode` (screen state) together with `mode` (visible Safari layout).

| `duoMode` | `mode` |
| --- | --- |
| `cover-full-width` (standalone) | `not-applicable` |
| `cover-portrait`, `cover-landscape`, `split-view` | `top` or `bottom` |
| `inner-portrait` | `single`, `separate` or `vertical` |
| `inner-landscape` | `single`, `separate`, `vertical` or `vertical-expanded` |

A full-width Duo Home Screen app has no Safari rail. The iOS 27.3 simulator reported 466 × 678 in portrait and 678 × 466 in landscape with `viewport-fit=cover`. Use `landscape` for orientation. Supply `orientation` from `screen.orientation.type` to select the correct landscape corners.

On the iOS 27.3 simulator, Split View follows the outer display preference. With multiple tabs on the full inner display, Separate adds a 48px tab strip and Vertical reserves 84px on the left. In landscape, the docked sidebar ranges from 220px to 400px (default 320px). With a viewport width of 551–731px and small/large viewport heights of 585/620px, the layout returns `vertical-expanded`. As Safari resizes the page, `duoToolbarRail` follows `951 - innerWidth`. An overlay that leaves the viewport unchanged still reports `vertical`. With one tab both settings give the same full-width layout without a tab strip. This returns `single` and reveals neither the saved preference nor the total number of tabs across groups or windows. Unrecognized Duo Safari viewport signatures return `mode: 'unknown'` and `duoMode: null`.

For `inferEnvironment`, supply `dynamicTypeBodySize` in CSS pixels from the computed `font-size` of an element with `font: -apple-system-body`. Safari on the iPhone 18 Pro simulator (iOS 27.2) reported 14, 15, 16, 17, 19, 21, 23, 28, 33, 40, 47 and 53px in slider order. Only exact matches count. This reports the effective size in the current app, which can differ from the global setting due to per-app overrides.

Home Screen web apps report `isPWA: true` and `mode: 'not-applicable'`. When calling `inferEnvironment` directly, pass `standalone: true` and `viewportHeight: window.innerHeight` alongside the usual viewport metrics. On the iPhone 18 Pro simulator (iOS 27.2), `100lvh` measured 874px and `innerHeight` measured 812px. `100svh` matched either value. The 62px difference places the document below the status bar.

Additional exports: `isSafari`, `getMobileSafariMajorVersion`, `inferSafariToolbarMode`, `getSafariTopInset`, `getSafariDocumentTopInset`, `getSafariToolbarSideInset`, `inferDuoLayout`, and `screenCornerProfiles`.

## Supported iPhones

Model inference covers iPhones from the original generation through iPhone 18 Pro, Pro Max, Air, and Duo. Measured Safari geometry is available for the [supported devices](https://github.com/Skywt2003/rounded-drawer#supported-iphones).

## Changelog

### 0.2.1

- Detect `vertical-expanded` across sidebar widths of 220–400px on the iPhone Duo inner display in landscape.

### 0.2.0

- Detect Home Screen apps with `isPWA` and report the effective Dynamic Type level.
- Replace `inner-window` with `split-view` in `duoMode`. Add `cover-full-width` for standalone apps.
- Report `single`, `separate`, `vertical` and `vertical-expanded` in `mode` on the Duo inner display.

### 0.1.2

- Detect iPhones in Safari’s Request Desktop Website mode.
- Check touch input and viewport geometry to avoid matching unrelated devices.

### 0.1.1

- Measure the address bar width in Safari’s Bottom layout.
- Correct the corresponding side insets to 24px or 30px.

### 0.1.0

- Introduce iPhone model candidates and screen corner profiles.
- Detect Safari layouts and observe viewport changes.

## License

[MIT](LICENSE)
