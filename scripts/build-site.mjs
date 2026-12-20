import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const root = process.cwd();
const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const file = path.join(root, 'content/projects/no-estaba-previsto/index.yaml');
const project = parse(fs.readFileSync(file, 'utf8'));

const escape = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gallery = (project.gallery || []).map((item) => {
  const className = item.layout === 'full' ? ' class="full"' : '';
  if (item.kind === 'video') return `<video${className} autoplay muted loop playsinline preload="metadata" src="${escape(item.video)}"></video>`;
  return `<img${className} src="${escape(item.image)}" alt="${escape(item.alt || 'Imagen del proyecto')}">`;
}).join('');
const section = `<section id="project-01"><a class="project-back" href="#works">← <span>Volver a trabajos</span></a><div class="project-head"><div><h1 class="project-title">${escape(project.title)}</h1><p>${escape(project.intro)}</p><p>${escape(project.description)}</p><p>${escape(project.closing)}</p></div><div class="project-credit"><p>${escape(project.credits).replace(/\n/g, '<br>')}</p></div></div><div class="project-gallery">${gallery}</div></section>`;
const output = template.replace(/<section id="project-01">[\s\S]*?<\/section>/, section);
fs.mkdirSync(path.join(root, 'public'), { recursive: true });
fs.writeFileSync(path.join(root, 'public/index.html'), output);

