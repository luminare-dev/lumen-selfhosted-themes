// HTML mock-ups of each app, styled only by the generated files (the CSS from dist/, or for
// Home Assistant the theme variables from themes/lumen.yaml). CI renders them with Chromium
// (ci/playwright/screenshots.mjs). They show the colours, not the apps' exact layout.
//   node scripts/preview.mjs <out dir>
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from '../generator/core.mjs';
import { groups } from '../generator/targets/homeassistant.mjs';
import { presetVariants } from './build.mjs';

const out = resolve(process.argv[2] ?? 'out/previews');
mkdirSync(out, { recursive: true });
const variants = presetVariants();
const pages = [];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const BASE = `*{box-sizing:border-box}body{margin:0;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;height:720px;overflow:hidden}
.row{display:flex;gap:12px}.col{display:flex;flex-direction:column;gap:12px}.grow{flex:1}.pill{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px}
.tag{position:fixed;right:12px;bottom:10px;font-size:11px;opacity:.75}`;

function page(name, css, body, extraHead = '') {
    const file = `${name}.html`;
    writeFileSync(join(out, file), `<!doctype html><html><head><meta charset="utf-8"><title>${esc(name)}</title>${extraHead}<style>${BASE}\n${css}</style></head>${body}</html>`);
    pages.push(file);
}

