# APP_SPEC.md — Large Print Tiler / 大判分割印刷

## 1. Product identity

- **Name:** Large Print Tiler
- **Japanese name:** 大判分割印刷
- **Version:** 1.0.8
- **Repository:** `ttomohisa/htmlapps-large-print-tiler`
- **Purpose:** Split large PDF/image/SVG content across ordinary paper while keeping intended physical size, printer margin, overlap, and image resolution explicit.
- **Release artifacts:** `dist/index.html` and `dist/index.self-extract.html`.

## 2. Product direction

This is not a poster-design editor. The core job is physical-size-aware tiling for print. Files are processed locally in the browser and are not uploaded by the app.

## 3. Stable release scope

The first stable release was v1.0.0. The following requirements apply to the current version in `app.config.json`.

Stable-release requirements:

- Keep embedded PDF.js 6.3.289 Canvas preview for source PDF pages and generated individual-sheet PDF pages.
- Keep PDF export vector-preserving; PDF.js remains preview-only.
- Keep PDF multi-page include/exclude, original source-page numbering, fresh-PDF rebuild, filename editing, progress, and cancellation.
- Keep PNG / JPEG / WebP / SVG input, physical-size handling, effective PPI guidance, and raster/SVG tiled-PDF export.
- Keep 100 mm printer calibration with independent X/Y correction.
- Keep trim lines, registration marks, page IDs, overlap visualization, and assembly maps. Page IDs are off by default; saved settings are preserved.
- Keep desktop and 390 px mobile layouts free of horizontal overflow and fixed-UI overlap.
- Keep Japanese / English switching, long-filename handling, empty/error/success/cancel states, and destructive reset confirmation.
- Sheet Preview must close with the close button, Escape, or a click on the backdrop; interactions inside the dialog must not close it.
- Keep runtime external communication at zero with `connect-src 'none'` and embedded dependencies only.
- Keep normal standalone and self-extract outputs behaviorally equivalent, with byte-for-byte restoration of `dist/index.html` from the self-extract payload.
- Keep release documentation, manifests, and version labels consistent with the configured version. Use the current favicon and representative screenshots.

## 4. Calibration contract

The calibration PDF itself is **never corrected**. It is the neutral reference used to measure the printer/driver/viewer scaling behavior.

For each axis:

- reference length = `100 mm`
- measured printed length = `M`
- correction factor `C = 100 / M`

Examples:

- 100 mm prints as 100 mm → `C = 1.0000` → 100.00%
- 100 mm prints as 98 mm → `C = 1.020408...` → 102.04%
- 100 mm prints as 101 mm → `C = 0.990099...` → 99.01%

X and Y are intentionally independent because some driver/printer pipelines can introduce slightly different scaling per axis.

The measurement input range is 50–150 mm. Values are settings, not source-file data, and may be saved in localStorage.

## 5. Calibrated layout geometry

Without correction:

- `nominalPrintable = paperSize - 2 * margin`
- `printable = nominalPrintable`

With correction factor `C`:

- `effectivePrintable = nominalPrintable / C`
- `step = effectivePrintable - overlap`
- when `target <= effectivePrintable`, tiles = 1
- otherwise `tiles = ceil((target - effectivePrintable) / step) + 1`

Sheet-count mode derives:

`target = effectivePrintable + (sheetCount - 1) * step`

`target` remains the intended final physical dimension. The correction is applied only to the generated PDF coordinate transforms.

For PDF coordinates, intended physical distances are multiplied by the corresponding correction factor. The page MediaBox/CropBox and user-selected printer margin remain nominal paper coordinates. This lets the printer's measured scaling error bring the corrected output back toward the intended physical dimensions.

Overlap is an intended final physical distance. Its PDF-coordinate representation is therefore multiplied by the same axis correction factor before trim lines and registration marks are drawn.

## 6. Multi-page selection contract retained

