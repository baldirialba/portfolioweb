import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const root = process.cwd();
const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const file = path.join(root, 'src/content/projects/no-estava-previsto/index.yaml');
const fallback = {
  title: 'No Estaba Previsto Tour - Yasita',
  intro: 'Para No Estaba Previsto Tour, de Yasita, se desarrolló una propuesta visual que acompaña el proyecto desde el anuncio de las fechas hasta su puesta en escena.',
  description: 'El proyecto incluye el diseño del cartel de la gira, la dirección creativa de la parte fotográfica y la dirección de arte y diseño de los visuales para los shows, definiendo una línea gráfica conectada con la identidad de Yasita y el carácter del tour.',
  closing: 'Una propuesta que reúne cartelería, fotografía y visuales en directo para construir una identidad visual coherente a lo largo de toda la gira.',
  credits: 'Créditos:\nDirección creativa: Baldiri Albà & @yaasiitaa\nFotografía: @nooelc\nAsistencia de fotografía: @valcalde_\nDiseño gráfico: Baldiri Albà\nDiseño de visuales: Baldiri Albà',
  gallery: [
    { kind: 'image', image: '/no-estava-previsto/foto-1.jpg', alt: 'Fotografía del proyecto', layout: 'half' },
    { kind: 'image', image: '/no-estava-previsto/foto-4.jpg', alt: 'Fotografía del proyecto', layout: 'half' },
    { kind: 'image', image: '/no-estava-previsto/foto-3.jpg', alt: 'Fotografía del proyecto', layout: 'half' },
    { kind: 'image', image: '/no-estava-previsto/foto-2.jpg', alt: 'Fotografía del proyecto', layout: 'half' },
    { kind: 'video', video: '/no-estava-previsto/videos/video-1.mp4', layout: 'half' },
    { kind: 'video', video: '/no-estava-previsto/videos/video-3.mp4', layout: 'half' },
    { kind: 'video', video: '/no-estava-previsto/videos/video-2.mp4', layout: 'half' },
    { kind: 'video', video: '/no-estava-previsto/videos/video-4.mp4', layout: 'half' }
  ]
};
const project = fs.existsSync(file) ? parse(fs.readFileSync(file, 'utf8')) : fallback;

const escape = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gallery = (project.gallery || []).map((item) => {
  const className = item.layout === 'full' ? ' class="full"' : '';
  if (item.kind === 'video' && item.video?.endsWith('video-3.mp4')) return `<video${className} autoplay muted loop playsinline preload="metadata" data-video-parts="/no-estava-previsto/videos/video-3.mp4.part01 /no-estava-previsto/videos/video-3.mp4.part02"></video>`;
  if (item.kind === 'video') return `<video${className} autoplay muted loop playsinline preload="metadata" src="${escape(item.video)}"></video>`;
  return `<img${className} src="${escape(item.image)}" alt="${escape(item.alt || 'Imagen del proyecto')}">`;
}).join('');
const section = `<section id="project-01"><a class="project-back" href="#works">← <span>Volver a trabajos</span></a><div class="project-head"><div><h1 class="project-title">${escape(project.title)}</h1><p>${escape(project.intro)}</p><p>${escape(project.description)}</p><p>${escape(project.closing)}</p></div><div class="project-credit"><p>${escape(project.credits).replace(/\\n/g, '<br>')}</p></div></div><div class="project-gallery">${gallery}</div></section>`;
const start = template.indexOf('<section id="project-01">');
const end = template.indexOf('</section>', start) + '</section>'.length;
const output = (start >= 0 && end > start ? template.slice(0, start) + section + template.slice(end) : template).replace('</body>', `<script>document.querySelectorAll('video[data-video-parts]').forEach(async video=>{const parts=await Promise.all(video.dataset.videoParts.split(' ').map(url=>fetch(url).then(r=>r.arrayBuffer())));video.src=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));});</script></body>`);
fs.mkdirSync(path.join(root, 'public'), { recursive: true });
fs.writeFileSync(path.join(root, 'public/index.html'), output);
