import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../dist/'+p,import.meta.url),'utf8');
const [html,css,tokens,adapter,lock]=await Promise.all([
  ...['index.html','cookham-design.css','cookham-tokens.json','cookham-adapter.css'].map(read),
  readFile(new URL('../cookham-design.lock.json',import.meta.url),'utf8')
]);
test('Cookham screen-only assets precede the app adapter',()=>{assert.match(html,/href="cookham-design.css" media="screen"/);assert.match(html,/href="cookham-adapter.css" media="screen"/);assert.ok(html.indexOf('cookham-design.css')<html.indexOf('style.css'));assert.ok(html.indexOf('project-builder.css')<html.indexOf('cookham-adapter.css'));assert.equal(JSON.parse(tokens).version,JSON.parse(lock).version);assert.match(css,/--tap:44px/);assert.match(adapter,/min-height:var\(--tap\)/);assert.match(adapter,/--line:var\(--border\)/);assert.match(html,/href="https:\/\/cookham.co.nz\/"[^>]*><img src="cookham-logo.svg"/);});