- Page indexes follow the original PDF order and never renumber after exclusions.
- `P01`, `P02`, ... identify original source pages, not their position in the selected subset.
- All parsed pages are selected by default.
- `Select all` selects every source page.
- `Clear all` leaves the document loaded but disables export until at least one page is selected.
- Multi-page PDFs also offer a labeled page-range draft and Apply action. Use one-based ASCII digits, comma-separated pages, and inclusive ASCII-hyphen ranges, for example `1-3, 5`. Whitespace around numbers/separators and leading zeroes are accepted.
- Apply or Enter (outside IME composition) replaces `selectedPdfPages` atomically. Validate every endpoint against the loaded page count before expanding; reject empty tokens/input, zero, negatives, decimals, exponents, reversed ranges, unsupported separators, and unsafe or out-of-bounds endpoints. Invalid input retains the draft and current selection with a localized field-local error.
- Deduplicate pages and keep original source order, even when the input order differs. Overlapping ranges expand each page at most once.
- Typing a range does not change output. The draft is independent of the checkbox selection and is cleared after successful Apply, source replacement/removal, Reset, and Undo. Ordinary rerenders, layout/language changes, and export completion/cancellation/failure preserve the editable draft. The draft and its errors are not persisted.
- Range application never changes the active preview page. Subsequent checkbox, Select all, and Clear all actions continue to operate on the same authoritative selection.
- Selecting a page name changes only the active preview page; it does not implicitly include/exclude that page.
- Original-size mode calculates each selected page from its own physical dimensions.
- Finished-size mode uses a common finished width and per-page source aspect ratio when locked, or common explicit width and height when unlocked. Sheet-count mode applies the chosen grid to every selected page.

## 7. Output ordering and IDs

For a selected source page, tile order remains row-major. Multi-page PDF tile IDs use `Pxx-Rxx-Cxx`.

Output ordering is:

1. selected source page's tiled sheets, row-major
2. that source page's assembly map when enabled
3. next selected source page

Excluded source pages produce no tile sheets and no assembly map.

## 8. PDF output contract

PDF exports are rebuilt as fresh PDFs from the required object graph for selected source pages. Original page content/resources are referenced without rasterizing vector page content.

When calibration is enabled:

- page clipping remains inside the nominal printable rectangle;
- source transforms are scaled independently by X/Y correction factors;
- tile offsets use the same corrected coordinate scale;
- tile coverage in the layout is reduced/increased to match the corrected transform;
- overlays use corrected overlap coordinates. Trim endpoints and registration marks stay inside the printable area; a cross is shortened or omitted near the edge without moving the seam.

Current limitations remain:

- annotations, forms, and links are not preserved as interactive objects;
- encrypted/password-protected PDFs are rejected;
- unsupported page-content structures fail explicitly;
- SVG is rasterized for PDF output.

## 9. Export workflow retained

The export filename is editable. Progress is measured in output PDF pages and includes assembly maps when enabled. Cancellation is cooperative and prevents a partial completed download.

Each export owns the selected file, parsed source, source generation, and sanitized output filename captured when Save is pressed. File-picker and Remove controls are disabled while exporting, and queued picker/drop changes are ignored. All source-page controls (checkboxes, preview-page buttons, Select all, Clear all, range draft and Apply) are disabled during export. Handler guards reject queued page edits and resynchronize visible controls from authoritative state; success, cancellation and failure restore the controls without selection drift. Numeric layout changes are ignored while exporting, like the other layout controls. Duplicate Save actions do not start concurrent exports. Replacement/removal invalidates any older job: it cannot download, publish progress/errors, or clear a newer job's state. Cancellation prevents download even after the final output-page yield.

Removing a file during reading invalidates that read. Undo re-reads an incomplete source under a fresh generation, preserving its edited filename. A fully read source retains its page selections and active page through Undo. A later selection wins over old read completions, errors, and Undo actions. A Reset confirmation opened before a source change or export cannot clear the newer work.

