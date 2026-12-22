// Monta o jogo num único arquivo HTML que roda offline: node build.mjs
import { build } from 'esbuild'; import { readFileSync as rd, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
const v = await build({ entryPoints: ['src/vendor.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'none' });
const font = (fam, pkg, w, f) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${rd(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const css = [font('Grenze Gotisch', 'grenze-gotisch', 700), font('Barlow', 'barlow', 400), font('Barlow', 'barlow', 600), font('Barlow Condensed', 'barlow-condensed', 600)].join('\n') + rd('src/style.css', 'utf8') + rd('src/style-cena.css', 'utf8') + rd('src/style-hud.css', 'utf8');
const game = '"use strict";{\n' + readdirSync('src').filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => `/* ---------- ${f} ---------- */\n` + rd('src/' + f, 'utf8')).join('\n') + '\n}';
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const html = rd('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*THREE*/', () => safe(v.outputFiles[0].text)).replace('/*GAME*/', () => safe(game));
mkdirSync('dist', { recursive: true }); writeFileSync('battleworld_simulator_v4.html', html); writeFileSync('dist/game.js', game); console.log('battleworld_simulator_v4.html', Math.round(html.length / 1024) + ' KB');
