const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../src/index.template.html'),'utf8');
test('app info is unique and the last Help scroll-body item',()=>{
 const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
 assert.doesNotMatch(main,/id="buildVersion"/);
 const help=html.match(/<dialog id="helpDialog"[^>]*>([\s\S]*?)<\/dialog>/)[1];
 const start=help.search(/<div class="dialog-body"[^>]*>/);let depth=0,end=-1;
 for(const m of help.slice(start).matchAll(/<div\b[^>]*>|<\/div>/g)){depth+=m[0].startsWith('</')?-1:1;if(depth===0){end=start+m.index;break;}}
 assert.ok(end>start);const body=help.slice(start,end);
 assert.match(body, /<details data-bk-about class="build-details">[\s\S]*?<span data-i18n="buildInfo">アプリ情報<\/span>[\s\S]*?id="buildVersion"[\s\S]*?id="builtAt"[\s\S]*?id="appLicenseText"[\s\S]*?id="pdfjsLicenseText"[\s\S]*?<\/details>\s*<\/details>\s*<!-- APP:HELP:END -->\s*$/);
 for(const id of ["buildVersion", "builtAt", "appLicenseText", "pdfjsLicenseText", "footerVersion"])assert.equal((html.match(new RegExp(`id="${id}"`,'g'))||[]).length,1);
});
test('only the informational footer is hidden at the existing phone breakpoint',()=>{
 const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
 const start=css.search(/@media\s*\(max-width:\s*930px\)\s*\{/);assert.ok(start>=0);
 const open=css.indexOf('{',start);let depth=1,end=open+1;for(;end<css.length&&depth;end++){if(css[end]==='{')depth++;if(css[end]==='}')depth--;}
 assert.match(css.slice(open+1,end-1),/(?:^|})\s*footer\s*\{\s*display:\s*none\s*;?\s*\}/);
});
test('keyboard disclosure clicks do not close Help; genuine backdrop clicks still do',()=>{
 const handler=html.match(/helpDialog\.addEventListener\('click',\s*event\s*=>\s*\{(.*?)\}\);/)[1];
 const dialog={closed:0,getBoundingClientRect(){return{left:20,right:300,top:20,bottom:400}},close(){this.closed++}};
 const run=new Function('helpDialog','event','closeHelp',handler);
 run(dialog,{target:{},clientX:0,clientY:0},()=>dialog.close());assert.equal(dialog.closed,0);
 run(dialog,{target:dialog,clientX:0,clientY:0},()=>dialog.close());assert.equal(dialog.closed,1);
});

test('desktop footer follows the header container width and has a version, MIT license and repository link',()=>{
 const footer=html.match(/<footer data-bk-footer>[\s\S]*?<\/footer>/)[0];
 assert.match(footer,/id="footerVersion">v\d+\.\d+\.\d+</);
 assert.match(footer,/(?:MIT License|<!--BK:LICENSE-->)/);
 assert.match(footer,/href="https:\/\/github\.com\/ttomohisa\/htmlapps-large-print-tiler"/);
 assert.match(html,/footer \{ width:min\(1240px,100%\);margin:0 auto;padding:0 clamp\(14px,2\.8vw,30px\)/);
 assert.doesNotMatch(html,/id="versionBadge"|id="dependencyCount"/);
});

test('the footer identifies the main license', () => {
  const dir = require('node:path').join(__dirname, '..');
  const read = f => require('node:fs').readFileSync(require('node:path').join(dir,f), 'utf8');
  assert.equal(JSON.parse(read('src/app-info.json')).license, 'MIT License');
  const footer = read('src/index.template.html').match(/<footer\b[\s\S]*?<\/footer>/)[0];
  assert.ok(footer.includes('<!--BK:LICENSE-->') || footer.includes('MIT License'));
  assert.ok(read('LICENSE').includes('MIT License'));
});