Calibration changes do not change this workflow. A correction setting can increase or decrease tile count, so progress totals are calculated after the calibrated layout is known.

## 10. Image sizing rules retained

Raster physical size is considered known only when a supported embedded density is present. SVG physical units are converted directly; SVG px units use the CSS reference conversion `96 px = 1 in` and are labeled accordingly.

Effective raster PPI is based on the intended finished size. Printer calibration does not change that intended final size, so it does not alter the effective-PPI calculation.

## 11. States

- `empty`: no source selected.
- `reading`: source metadata is being read locally.
- `ready`: source data, page selection, layout, and calibration values are valid.
- `exporting`: output PDF is being generated locally with progress and cancel controls.
- `cancelled`: generation stopped before a download was created.
- `result`: completed PDF was handed to the browser for saving.
- `error`: unsupported/encrypted PDF, unreadable image/SVG, memory/canvas failure, or invalid layout.

## 12. Privacy and offline requirements

- No runtime CDN, analytics, telemetry, API, external font, or hidden network dependency.
- Runtime CSP keeps `connect-src 'none'`.
- Source bytes and generated PDF bytes stay in the browser.
- Excluded PDF page-specific objects are not retained as a hidden older PDF revision.
- Calibration and layout settings may use localStorage; file bytes are not persisted by the app.
- Direct `file://` opening remains required.

## 13. Non-goals

- Automatic printer detection or reading printer-driver settings.
- Correcting translation/skew/nonlinear paper-feed distortion; the current calibration model corrects X/Y scale only.
- Per-source-page independent finished-size settings.
- Vector-preserving SVG PDF output.
- PDF annotations/forms/link preservation.
- Per-edge printer margins.
- Known-size scaling from two image points.

## 14. Stable release acceptance criteria

- Main PDF preview contains a nonblank Canvas rendering of the active source PDF page.
- Existing tile grid, overlap, trim lines, registration marks, page IDs, and size annotations remain visible above the rendered PDF page.
- Individual PDF tile preview renders the corresponding page from a newly generated tiled PDF, rather than a synthetic crop illustration.
- Backdrop clicks close Sheet Preview, while clicks on zoom controls or preview content keep it open.
- In PDF sheet preview mode, the SVG fallback has an actual `hidden` attribute, computed `display: none`, and zero layout height while the Canvas is visible.
- Individual PDF tile Canvas display preserves the actual PDF.js-rendered page aspect ratio; zoom changes width without independently stretching height.
- No iframe/browser-native PDF preview or `window.open(blob:...)` preview route remains.
- Stale asynchronous preview results are ignored after file/page/tile changes.
- PDF export remains vector-preserving and is not replaced by Canvas raster output.
- Embedded PDF.js main/worker load without runtime CDN/API access and `connect-src 'none'` remains in force.
- Canvas width/height are nonzero and pixel checks confirm actual nonblank rendering in both main and tile previews.
- Normal standalone and self-extract variants both pass the PDF preview flow.
- Mobile action bar is hidden before a supported source is ready and shown afterward.
- Mobile bar reports current tile count and paper/orientation and mirrors PDF-export readiness.
- Mobile preview shortcut moves the preview panel into the viewport.
- Mobile export action invokes the same PDF export workflow as the main export button.
- During generation the mobile bar displays progress and exposes cancellation rather than a second save action.
- At 390 px viewport width there is no horizontal scrolling and fixed UI does not cover page content.
- Long selected filenames wrap/clamp safely on narrow screens.
- Printer calibration starts collapsed, but enabled calibration is automatically exposed.
- Japanese and English labels are present for the new mobile controls.
- v0.7.0 printer calibration and v0.6.0 multi-page/export/cancellation regressions remain functional.
- `connect-src 'none'`, no runtime external requests, supplied favicon/header icon, direct-file operation, and self-extract output remain intact.

## 15. Roadmap

