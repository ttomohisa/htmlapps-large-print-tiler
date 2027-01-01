# Large Print Tiler

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-large-print-tiler/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-large-print-tiler/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-large-print-tiler/)

[日本語版 README](README.ja.md)

A single-HTML browser app for splitting PDFs, images, and SVGs across ordinary paper such as A4, A3, or Letter while keeping the intended physical finished size explicit.

## 🚀 Live demo

### [Open Large Print Tiler on GitHub Pages](https://ttomohisa.github.io/htmlapps-large-print-tiler/)

GitHub Pages only delivers the initial HTML. After the app loads, source-file parsing, preview, tiling calculation, calibration, and PDF generation are processed locally on your device. Files selected in the app are not uploaded to a server.

[![Large Print Tiler screenshot](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-large-print-tiler/)

Find the version and licenses under **How to use & notes → About this app**.

## Features

On desktop, check the paper and sheet count above the preview, adjust settings alongside it, and save the PDF from the same toolbar.

- **Tile by real-world size** — Keep a source PDF's physical size, enter a finished width/height, or derive the finished size from a requested sheet count.
- **Use ordinary paper** — A4, A3, and Letter are supported in portrait or landscape, with configurable printer margins and overlap.
- **Keep PDF content as PDF** — Supported PDF pages are tiled without rasterizing their page content, preserving text and vector graphics in the generated PDF.
- **Check the result before saving** — See the full tiling grid, overlap, trim positions, registration marks, page IDs, and individual generated sheets. PDF previews are rendered locally with embedded PDF.js.
- **Work with multi-page PDFs** — Choose which source pages to export, keep their original page numbers in tile IDs, and optionally add an assembly map for each selected page.
- **Handle images deliberately** — PNG, JPEG, WebP, and SVG are supported. Embedded print-resolution metadata is used when available, and effective PPI is shown for raster images.
- **Correct printer scaling** — Generate a 100 mm calibration page and apply independent X/Y correction when a printer or PDF viewer does not reproduce physical size exactly.
- **Use it on desktop or mobile** — Japanese/English UI, touch-friendly controls, export progress, cancellation, editable filenames, and a mobile bottom action are included.
- **Run fully locally after load** — PDF.js and its worker are embedded in the generated HTML. Runtime external connections are blocked by CSP.

Dialogs keep the background still, reset confirmation content scrolls in short windows, and sheet-preview zoom remains open when operated by keyboard.

## Quick start

### Use the web demo

Open the [GitHub Pages demo](https://ttomohisa.github.io/htmlapps-large-print-tiler/). No installation or account is required.

### Use the downloaded HTML

1. Open [GitHub Releases](https://github.com/ttomohisa/htmlapps-large-print-tiler/releases/latest) and download the regular HTML from **Assets**. You can also [download the single HTML from this repository](https://raw.githubusercontent.com/ttomohisa/htmlapps-large-print-tiler/main/large-print-tiler.html) (save the link as an `.html` file).
2. Open it in a current Chromium-based browser, Firefox, or Safari.
3. Choose a PDF, PNG, JPEG, WebP, or SVG file and create the tiled PDF locally.

The release also offers a self-extracting HTML if you want a smaller file.

### Build the fully embedded HTML (advanced)

1. Download or clone this repository.
2. On Windows, double-click `build-standalone.bat`.
3. The build downloads the exact dependency versions pinned in `dependencies.json` and `dependencies.lock.json` when they are not already cached.
4. Use the generated `dist/index.html` or `dist/index.self-extract.html`.
5. The generated files can be opened later without a runtime CDN, API, or web server.

Python and Node.js are not required for the normal build. The builder uses Windows PowerShell and the built-in `tar.exe`.

## Usage

Open **Output pages** when you want to print only part of a PDF. On a phone, use the bottom bar to preview or save, and **Back to paper settings** to adjust the paper or margins.

1. Choose a PDF, PNG, JPEG, WebP, or SVG file. Multi-page PDFs let you choose which source pages will be included.
2. Select **Original**, **Set size**, or **Sheet count** as the sizing mode.
3. Choose the paper size, orientation, printer margin, and overlap.
4. Check the live tiling preview. Toggle trim lines and registration marks as needed. Page IDs are off by default.
5. For raster images, review the effective PPI shown for the selected finished size.
6. Click or tap a tile, or focus it and press **Enter** or **Space**. For PDFs, the preview shows the corresponding page of the generated tiled PDF.
7. Optionally add an assembly map, confirm the output filename, and save the tiled PDF. Generation progress is shown and can be cancelled.

File selection/removal and page selection/preview controls pause during export. To change the source, cancel or wait for completion. Undo also re-reads a file removed while it was still loading.

### Multi-page PDFs

All pages are selected by default. Excluded pages generate no tiles or assembly maps. Tile IDs retain the original source page number, for example `P01-R01-C01` and `P03-R01-C01` when page 2 is excluded.

Use the checkboxes or enter a range such as `1-3, 5` and choose **Apply** (or press Enter). Ranges use one-based page numbers, ASCII commas and hyphens. Apply replaces the selection; duplicate pages export once in the original PDF order. Typing alone does not change the selection. Invalid or empty ranges show an error and keep the current selection; use **Clear all** to deselect every page.

The range field is an editable draft, independent of the preview page. It clears after a successful Apply, source change/removal, Reset, or Undo. Selecting a page name only changes the preview, including when that page is excluded.

**Original** uses each PDF page's own physical dimensions. Paper, overlap and printer calibration are shared across the selected pages. In **Set size**, locking the aspect ratio uses the specified width and preserves each page’s own proportions.

### Image and SVG sizing

For PNG/JPEG files with supported print-resolution metadata, the app can derive the physical source size. Files without usable physical-size metadata are not silently assigned a print DPI; use **Set size** instead.

SVG physical units are read directly. SVG `px` values use the CSS reference conversion of **96 px/in**. SVG is currently rasterized when it is written into the tiled PDF.

### Printer calibration

If 100% / Actual size still prints slightly too small or too large:

1. Save the **100 mm calibration PDF**.
2. Print it at **100% / Actual size** with **Fit to page** or similar automatic scaling disabled.
3. Measure the horizontal and vertical 100 mm references.
4. Enter the measured values and enable **Apply correction to tiled PDF**.

For example, if a 100 mm reference prints as 98 mm, the correction is `100 / 98 = 102.04%`. X and Y are corrected independently. The requested finished size remains unchanged; the generated PDF coordinates are adjusted instead.

### Printing the tiled PDF

Print the generated PDF at **100% / Actual size**. Disable options such as **Fit**, **Fit to page**, **Shrink oversized pages**, or other automatic scaling if physical dimensions matter.

The overlap, trim lines, registration marks, and page IDs help align adjacent sheets. Borderless printing is not required. If the printer clips an edge, increase Printer margin and export again. When overlap is very narrow, registration marks shrink or disappear without moving the seam.

## Publish with GitHub Pages

The repository includes a workflow that rebuilds the standalone HTML and deploys `dist/` to GitHub Pages.

1. Push the repository to GitHub as `htmlapps-large-print-tiler`.
2. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Push to `main`, or manually run **Deploy standalone app to GitHub Pages** from the Actions tab.
4. After a successful deployment, the app is available at `https://ttomohisa.github.io/htmlapps-large-print-tiler/`.

Each push to `main` rebuilds the generated HTML from pinned dependencies and verifies the standalone artifacts before publishing them.

## Development and build layout

Source-only lifecycle regression tests require Node.js 22 or newer. Run `node --test tests/*.test.cjs` or the full `scripts/check-repository.ps1` check. The full check validates the committed root entry point before rebuilding and tests the source and both readable HTML entry points. Browser-based regression scripts remain separate. The default build also refreshes `large-print-tiler.html`; an explicit `-OutputPath` leaves that root entry point unchanged.

```text
.
├─ src/index.template.html       # Application template
├─ app.config.json               # App metadata and build settings
├─ dependencies.json             # Pinned dependency configuration
├─ dependencies.lock.json        # Resolved dependency integrity data
├─ build-standalone.bat          # Windows build entry point
├─ build-standalone.ps1          # Standalone HTML builder
├─ dist/index.html               # Generated readable standalone app
├─ dist/index.self-extract.html  # Generated self-extracting variant
└─ .github/workflows/
   ├─ build-standalone.yml       # Pull request build validation
   ├─ dependency-updates.yml     # Scheduled dependency check
   └─ deploy-pages.yml           # Automatic Pages deployment from main
```

### Update dependencies

Edit `dependencies.json`, then regenerate the lock/build artifacts with the repository scripts. To discard the local package cache and download the pinned package again:

```bat
build-standalone.bat -ForceDownload
```

The build process automatically:

- Downloads the pinned `pdfjs-dist` package from the npm registry when needed
- Verifies the dependency archive against `dependencies.lock.json`
- Embeds the PDF.js main module and worker into the generated HTML
- Generates both readable and self-extracting single-HTML variants
- Records build/dependency metadata under `dist/`
- Verifies standalone constraints, unresolved placeholders, favicon consistency, and self-extract restoration

For the repository-wide verification flow, run `scripts/check-repository.ps1` on Windows PowerShell / PowerShell 7.

## Privacy and runtime network protection

The generated app is designed for **fully local processing** after the HTML is loaded.

- Selected PDFs, images, and SVG files are processed in the browser and are not uploaded by the app.
- The generated HTML uses a Content Security Policy containing `connect-src 'none'`.
- PDF.js and its worker are embedded; there is no runtime CDN dependency.
- The app does not use analytics, telemetry, external fonts, or an external processing API.
- Only local settings such as layout/calibration choices may be stored in browser storage.

The GitHub Pages version requires the initial HTML request. For operation with the network completely disconnected, open a downloaded HTML file locally.

## Limitations

- PDFs must be unencrypted, no more than 100 MiB and 2,000 source pages. Some PDF structures are not supported. Only the visible part of each page is carried into the printable area.
- PDF annotations, filled fields, stamps and links are not preserved. Flatten annotations or forms into the source page before importing if you need them to print.
- Images must be no more than 100 MiB. Raster images are limited to 24 megapixels and 16,384 pixels per side; browser or device memory may impose a lower limit. JPEG density is read from JFIF or EXIF, taking EXIF orientation into account.
- SVG is rasterized for export at a target of 150 PPI, subject to an 8,192-pixel side limit and 24-megapixel cap. The app shows the estimated output PPI.
- Output is limited to 2,000 pages including assembly maps. If you hit the limit, select fewer source pages or reduce the finished size or overlap.

## Dependencies

| Library | Version | License | Purpose |
| --- | ---: | --- | --- |
| PDF.js (`pdfjs-dist`) | 6.3.289 | Apache-2.0 | Local PDF preview rendering |

PDF tiling/export logic, image parsing, SVG handling, layout calculation, and UI interactions are implemented in the app itself. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency notices.

## Contributing

Bug reports and feature proposals are welcome through GitHub Issues. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance.

## License

Copyright © 2026 ttomohisa

Licensed under the [MIT License](LICENSE).

## Version and licensing

In Help, open **About this app** for the version, UTC build time, full app license and source address. This works even in a saved HTML file with no connection. **Copy version info** copies only public build details. Input and filenames stay out of the clipboard. Review the separate credits and licenses for bundled software or assets.

## v1.0.5

Status messages stay clear of controls and allow clicks and taps through the message text.

## v1.0.6

Keep the dimensions and PDF actions visible after reading an image. On narrow screens the short confirmation appears beside the app icon.

After building, run `node scripts/verify-ux.cjs` with Playwright available to check these interactions in Japanese and English.

## v1.0.7

The app name stays available as the main heading while you work. Assistive technology can identify each sheet in the tiled preview as a separate button.

## v1.0.8

Every sheet remains selectable above 144 tiles. The sheet-count warning appears below the grid. On narrow screens and in short windows, the PDF load confirmation appears in the header so you can keep adjusting the margins and overlap. PDFs with comments or NUL padding after the end marker can now be opened.
