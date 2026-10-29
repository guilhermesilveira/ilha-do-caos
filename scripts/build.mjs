import { cp, mkdir, rm } from 'node:fs/promises';
await rm('dist', { recursive: true, force: true });
await mkdir('dist/vendor', { recursive: true });
await cp('public', 'dist', { recursive: true });
await cp('src', 'dist/src', { recursive: true });
await cp('node_modules/phaser/dist/phaser.min.js', 'dist/vendor/phaser.min.js');
await cp('node_modules/phaser/LICENSE.md', 'dist/vendor/PHASER-LICENSE.md');
console.log('Jogo pronto em dist/ — Phaser incluído, sem CDN.');
