'use strict';
// Run against the official generated files in the unprivileged PR build job.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const buildSelector = '#helpDialog .build-details';


async function prepareApp(page,width,label){
 assert.equal(await page.locator('#mobileActionBar').isVisible(),false,label+': empty bar hidden');
 assert.ok(await page.locator('#previewEmptyNote').isVisible(),label+': explicit estimate without a file');
 assert.ok(await page.locator('#sourceSizeFields').isVisible(),label+': manual size entry preserved');
 assert.equal(await page.locator('#exportPdfButton').isDisabled(),true,label+': cannot save estimate');
 assert.equal(await page.locator('#assemblyMapDisclosure').getAttribute('open'),null,label+': map starts collapsed');
 assert.equal(await page.locator('#exportFilenameDetails').getAttribute('open'),null,label+': filename starts collapsed');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="30mm" viewBox="0 0 40 30"><rect width="40" height="30" fill="#16624f"/><path d="M5 5L35 25" stroke="white" stroke-width="2"/></svg>';
 await page.locator('#sourceFile').setInputFiles({name:'synthetic.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)});
 await page.waitForFunction(()=>!document.querySelector('#exportPdfButton').disabled);
 assert.ok(await page.locator('#selectedFile').isVisible(),label+': compact selected-file card');
 assert.equal(await page.locator('#dropZone .drop-formats').isVisible(),false,label+': large drop content hidden');
 assert.equal(await page.locator('#sourceSizeFields').isVisible(),false,label+': locked dimensions replaced by overview');
 assert.ok(await page.locator('#sourceOverview').isVisible(),label+': visible source size');
 assert.ok(await page.locator('#sourcePpi').isVisible(),label+': visible PPI');
 assert.equal(await page.locator('#sourceDetails').getAttribute('open'),null,label+': technical details initially collapsed');
 assert.equal(await page.locator('#previewEmptyNote').isVisible(),false,label+': estimate note gone');
 assert.equal(await page.locator('#exportFilenameSummary').textContent(),'synthetic-tiled.pdf');
 if(width===360||width===1360){
   await page.locator('#sourceDetails > summary').click();
 assert.ok(await page.locator('.file-icon').evaluate(tile=>{
   const svg=tile.querySelector('svg'), r=tile.getBoundingClientRect(), g=svg.getBoundingClientRect();
   return Math.abs((r.x+r.width/2)-(g.x+g.width/2))<=.5&&Math.abs((r.y+r.height/2)-(g.y+g.height/2))<=.5;
 }),label+': selected-file pictogram centered in its background');
 assert.ok(await page.locator('#imageMeta').isVisible()); await page.locator('#sourceDetails > summary').click();
   await page.locator('#assemblyMapDisclosure > summary').click(); assert.ok(await page.locator('#assemblyMapPreview').isVisible()); await page.locator('#assemblyMapDisclosure > summary').click();
   await page.locator('label.mode-option:has(input[value="finished"])').click(); assert.ok(await page.locator('#finishedFields').isVisible());
   await page.locator('label.mode-option:has(input[value="sheets"])').click(); assert.ok(await page.locator('#sheetFields').isVisible());
   await page.locator('label.mode-option:has(input[value="original"])').click(); assert.ok(await page.locator('#originalSizeNote').isVisible());
   await page.locator('#margin').fill('100'); await page.locator('#margin').dispatchEvent('change');
   await page.locator('#overlap').fill('100'); await page.locator('#overlap').dispatchEvent('change');
   assert.ok(await page.locator('#exportPdfButton').isDisabled(),label+': invalid overlap blocks desktop save');
   if(width===360){assert.ok(await page.locator('#mobileExportButton').isDisabled()); assert.ok(await page.locator('#mobileActionReason').isVisible(),label+': disabled reason visible');}
   await page.locator('#margin').fill('6'); await page.locator('#margin').dispatchEvent('change');
   await page.locator('#overlap').fill('10'); await page.locator('#overlap').dispatchEvent('change');
   assert.ok(await page.locator('#exportPdfButton').isEnabled()); assert.equal(await page.locator('#mobileActionReason').isVisible(),false);
 }
 assert.equal(await page.locator('#mobileActionBar').isVisible(),width<=930,label+': ready Preview/Save bar preserved');
 if(width<=930) assert.ok(await page.locator('#mobileActionBar').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1;}),label+': functional bar fits viewport');
}
async function auditDesktopWorkflow(page, label, downloadPdf) {
 const original = page.viewportSize();
 const sample = '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><rect width="420" height="297" fill="#16624f"/></svg>';
 await page.locator('#sourceFile').setInputFiles({ name: 'a3-poster.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(sample) });
 await page.waitForFunction(() => !document.querySelector('#desktopExportButton').disabled);
 for (const [width, height] of [[1440, 900], [1366, 768], [1024, 600]]) {
   await page.setViewportSize({ width, height });
   await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
   const save = page.locator('#desktopExportButton');
   const fit = () => page.waitForFunction(() => {
     const box = selector => document.querySelector(selector).getBoundingClientRect();
     const save = box('#desktopExportButton'), surface = box('.preview-surface'), stage = box('.preview-stage');
     return save.top >= box('header').bottom - 1 && save.bottom <= innerHeight + 1 &&
       stage.bottom <= innerHeight + 1 && surface.top >= stage.top - 1 && surface.bottom <= stage.bottom + 1 &&
       surface.left >= stage.left - 1 && surface.right <= stage.right + 1 &&
       Math.abs(surface.width / surface.height - 10 / 7) < .015;
   }, undefined, { timeout: 3000 });
   assert.ok(await fit(), label + ': save and undistorted preview initially fit at ' + width);
   await page.locator('#margin').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
   assert.ok(await fit(), label + ': save and preview stay available while adjusting margins at ' + width);
   assert.ok(await save.isEnabled());
   assert.ok(!(await page.locator('#exportPdfButton').isVisible()), label + ': no duplicate desktop save');
   assert.match(await page.locator('#desktopPrintSummary').innerText(), /A4.+(?:枚|sheets)/);
   const oldOverlap = await page.locator('#summaryOverlap').innerText();
   await page.locator('#overlap').fill('12');
   await page.locator('#overlap').blur();
   assert.notEqual(await page.locator('#summaryOverlap').innerText(), oldOverlap);
   await page.locator('#overlap').fill('10');
   await page.locator('#overlap').blur();
   const tile = page.locator('#tilingPreview .tile-hit').first();
   const tileBounds = await tile.boundingBox();
   await tile.click({ position: { x: tileBounds.width * .2, y: tileBounds.height * .2 } });
   await page.locator('#tilePreviewDialog').waitFor({ state: 'visible', timeout: 2500 });
   await page.keyboard.press('Escape');
 }
 await page.setViewportSize(original);
 if (downloadPdf) {
   await page.locator('#exportFilenameDetails > summary').click();
   await page.locator('#exportFilename').fill('desktop-tiler');
   await page.locator('#exportFilenameDetails > summary').click();
   const pending = page.waitForEvent('download', { timeout: 40000 });
   await page.locator('#desktopExportButton').focus();
   await page.keyboard.press('Enter');
   const download = await pending;
   assert.equal(download.suggestedFilename(), 'desktop-tiler.pdf');
   const bytes = fs.readFileSync(await download.path());
   assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
   assert.match(bytes.toString('latin1'), /\/Type\s*\/Page\b/);
 }
}

async function smoke(page,results,file){
 await page.locator('#exportFilenameDetails > summary').click();
 await page.locator('#exportFilename').fill('mobile-help-tiler');
 await page.locator('#exportFilename').blur();
 assert.equal(await page.locator('#exportFilenameSummary').textContent(),'mobile-help-tiler.pdf');
 const pending=page.waitForEvent('download',{timeout:40000});await page.locator('#mobileExportButton').click();const download=await pending;
 assert.equal(download.suggestedFilename(),'mobile-help-tiler.pdf');const target=path.join(results,file.includes('self-extract')?'synthetic-loader.pdf':'synthetic-readable.pdf');await download.saveAs(target);
 const bytes=fs.readFileSync(target);assert.ok(bytes.length>500);assert.equal(bytes.subarray(0,5).toString(),'%PDF-');assert.match(bytes.toString('latin1'),/\/Type\s*\/Page\b/);
 console.log('PASS synthetic physical-size SVG to edited-name tiled PDF '+file);
}

// Check rendered geometry, including clipping by an ancestor (isVisible alone misses it).
async function auditHeader(page, label) {
  assert.equal(await page.locator('header #versionBadge').count(), 0, label + ': version absent from header');
  assert.equal(await page.locator('#footerVersion').textContent(), 'v' + require('../app.config.json').version, label + ': current footer version');
  const help = page.locator('#helpButton svg');
  assert.equal(await help.isVisible(), true, label + ': Help icon visible');
  assert.ok(await help.evaluate(svg => {
    const paths = [...svg.querySelectorAll('path')], shape = paths.map(p => p.getAttribute('d')).join(' ');
    return /[aAcC]/.test(shape) && paths.some(p => /[hH]\.01/.test(p.getAttribute('d')) && getComputedStyle(p).strokeLinecap === 'round') && svg.getBBox().width > 0;
  }), label + ': question-mark curve and painted dot, not information icon');
  const shield = page.locator('.local-badge svg');
  if (await shield.count()) {
    assert.ok(await shield.evaluate(svg => [...svg.querySelectorAll('path')].some(p => /^M12 3 5 6/.test(p.getAttribute('d')))), label + ': local-processing shield');
  }
}


function smallPdf(pageCount, cropped = false) {
 const objects=['<< /Type /Catalog /Pages 2 0 R >>', ''];
 const kids=[];
 for(let i=0;i<pageCount;i++){
  const page=objects.length+1, stream=page+1;kids.push(page+' 0 R');
  const content=cropped?'1 0 0 rg 0 0 100 150 re f 0 0 1 rg 20 25 60 100 re f\n':'q Q \n';
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 150] '+(cropped?'/CropBox [20 25 80 125] ':'')+'/Resources << >> /Contents '+stream+' 0 R >>','<< /Length '+content.length+' >>\nstream\n'+content+'endstream');
 }
 objects[1]='<< /Type /Pages /Count '+pageCount+' /Kids ['+kids.join(' ')+'] >>';
 let pdf='%PDF-1.4\n'; const offsets=objects.map((body,i)=>{const offset=pdf.length;pdf+=(i+1)+' 0 obj\n'+body+'\nendobj\n';return offset;});
 const xref=pdf.length;pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(pdf);
}
async function verifyPdfSummary(page) {
 for(const n of [1,2]){
  await page.locator('#sourceFile').setInputFiles({name:'test.pdf',mimeType:'application/pdf',buffer:smallPdf(n)});
  await page.waitForFunction(()=>!document.querySelector('#exportPdfButton').disabled);
  assert.equal(await page.locator('#pdfPageSelection').isVisible(),n>1);
  assert.equal(await page.locator('#summarySheets').textContent(),n+'枚');
  assert.equal(await page.locator('#summaryOutput').textContent(),'組み立て図 '+n+'ページ · PDF合計 '+(n*2)+'ページ');
 }
 assert.equal(await page.locator('#pdfPageSelection').getAttribute('open'),null,'page list starts collapsed');
 assert.equal(await page.locator('#pdfSelectedPagesValue').textContent(),'2 / 2');
 await page.locator('#pdfPageSelection > summary').click();
 assert.ok(await page.locator('#pdfPageRange').isVisible());
 await page.locator('#mobilePreviewButton').click();
 assert.equal(await page.evaluate(()=>document.activeElement.id),'previewTitle');
 assert.equal(await page.locator('#exportPdfButton').isVisible(),false,'no duplicate mobile save control');
 await page.locator('#backToPaper').click();
 assert.equal(await page.evaluate(()=>document.activeElement.id),'paperTitle');
 await page.locator('#clearPdfPages').click();
 assert.ok(await page.locator('#mobileExportButton').isDisabled());
 assert.match(await page.locator('#mobileActionReason').textContent(),/1ページ以上/);
 await page.locator('#selectAllPdfPages').click();assert.ok(await page.locator('#mobileExportButton').isEnabled());
 await page.locator('#includeAssemblyMap').uncheck();assert.match(await page.locator('#summaryOutput').textContent(),/組み立て図 0ページ · PDF合計 2ページ/);
 await page.locator('#removeFileButton').click();assert.ok(await page.locator('#dropZone .drop-formats').isVisible());assert.ok(await page.locator('#previewEmptyNote').isVisible());
}

async function verifyLargeSheetPreview(page, touch) {
  await page.locator('#sourceFile').setInputFiles(path.join(__dirname, '../tests/fixtures/multipage.pdf'));
  await page.waitForFunction(() => document.querySelector('#pdfSelectedPagesValue').textContent === '3 / 3');
  await page.locator('label.mode-option:has([value="sheets"])').click();
  const setCount = async (id, count) => {
    const field = page.locator(id);
    await field.fill(String(count));
    await field.blur();
  };
  const grid = page.locator('#tilingPreview');
  const buttons = grid.getByRole('button');
  await setCount('#sheetRows', 12);
  await setCount('#sheetCols', 12);
  assert.equal(await buttons.count(), 144);
  await setCount('#sheetCols', 13);
  assert.equal(await buttons.count(), 156, 'every sheet remains selectable above 144');
  assert.equal(await page.locator('#desktopExportButton').isEnabled(), true);
  if (touch) await page.locator('#mobilePreviewButton').tap();

  const checkSheet = async (id, number, key) => {
    const button = grid.getByRole('button', { name: new RegExp('^' + id + ' ') });
    if (key) await button.press(key);
    else if (touch) await button.tap();
    else await button.click();
    await page.locator('#tilePreviewDialog[open]').waitFor();
    assert.equal(await page.locator('#tilePreviewTitle').innerText(), id);
    await page.locator('#tilePdfCanvas[data-render-state="ready"][data-rendered-page="' + number + '"]').waitFor();
    await page.keyboard.press('Escape');
  };
  await checkSheet('P01-R12-C13', 156);
  if (!touch) {
    await checkSheet('P01-R01-C01', 1, 'Enter');
    await checkSheet('P01-R02-C03', 16, 'Space');
  }
}

async function verifyCropPreview(page) {
 await page.locator('#sourceFile').setInputFiles({name:'cropped.pdf',mimeType:'application/pdf',buffer:smallPdf(1,true)});
 // The previous PDF can leave a stale ready flag on the cleared canvas.
 // Wait for pixels from the newly selected file before checking CropBox boundaries.
 await page.waitForFunction(() => {
  const canvas = document.querySelector('#pdfPreviewCanvas');
  if (canvas.hidden || canvas.dataset.renderState !== 'ready') return false;
  return canvas.getContext('2d').getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data[3] > 0;
 });
 const colors=await page.locator('#pdfPreviewCanvas').evaluate(canvas=>{
  const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  let red=0,blue=0;
  for(let i=0;i<rgba.length;i+=4){
   if(rgba[i+3]!==255)continue;
   if(rgba[i]>245&&rgba[i+1]<10&&rgba[i+2]<10)red++;
   if(rgba[i]<10&&rgba[i+1]<10&&rgba[i+2]>245)blue++;
  }
  return {red,blue};
 });
 assert.equal(colors.red,0,'paint outside CropBox is excluded from preview');
 assert.ok(colors.blue>1000,'visible page content still renders');
}

async function main() {
  const results = path.resolve(__dirname, '..', 'test-results', 'mobile-help');
  fs.mkdirSync(results, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const file of ['dist/index.html', 'dist/index.self-extract.html', 'large-print-tiler.html']) {
      for (const language of ['ja', 'en']) {
        for (const [width, height] of [[1360, 900], [931, 568], [930, 568], [360, 640], [390,844], [320, 568], [393, 252]]) {
          const context = await browser.newContext({ viewport: { width, height }, locale: language, hasTouch: width === 390, reducedMotion: 'reduce' });
          const page = await context.newPage();
          const errors = [], requests = [];
          page.on('pageerror', error => errors.push(error.message));
          page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
          page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
          const label = `${file} ${language} ${width}x${height}`;
          try {
            await page.goto(pathToFileURL(path.resolve(__dirname, '..', file)).href);
            await page.locator('#helpButton').waitFor();
            if (await page.locator('html').getAttribute('lang') !== language) await page.locator('#languageButton').click();
            await page.locator('#languageButton').click();await page.locator('#languageButton').click();
            assert.equal(await page.locator('html').getAttribute('lang'),language,label+': repeated language toggles');
            for(const id of ['buildVersion','builtAt','footerVersion']){assert.equal(await page.locator('#'+id).count(),1,label+': unique metadata after toggles');assert.ok(!['','—','-'].includes((await page.locator('#'+id).textContent()).trim()),label+': populated metadata after toggles');}
            assert.equal(await page.locator('[data-i18n="localBadge"]').textContent(), language === 'en' ? 'Fully local processing' : '完全ローカル処理', label);
            assert.equal(await page.locator('#showTileLabels').isChecked(), false, label + ': page IDs default off');
            const assist = page.locator('.assembly-check');
            assert.equal(await assist.count(), 3, label + ': three assembly controls');
            for(const row of await assist.all()){
              assert.ok(await row.evaluate(el=>{
                const r=el.getBoundingClientRect(), icon=el.querySelector('svg').getBoundingClientRect();
                const check=el.querySelector('input').getBoundingClientRect();
                const middle=x=>x.top+x.height/2;
                return r.height>=44&&Math.abs(middle(icon)-middle(r))<=1&&Math.abs(middle(check)-middle(r))<=1&&r.right-check.right<=4;
              }), label + ': centered row icons and end-aligned touch controls');
            }
            if(file==='dist/index.html'&&language==='ja'&&width===360){
              const label=assist.last().locator('span');
              await label.click(); assert.ok(await page.locator('#showTileLabels').isChecked());
              await label.click(); assert.ok(!await page.locator('#showTileLabels').isChecked());
            }
            assert.equal(await page.locator('.brand-meta').textContent(), language === 'en' ? 'Actual-size tiling · Print across sheets' : '実寸分割 · 大判を手持ちの用紙に', label + ': product subtitle');
            const compact = width <= 767;
            assert.equal(await page.locator('.local-badge').isVisible(), !compact, label + ': desktop-only badge');
            assert.equal(await page.locator('#dropZone #fileFallbackButton').isVisible(), compact, label + ': compact fallback inside drop area');
            assert.equal(await page.locator('#dropZone .drop-body').isVisible(), !compact, label + ': desktop drop instructions');
            assert.equal(await page.locator('.page-intro h1').count(), 0, label + ': no redundant hero heading');
            assert.equal(await page.locator('.panel-kicker, .tile-preview-kicker').count(), 0, label + ': no decorative section labels');
            for (const [id,ja,en] of [['sourceTitle','ファイルと元サイズ','File & source size'],['sizeTitle','完成サイズ','Finished size'],['paperTitle','用紙と貼り合わせ','Paper & assembly'],['previewTitle','分割プレビュー','Tiling preview']]) {
              const title=page.locator('#'+id); assert.equal(await title.textContent(),language==='ja'?ja:en,label+': panel heading'); assert.ok(await title.isVisible(),label+': panel title visible');
            }
            assert.equal(await page.locator('#dropTitleText').textContent(), language === 'ja' ? 'PDF・画像を選択' : 'Choose a PDF or image', label);
            assert.match(await page.locator('#dropZone .drop-formats').textContent(), /SVG/);
            if(compact) {
              assert.equal(await page.locator('.brand-meta').isVisible(), false, label + ': compact header meta hidden');
              const button=await page.locator('#fileFallbackButton').boundingBox(), drop=await page.locator('#dropZone').boundingBox();
              assert.ok(button && drop && button.height >= 44 && button.x >= drop.x && button.x+button.width <= drop.x+drop.width && button.y>=drop.y && button.y+button.height<=drop.y+drop.height, label + ': fallback tap target inside drop area');
            }
            if(!compact) assert.ok(await page.locator('.local-badge').evaluate(el => {
              const box = el.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el.querySelector('[data-i18n="localBadge"]'));
              return box.left >= 0 && box.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1
                && [...range.getClientRects()].every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1);
            }), label + ': badge text fits');
            assert.equal(await page.locator('main #buildVersion').count(), 0, label);
            assert.equal(await page.locator('footer').isVisible(), page.viewportSize().width > 820, label);
            await prepareApp(page, width, label);
            assert.equal(await page.locator('#desktopExportButton').isVisible(), width > 930, label + ': desktop toolbar breakpoint');
            if (file === 'dist/index.html' && width === 1360) await auditDesktopWorkflow(page, label, language === 'ja');

            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ': page width');

            await auditHeader(page, label);
        if (file === 'dist/index.html' && [320,360,390,1360].includes(width)) await page.screenshot({path:path.join(results, `${language}-${width}-main.png`)});
        await page.locator('#helpButton').click();
        const visibleHelpText = await page.locator('#helpDialog').innerText();
        assert.equal(await page.locator('#helpDialog .help-steps > li').count(), 3);
        assert.equal(await page.locator('#helpDialog .help-pc').isVisible(), width > 930);
        assert.equal(await page.locator('#helpDialog .help-phone').isVisible(), width <= 930);
        assert.match(await page.locator('#helpPrintHeading').innerText(), /100%/);
        assert.doesNotMatch(visibleHelpText, /CropBox|MediaBox|viewBox/);
        assert.doesNotMatch(visibleHelpText, /(?:EN\s*\/\s*JA|JA\s*[\/／]\s*EN|ヘッダーのEN|Use EN in the header)/, label + ': redundant language instructions removed');

            const body = page.locator('#helpDialog .dialog-body');
            assert.ok(await body.evaluate(el => el.lastElementChild.contains(document.querySelector('#buildVersion'))), label + ': build is final body child');
            assert.equal(await page.locator(buildSelector).count(), 1, label);
            assert.equal(await page.locator(buildSelector).isVisible(), true, label);
            for (const id of ['buildVersion', 'builtAt', 'appLicenseText', 'pdfjsLicenseText']) assert.equal(await page.locator('#' + id).count(), 1, label);

            if (await page.locator(buildSelector).getAttribute('open') === null) {
              const summary = page.locator(buildSelector).locator(':scope > summary');
              await summary.focus();
              await page.keyboard.press('Enter');
              assert.equal(await page.locator(buildSelector).getAttribute('open'), '', label);
              assert.notEqual(await page.locator('#buildVersion').innerText(), '—', label);
              assert.match(await page.locator('#builtAt').innerText(), /\d{4}/, label + ': populated build timestamp');
            }
            await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
            const finalItem = page.locator('[data-i18n="thirdPartyTitle"]');
            await finalItem.scrollIntoViewIfNeeded();
            const finalBox = await finalItem.boundingBox(), bodyBox = await body.boundingBox();
            console.log('GEOMETRY ' + label + ' ' + JSON.stringify({ finalBox, bodyBox, viewportHeight: height }));
            assert.ok(finalBox && bodyBox && finalBox.y >= 0 && finalBox.y + finalBox.height <= height && finalBox.y >= bodyBox.y - 1 && finalBox.y + finalBox.height <= bodyBox.y + bodyBox.height + 1, label + ': final Help item reachable');
            assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': Help width');
            if (width === 320 || width === 1360) {
              await page.locator('[data-i18n="licenseTextTitle"]').click();
              assert.match(await page.locator('#appLicenseText').innerText(), /MIT License/);
              await page.locator('[data-i18n="licenseTextTitle"]').click();
              await page.locator('[data-i18n="thirdPartyTitle"]').click();
              assert.match(await page.locator('#pdfjsLicenseText').innerText(), /Apache License/);
              assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': expanded license fits');
              await page.locator('[data-i18n="thirdPartyTitle"]').click();
              await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
            }
            const headerBox = await page.locator('#helpDialog .dialog-header').boundingBox();
            assert.ok(headerBox && headerBox.x >= 0 && headerBox.x + headerBox.width <= width && headerBox.y >= 0 && headerBox.y + headerBox.height <= height, label + ': header visible');
            const closeBox=await page.locator('#closeHelpButton').boundingBox();
            assert.ok(closeBox && closeBox.x>=0 && closeBox.x+closeBox.width<=width && closeBox.y>=headerBox.y && closeBox.y+closeBox.height<=headerBox.y+headerBox.height+1,label+': Close fits header');
            if (file === 'dist/index.html' && [1360, 320].includes(width)) {
              await page.screenshot({ path: path.join(results, `help-${language}-${width}.png`) });
            }
            const dialogBox = await page.locator('#helpDialog').boundingBox();
            assert.ok(finalBox.y >= dialogBox.y - 1 && finalBox.y + finalBox.height <= dialogBox.y + dialogBox.height + 1, label + ': final item inside dialog');
            assert.ok(dialogBox.y > 1, label + ': top coordinate is genuine backdrop');
            const beforeScroll = await page.evaluate(() => scrollY);
            await page.mouse.move(2, 1);
            await page.mouse.wheel(0, 400);
            await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => scrollY), beforeScroll, label + ': background locked');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': Escape');
            await page.locator('#helpButton').click();
            await page.locator('#closeHelpButton').click();
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': reopen and Close');
            await page.locator('#helpButton').click();
            await page.mouse.click(2, 1);
            assert.equal(await page.locator('#helpDialog').isVisible(), false, label + ': backdrop');
            if(file!=='large-print-tiler.html' && language==='ja' && width===360) await smoke(page,results,file);
            if(file==='dist/index.html'&&language==='ja'&&width===360){await verifyPdfSummary(page);await verifyCropPreview(page);}
            if (file !== 'large-print-tiler.html' && language === 'ja' && [390, 1360].includes(width)) {
              await verifyLargeSheetPreview(page, width === 390);
            }
            assert.deepEqual(errors, [], label + ': console errors');
            assert.deepEqual(requests, [], label + ': external runtime requests');
            console.log('PASS ' + label);
          } catch (error) {
            await page.screenshot({ path: path.join(results, `failure-${file.replace(/[^a-z0-9]/gi, '-')}-${language}-${width}x${height}.png`) }).catch(() => {});
            throw error;
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