- **v0.3.0:** image/SVG input, physical-size handling, effective PPI, image tiled-PDF export. ✅
- **v0.4.0:** trim lines, registration marks, page IDs, print-layout markings. ✅
- **v0.5.0:** detailed page preview, zoom, assembly map. ✅
- **v0.6.0:** multi-page PDF workflow, filename, progress, cancellation, completion UX. ✅
- **v0.7.0:** 100 mm printer calibration and X/Y correction. ✅
- **v0.8.0:** desktop/mobile UX finishing. ✅
- **v0.8.1:** embedded PDF.js Canvas preview reliability fix. ✅
- **v0.8.2:** generated-tile PDF preview aspect-ratio fix. ✅
- **v0.8.3:** PDF sheet-preview SVG/Canvas duplicate-layout fix. ✅
- **v0.8.4:** Sheet Preview backdrop-close interaction. ✅
- **v0.9.0:** release-candidate regression. ✅
- **v1.0.0:** initial stable release. ✅


## v1.0.1 — Header consistency

- Show EN as the language-switch target in Japanese and JA in English. Keep the localized action-target aria-label and matching title synchronized on initial load, repeated toggles, and saved-language reload.
- Display the current app version as `vMAJOR.MINOR.PATCH`, including the static startup fallback.
- Preserve the existing responsive layout and the privacy badge text 完全ローカル処理 / Fully local processing.

## v1.0.2 — Compact dialog and keyboard fixes

- Lock root-page scrolling while a native dialog is open. Keep the reset header visible and let its content scroll in short windows.
- Only actual sheet-preview backdrop clicks close the preview; keyboard zoom controls remain inside it.
- Preserve the canonical shield/check badge, app artwork, processing and export behavior.

## Shared mobile footer and Help build information

- Preserve Preview/Save, bottom navigation and Help. Keep their existing 930px breakpoint independent of footer visibility.
- The existing build-information disclosure is the final item inside the scrollable Help body, retaining its metadata IDs, population, and desktop/mobile availability.


### Output safety (v1.0.4)

- Output is limited to 2,000 pages including assembly maps. Reduce overlap or finished size, or select fewer source pages if the limit is reached.
- PDF input is limited to 100 MiB and 2,000 source pages. The reader follows active xref entries and rejects unsupported structures rather than recovering from obsolete objects. Both the printable rectangle and the original page's visible area are clipped on export; the main PDF preview also clips to the visible page bounds. Annotations, filled form appearances and stamps are not carried over; flatten these into the source page content first if needed.
- With aspect lock enabled, each page uses the specified finished width and its own source aspect ratio. With the lock off, the specified width and height are applied directly.
- JPEG density can be read from JFIF or EXIF; EXIF orientation is considered. Image files are limited to 100 MiB. Raster images are limited to 24 megapixels and 16,384 pixels per side; device memory can impose a lower limit. SVG is rasterized at a target of 150 PPI, limited to 8,192 pixels per side and 24 megapixels; the estimated output PPI is shown.


## v1.0.4 — Shared app information and footer

- The header has no version badge; retain the app name and language/help actions. The subtitle describes printing large artwork across sheets; the separate local-processing badge is unchanged.
- Help starts with three steps and a plain actual-size printing section. Match the save guidance to the 930px workflow breakpoint and keep licenses under About this app.
- The final disclosure in Help is About this app / アプリ情報, with version, MIT license, UTC build timestamp, full MIT text and separate PDF.js Apache 2.0 notices/license text. No runtime network dependency is added.
- Desktop footer aligns to the header container, shows the version and MIT License on the left and the repository link on the right. Hide it at or below 820px without affecting Preview/Save controls.

- The introduction contains a short description without a separate hero heading. Input is labeled PDF or image, with PNG/JPEG/WebP/SVG explicitly listed. The drop icon points down into a tray. On compact screens (up to 767px, or coarse pointer with height up to 600px), hide the local-processing badge and header tagline; retain the unrestricted file-picker action as a subdued, separate, 44px-high control inside the drop area. Hide desktop drag instructions there. Both file pickers are disabled during export.

