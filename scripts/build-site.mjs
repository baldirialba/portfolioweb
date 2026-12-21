import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const root = process.cwd();
const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const projectsRoot = path.join(root, 'src/content/projects');

const fallback = {
  title: 'No Estaba Previsto Tour - Yasita',
  description: 'Para No Estaba Previsto Tour, de Yasita, se desarrolló una propuesta visual que acompaña el proyecto desde el anuncio de las fechas hasta su puesta en escena.\n\nEl proyecto incluye el diseño del cartel de la gira, la dirección creativa de la parte fotográfica y la dirección de arte y diseño de los visuales para los shows.\n\nUna propuesta que reúne cartelería, fotografía y visuales en directo.',
  credits: 'Créditos:\nDirección creativa: Baldiri Albà & @yaasiitaa\nFotografía: @nooelc\nAsistencia de fotografía: @valcalde_\nDiseño gráfico: Baldiri Albà\nDiseño de visuales: Baldiri Albà',
  gallery: [],
  cover: '/no-estava-previsto/portada.jpg',
};

const escape = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeSlug = (value) => String(value).replace(/[^a-zA-Z0-9_-]/g, '-');
const normalizeMedia = (item) => {
  const source = item?.media || item || {};
  return source.discriminant ? { kind: source.discriminant, ...(source.value || {}) } : source;
};

const projectEntries = fs.existsSync(projectsRoot)
  ? fs.readdirSync(projectsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(projectsRoot, entry.name, 'index.yaml')))
      .map((entry) => ({ slug: safeSlug(entry.name), file: path.join(projectsRoot, entry.name, 'index.yaml') }))
      .sort((a, b) => a.slug.localeCompare(b.slug))
  : [];

const projects = projectEntries.length
  ? projectEntries.map(({ slug, file }) => ({ slug, data: parse(fs.readFileSync(file, 'utf8')) || fallback }))
  : [{ slug: 'no-estava-previsto', data: fallback }];

const renderGallery = (project) => (project.gallery || []).map((item) => {
  const media = normalizeMedia(item);
  const className = item.layout === 'full' ? ' class="full"' : '';
  const source = media.video || media.image || '';
  const sourcePath = source.startsWith('/') ? source : `/${source}`;
  if (media.kind === 'video' && sourcePath.endsWith('video-3.mp4')) {
    return `<video${className} autoplay muted loop playsinline preload="metadata"${media.poster ? ` poster="${escape(media.poster)}"` : ''} data-video-parts="/no-estava-previsto/videos/video-3.mp4.part01 /no-estava-previsto/videos/video-3.mp4.part02"></video>`;
  }
  if (media.kind === 'video') return `<video${className} autoplay muted loop playsinline preload="metadata"${media.poster ? ` poster="${escape(media.poster)}"` : ''} src="${escape(sourcePath)}"></video>`;
  return `<img${className} src="${escape(sourcePath)}" alt="${escape(media.alt || 'Imagen del proyecto')}">`;
}).join('');

const renderProject = ({ slug, data }) => {
  const description = data.description || [data.intro, data.closing].filter(Boolean).join('\n\n');
  const descriptionHtml = escape(description).split(/\n{2,}/).map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`).join('');
  const creditsText = String(data.credits || '').replace(/^Créditos:\s*/i, '').trim();
  const credits = escape(creditsText).replace(/\n/g, '<br>');
  const creditBlock = credits ? `<div class="project-credit"><h2>Créditos</h2><p>${credits}</p></div>` : '';
  return `<section id="project-${slug}" class="project-page"><a class="project-back" href="#works">← <span>Volver a trabajos</span></a><div class="project-head${credits ? '' : ' no-credits'}"><div><h1 class="project-title">${escape(data.title || slug)}</h1>${descriptionHtml}</div>${creditBlock}</div><div class="project-gallery">${renderGallery(data)}</div></section>`;
};

const works = projects.map(({ slug, data }) => `<a class="item" href="#project-${slug}"><div class="thumb"><img src="${escape(data.cover || '')}" alt="${escape(data.title || slug)}"></div><span>${escape(data.title || slug)}</span></a>`).join('');
const sections = projects.map(renderProject).join('');

const gridStart = template.indexOf('<div class="grid">');
const footerStart = template.indexOf('<footer class="works-footer">', gridStart);
const gridEnd = template.lastIndexOf('</div>', footerStart);
let output = template;
if (gridStart >= 0 && gridEnd > gridStart) output = output.slice(0, gridStart) + `<div class="grid">${works}</div>` + output.slice(gridEnd + '</div>'.length);
const firstProjectStart = output.indexOf('<section id="project-01"');
const firstProjectEnd = output.indexOf('</section>', firstProjectStart) + '</section>'.length;
if (firstProjectStart >= 0 && firstProjectEnd > firstProjectStart) output = output.slice(0, firstProjectStart) + sections + output.slice(firstProjectEnd);
output = output.replace('</body>', `<script>document.querySelectorAll('video[data-video-parts]').forEach(async video=>{const parts=await Promise.all(video.dataset.videoParts.split(' ').map(url=>fetch(url).then(r=>r.arrayBuffer())));video.src=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));});</script></body>`);

fs.mkdirSync(path.join(root, 'public'), { recursive: true });
fs.writeFileSync(path.join(root, 'public/index.html'), output);
