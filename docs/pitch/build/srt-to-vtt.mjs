// Convert the pitch film captions (SRT) to WebVTT for the <track> on /pitch.
// Usage: node docs/pitch/build/srt-to-vtt.mjs [in.srt] [out.vtt]
import {readFileSync, writeFileSync} from 'node:fs';

const src = process.argv[2] ?? 'docs/videos/ramgarh_csr_connect_pitch.srt';
const out = process.argv[3] ?? 'public/pitch/ramgarh_csr_connect_pitch.vtt';
const srt = readFileSync(src, 'utf8').replace(/\r/g, '');
const body = srt.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
writeFileSync(out, `WEBVTT\n\n${body.trim()}\n`);
console.log(`wrote ${out}`);