- Use direct panel headings and the sheet identifier as the detail-dialog title, without decorative STEP/LIVE PREVIEW/SHEET PREVIEW labels. Retain the preview status, accessible titles, and functional guidance.

## v1.0.4 — Print-workflow UI

- On desktop, show the paper, orientation, tile count and Save above a height-fitted preview. Keep the layout visible while changing paper settings; filename and assembly map details remain available below.

- Collapse the PDF page picker by default while showing the selected count. On narrow screens, keep only one save button once a source is ready, and allow direct navigation between preview and paper settings.

- Keep drag/drop and both file pickers; selected files switch the same drop area to a compact replace/remove card. Show source dimensions, page count, and image PPI; put technical metadata in a disclosure and hide redundant locked size inputs. Keep manual dimensions for estimates and sources without physical-size metadata.
- Use three native radio-based segmented size modes, with only the active mode fields visible. Keep one-page selection hidden unless that page is deselected. Display no correction when printer calibration is disabled and use SVG guide illustrations.
- Show selected-source tile totals and separate assembly map/PDF page counts; keep the active page dimensions/grid clear. Explicitly label no-source layout as an estimate, keep calculation functional, and prevent saving without a source. Collapse the map preview independently of its include checkbox; display the automatically assigned filename and allow editing by disclosure. Keep Help concise; document the calculation and vector/raster behavior in the README and this specification.
- Group the assembly aids into three compact full-width rows with centered icons and end-aligned checkboxes; keep each entire row tappable.
- Mobile save uses the same validity constraints as desktop and exposes the reason for a disabled export. Preserve export/cancellation, error reporting, local processing and existing offline distribution.

## Offline application information

- Keep the app title, language switch and Help in the header. Use the desktop footer for the version, the app license and the configured GitHub link. At 820 CSS pixels or less hide the informational footer, preserving controls and operational notices.
- Finish Help with a collapsed **アプリ情報 / About this app** section. Show the same release version, a UTC build timestamp and the original license. Keep the source address readable offline. A repository link opens only at the user's request.
- Copy only the public app name, version, build time, variant and source revision when available. If clipboard access fails, offer the same text for manual copying. Never read the clipboard or include file paths or user input in this operation.
- Test both languages with a keyboard, a narrow viewport and a clean offline browser. Verify the last line of the license is reachable, Escape closes Help and keyboard focus returns to the trigger.
- Keep `src/app-info.json` aligned with `LICENSE`, the repository configuration and the actual distributed components. The builder reads these files locally through `scripts/expand-app-info.ps1`. Review the original attribution, license, notice, applicable source and distribution terms before changing a component or its recorded digest. Bundled text hashes use UTF-8 without BOM, trimmed and with LF line endings.

## v1.0.5 — Interaction requirements

Status messages stay clear of controls and allow clicks and taps through the message text.

## v1.0.6 — Interaction requirements

Keep the dimensions and PDF actions visible after reading an image. On narrow screens the short confirmation appears beside the app icon.

## v1.0.7 — Interaction requirements

The app name stays available as the main heading while you work. Assistive technology can identify each sheet in the tiled preview as a separate button.

## v1.0.8 — Sheet preview and PDF input

- Every valid grid has one named button per sheet on the active source page. Above 144 sheets the grid lines may be simplified, but click, tap, Enter and Space still open the corresponding sheet. Keep the sheet-count warning clear of the grid.
- Show short PDF and image load confirmations beside the app icon up to 980 CSS pixels wide. In wider windows under 900 CSS pixels tall, use the center of the header. Keep the paper controls, assembly map, filename and mobile actions clear.
- Accept PDF whitespace (including NUL padding) and comments after the final `%%EOF`. Reject incomplete revisions and invalid cross-references with a read error. Keep distinct messages for encrypted PDFs and unsupported page content.