function link(rel) {
    const flat = rel.replace(/\//g, '_');
    copyFileSync(join(ROOT, rel), join(out, flat));
    return `<link rel="stylesheet" href="${flat}">`;
}

// Gitea / Forgejo: a repository page using the --color-* variables.
function forge(app, v) {
    const files = ['.github', 'docs', 'src', 'README.md', 'LICENSE', 'go.mod'];
    const css = `body{background:var(--color-body);color:var(--color-text)}
.nav{background:var(--color-nav-bg);border-bottom:1px solid var(--color-secondary);padding:10px 20px;display:flex;gap:18px;align-items:center}
.nav b{color:var(--color-text)}.nav a{color:var(--color-nav-text);opacity:.85}
.wrap{padding:18px 40px}.head{font-size:20px;margin-bottom:12px}.head a{color:var(--color-primary)}
.tabs{display:flex;gap:4px;border-bottom:1px solid var(--color-secondary);margin-bottom:16px}.tabs span{padding:8px 14px;color:var(--color-text-light-1)}
.tabs .on{color:var(--color-text);border-bottom:2px solid var(--color-primary)}
.box{background:var(--color-box-body);border:1px solid var(--color-secondary);border-radius:8px;overflow:hidden}
.box .h{background:var(--color-box-header);padding:10px 14px;border-bottom:1px solid var(--color-secondary);color:var(--color-text-light-1)}
.box .r{padding:8px 14px;border-bottom:1px solid var(--color-secondary);display:flex;justify-content:space-between}.box .r:hover{background:var(--color-hover)}
.box .r span:last-child{color:var(--color-text-light-2)}
.btn{background:var(--color-primary);color:var(--color-primary-contrast);padding:7px 14px;border-radius:6px;display:inline-block}
.btn2{background:var(--color-button);border:1px solid var(--color-secondary);padding:7px 14px;border-radius:6px}
.code{background:var(--color-code-bg);border:1px solid var(--color-secondary);border-radius:8px;padding:12px 14px;font:13px/1.6 ui-monospace,monospace;white-space:pre}
.k{color:var(--color-syntax-keyword)}.s{color:var(--color-syntax-string)}.n{color:var(--color-syntax-number)}.f{color:var(--color-syntax-name)}.c{color:var(--color-syntax-comment)}.t{color:var(--color-syntax-type)}
.msg{padding:10px 14px;border-radius:6px;border:1px solid}.ok{background:var(--color-success-bg);color:var(--color-success-text);border-color:var(--color-success-border)}
.err{background:var(--color-error-bg);color:var(--color-error-text);border-color:var(--color-error-border)}
.lbl{background:var(--color-label-bg);color:var(--color-label-text)}.lr{background:var(--color-red);color:#fff}.lg{background:var(--color-green);color:var(--color-body)}.lb{background:var(--color-blue);color:var(--color-body)}`;
    const rows = files.map((f, i) => `<div class="r"><span>${f}</span><span>${['ci: pin actions', 'docs: install', 'feat: add api', 'docs: update', 'chore: licence', 'build: go 1.25'][i]}</span></div>`).join('');
    const body = `<body><div class="nav"><b>${app === 'gitea' ? 'Gitea' : 'Forgejo'}</b><a>Issues</a><a>Pull requests</a><a>Explore</a></div>
<div class="wrap"><div class="head"><a>luminare</a> / <b>lumen-demo</b> <span class="pill lbl">Public</span></div>
<div class="tabs"><span class="on">Code</span><span>Issues 4</span><span>Pull requests 2</span><span>Actions</span><span>Wiki</span></div>
<div class="row"><div class="col grow"><div class="row"><span class="btn">New file</span><span class="btn2">Clone</span><span class="pill lr">bug</span><span class="pill lg">ready</span><span class="pill lb">docs</span></div>
<div class="box"><div class="h">ItsPaulAT · feat: add the status API · 2 hours ago</div>${rows}</div></div>
<div class="col" style="width:420px"><div class="code"><span class="c">// main.go</span>
<span class="k">package</span> main
<span class="k">func</span> <span class="f">serve</span>(port <span class="t">int</span>) <span class="t">error</span> {
    log.<span class="f">Printf</span>(<span class="s">"listening on %d"</span>, port)
    <span class="k">return</span> <span class="f">listen</span>(<span class="n">8080</span>)
}</div><div class="msg ok">All checks have passed</div><div class="msg err">Merge conflict in go.mod</div></div></div></div>
<div class="tag">${esc(v.name)} · ${app} mock-up</div></body>`;
    page(`${app}-${v.preset}-${v.mode}`, css, body, link(`dist/${app}/theme-lumen-${v.preset}-${v.mode}.css`));
}

// Home Assistant: a dashboard using the theme variables.
function homeassistant(v, g) {
    const vars = { ...g.common, ...g.modes[v.mode] };
    const root = `:root{${Object.entries(vars).map(([k, val]) => `--${k}:${val}`).join(';')}}`;
    const css = `${root}
body{background:var(--primary-background-color);color:var(--primary-text-color);display:flex}
.side{width:230px;background:var(--sidebar-background-color);border-right:1px solid var(--divider-color);padding:14px 0;height:720px}
.side div{padding:10px 20px;color:var(--sidebar-text-color)}.side .on{color:var(--sidebar-selected-text-color);background:var(--ha-color-fill-primary-quiet-resting);border-radius:0 24px 24px 0;margin-right:12px}
.main{flex:1}.top{height:56px;display:flex;align-items:center;padding:0 20px;background:var(--app-header-background-color);color:var(--app-header-text-color);border-bottom:var(--app-header-border-bottom);font-size:20px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:16px}
.card{background:var(--ha-card-background);border:var(--ha-card-border-width) solid var(--ha-card-border-color);border-radius:var(--ha-card-border-radius);padding:14px;box-shadow:var(--ha-card-box-shadow)}
.card h4{margin:0 0 8px;font-weight:600}.sec{color:var(--secondary-text-color);font-size:13px}
.tile{display:flex;align-items:center;gap:12px}.ic{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:rgba(var(--rgb-primary-color),.18);color:var(--state-icon-color);font-weight:700}
.on .ic{background:var(--state-active-color);color:var(--primary-background-color)}
.sw{width:36px;height:20px;border-radius:10px;background:var(--switch-checked-track-color);position:relative;margin-left:auto}.sw::after{content:"";position:absolute;right:2px;top:2px;width:16px;height:16px;border-radius:50%;background:var(--switch-checked-button-color)}
.btn{background:var(--ha-color-fill-primary-loud-resting);color:var(--ha-color-on-primary-loud);padding:8px 16px;border-radius:18px;display:inline-block}
.btnq{background:var(--ha-color-fill-primary-quiet-resting);color:var(--ha-color-on-primary-quiet);padding:8px 16px;border-radius:18px;display:inline-block}
.bar{height:8px;border-radius:4px;background:var(--slider-track-color);overflow:hidden}.bar i{display:block;height:8px;width:62%;background:var(--slider-color)}
.chip{padding:3px 10px;border-radius:10px;font-size:12px}.e{background:var(--error-color);color:#fff}.w{background:var(--warning-color);color:var(--primary-background-color)}.ok{background:var(--success-color);color:var(--primary-background-color)}
.chart{display:flex;align-items:end;gap:6px;height:70px}.chart i{flex:1;border-radius:3px 3px 0 0}`;
    const series = [1, 2, 3, 4, 5, 6].map((n, i) => `<i style="height:${[40, 65, 52, 80, 30, 58][i]}px;background:var(--color-${n})"></i>`).join('');
    const body = `<body><div class="side"><div style="font-weight:600;font-size:18px">Home Assistant</div><div class="on">Overview</div><div>Energy</div><div>Map</div><div>Logbook</div><div>History</div><div>Settings</div></div>
<div class="main"><div class="top">Home</div><div class="grid">
<div class="card tile on"><div class="ic">L</div><div><div>Living room</div><div class="sec">On · 80 %</div></div><div class="sw"></div></div>
<div class="card tile"><div class="ic">T</div><div><div>Thermostat</div><div class="sec">Heating to 21.5 °C</div></div></div>
<div class="card tile"><div class="ic">D</div><div><div>Front door</div><div class="sec">Locked</div></div></div>
<div class="card"><h4>Media</h4><div class="sec">Kitchen speaker · playing</div><div style="margin:12px 0" class="bar"><i></i></div><span class="btn">Play</span> <span class="btnq">Next</span></div>
<div class="card"><h4>Energy today</h4><div class="chart">${series}</div><div class="sec">Solar 12.4 kWh · Grid 3.1 kWh</div></div>
<div class="card"><h4>System</h4><div class="col"><span><span class="chip ok">OK</span> Backups</span><span><span class="chip w">Update</span> 2026.11.3</span><span><span class="chip e">Error</span> 1 integration</span></div></div>
</div></div><div class="tag">${esc(v.name)} · Home Assistant mock-up</div></body>`;
    page(`homeassistant-${v.preset}-${v.mode}`, css, body);
}

// Jellyfin: home screen with the real classes the CSS targets.
function jellyfin(v) {
    const cards = ['Northern Lights', 'The Long Road', 'City at Night', 'Deep Blue', 'Quiet Hours', 'Summit'].map((t, i) =>
        `<div class="card"><div class="cardBox visualCardBox"><div class="cardScalable cardImageContainer defaultCardBackground" style="height:190px;display:grid;place-items:center;font-size:30px">${t[0]}</div><div class="cardText">${t}</div><div class="cardText cardText-secondary">${2019 + i}</div></div></div>`).join('');
    const css = `body{display:flex}.mainDrawer{width:230px;height:720px;padding:14px 0}.navMenuOption{display:block;padding:10px 20px}
.skinHeader{height:56px;display:flex;align-items:center;padding:0 20px;gap:18px}.main{flex:1}
.section{padding:12px 24px}.sectionTitle{font-size:20px;margin:6px 0 12px}.cards{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}
.cardBox{padding-bottom:6px}.cardText{padding:6px 2px 0;font-size:13px}
.emby-tab-button{padding:8px 4px;margin-right:14px;position:relative}.emby-tab-button-active::after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:2px}
.raised{padding:8px 16px;display:inline-block}.button-submit{padding:8px 16px;display:inline-block;border-radius:6px}.emby-input{padding:8px 10px;width:260px}
.itemProgressBarForeground{height:4px;width:60%;margin-top:4px}`;
    const body = `<body><div class="mainDrawer"><div class="navMenuOption" style="font-weight:600;font-size:18px;color:var(--jf-palette-text-primary)">Jellyfin</div><a class="navMenuOption navMenuOption-selected"><span class="navMenuOptionIcon">●</span> Home</a><a class="navMenuOption">Movies</a><a class="navMenuOption">Shows</a><a class="navMenuOption">Music</a><a class="navMenuOption">Dashboard</a></div>
<div class="main"><div class="skinHeader skinHeader-withBackground"><span class="emby-tab-button emby-tab-button-active">Home</span><span class="emby-tab-button">Favourites</span><span style="margin-left:auto"><input class="emby-input" placeholder="Search"></span></div>
<div class="section"><div class="sectionTitle">Continue watching</div><div class="cards">${cards}</div></div>
<div class="section"><div class="sectionTitle">Latest movies</div><span class="button-submit">Play</span> <span class="raised">Trailer</span> <span class="secondaryText">2 h 4 min · 2026 · 12</span><div class="itemProgressBarForeground"></div></div></div>
<div class="tag" style="color:var(--jf-palette-text-secondary)">${esc(v.name)} · Jellyfin mock-up</div></body>`;
    page(`jellyfin-${v.preset}-${v.mode}`, css, body, link(`dist/jellyfin/lumen-${v.preset}-${v.mode}.css`));
}

// Nextcloud: the Files app with the theme variables of the Custom CSS file.
function nextcloud(v) {
    const css = `body{background:var(--color-main-background);color:var(--color-main-text);display:flex;flex-direction:column}
.hdr{height:50px;background:${v.web.accent};color:${v.web.onAccent};display:flex;align-items:center;padding:0 16px;gap:20px}
.app{display:flex;flex:1}#app-navigation{width:280px;padding:8px;height:670px;border-right:1px solid var(--color-border)}
#app-navigation div{padding:8px 12px;border-radius:var(--border-radius-element)}#app-navigation .on{background:var(--color-background-dark);font-weight:600}
.content{flex:1;padding:12px 20px}.crumbs{color:var(--color-text-maxcontrast);margin-bottom:12px}
.f{display:flex;padding:10px 8px;border-bottom:1px solid var(--color-border);border-radius:var(--border-radius-element)}.f:hover,.f.sel{background:var(--color-background-hover)}
.f span:nth-child(2),.f span:nth-child(3){color:var(--color-text-maxcontrast);width:120px;text-align:right}.f span:first-child{flex:1}
.n{padding:10px 14px;border-radius:var(--border-radius-container);margin-top:14px;border-left:4px solid}
.ok{border-color:var(--color-success);background:var(--color-background-dark)}.ok b{color:var(--color-success-text)}
.er{border-color:var(--color-error);background:var(--color-background-dark)}.er b{color:var(--color-error-text)}`;
    const rows = ['Documents', 'Photos', 'Projects', 'Budget 2027.ods', 'Notes.md', 'Backup.tar.gz'].map((f, i) => `<div class="f ${i === 2 ? 'sel' : ''}"><span>${f}</span><span>${['2.1 GB', '14 GB', '820 MB', '48 KB', '3 KB', '6.2 GB'][i]}</span><span>${i + 1} days ago</span></div>`).join('');
    const body = `<body data-theme-${v.mode}><div class="hdr"><b>Nextcloud</b><span>Files</span><span>Photos</span><span>Calendar</span></div>
<div class="app"><div id="app-navigation"><div class="on">All files</div><div>Recent</div><div>Favourites</div><div>Shared</div><div>Deleted files</div></div>
<div class="content"><div class="crumbs">Home › Work</div>${rows}<div class="n ok"><b>Synced</b> · 3 devices up to date</div><div class="n er"><b>Error</b> · Storage almost full</div></div></div>
<div class="tag">${esc(v.name)} · Nextcloud mock-up</div></body>`;
    page(`nextcloud-${v.preset}-${v.mode}`, css, body, link(`dist/nextcloud/lumen-${v.preset}/custom.css`));
}

// Uptime Kuma: a status page with the real classes; the beats use the variables the canvas reads.
function uptimekuma(v) {
    const css = `.container{max-width:980px;margin:0 auto;padding:24px}.title{font-size:28px;font-weight:700}.shadow-box{border-radius:12px;padding:16px;margin-top:16px}
.item{display:flex;align-items:center;gap:12px;padding:10px 8px;border-radius:8px}.item-name{width:200px}.badge{padding:3px 10px;border-radius:999px;font-size:12px}
.beats{display:flex;gap:3px;flex:1}.beats i{flex:1;height:22px;border-radius:4px}.group-title{font-size:18px;font-weight:600;margin-top:20px}
.overall{display:flex;gap:10px;align-items:center;font-size:18px}`;
    const pattern = (n, down) => Array.from({ length: 40 }, (_, i) => `<i style="background:var(${i === down ? '--bs-danger' : i === down + 1 ? '--bs-warning' : i < 3 && n === 2 ? '--beat-empty-color' : n === 3 && i > 34 ? '--maintenance' : '--bs-primary'})"></i>`).join('');
    const rows = [['Website', '100%', 'bg-primary', -1], ['Mail server', '99.4%', 'bg-primary', 21], ['Game panel', '97.8%', 'bg-warning', 30], ['Backups', '100%', 'bg-maintenance', -1]]
        .map(([n, u, b, d], i) => `<div class="item"><span class="badge ${b}">${u}</span><span class="item-name">${n}</span><div class="beats">${pattern(i, d)}</div></div>`).join('');
    const body = `<body class="${v.mode}"><div class="container"><div class="title">Luminare status</div><div class="description">Live status of the public services.</div>
<div class="shadow-box overall"><span class="badge bg-primary">●</span> All systems operational</div>
<div class="group-title">Services</div><div class="shadow-box monitor-list">${rows}</div>
<div class="shadow-box incident bg-warning" style="margin-top:16px"><b>Maintenance</b> · Backups move to new storage on Sunday.</div></div>
<div class="tag">${esc(v.name)} · Uptime Kuma mock-up</div></body>`;
    page(`uptimekuma-${v.preset}-${v.mode}`, css, body, link(`dist/uptime-kuma/status-page/lumen-${v.preset}.css`));
}

const haGroups = Object.fromEntries(groups(variants).map((g, i) => [variants[i * 2].preset, g]));
for (const v of variants) {
    forge('gitea', v);
    forge('forgejo', v);
    homeassistant(v, haGroups[v.preset]);
    jellyfin(v);
    nextcloud(v);
    uptimekuma(v);
}
writeFileSync(join(out, 'pages.json'), `${JSON.stringify(pages, null, 2)}\n`);
console.log(`${pages.length} preview pages in ${out}`);
