import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryDirectory = resolve(scriptDirectory, '..');
const sourcePath = resolve(repositoryDirectory, 'data/publications.json');
const indexPath = resolve(repositoryDirectory, 'index.html');
const startMarker = '<!-- generated-publication-archive:start -->';
const endMarker = '<!-- generated-publication-archive:end -->';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[character]));

function yearFor(publication) {
  if (Number.isInteger(publication.year)) return String(publication.year);
  return publication.venue?.match(/\b(?:19|20)\d{2}\b/)?.[0] || 'Other';
}

function displayTitle(publication) {
  return String(publication.title ?? '')
    .replace(/^Scenetex(?=:)/i, 'SceneTex')
    .replace(/^Text2tex(?=:)/i, 'Text2Tex');
}

function normalizeLinkLabel(value) {
  const label = String(value ?? '').trim();
  const knownLabels = new Map([
    ['paper', 'Paper'],
    ['paper (conference)', 'Paper (conference)'],
    ['paper (journal)', 'Paper (journal)'],
    ['project', 'Project'],
    ['project page', 'Project'],
    ['code', 'Code'],
    ['demo code', 'Demo code'],
    ['pdf', 'Paper'],
    ['contest page', 'Contest page']
  ]);
  return knownLabels.get(label.toLocaleLowerCase()) || label;
}

function linkPriority(label) {
  const normalized = label.toLocaleLowerCase();
  if (normalized.startsWith('paper')) return 0;
  if (normalized === 'project') return 1;
  if (normalized === 'code') return 2;
  if (normalized === 'demo code') return 3;
  if (normalized === 'contest page') return 5;
  return 6;
}

function publicationLinks(publication) {
  return (Array.isArray(publication.links) ? publication.links : [])
    .map((link, index) => {
      let url;
      try {
        url = new URL(link?.url);
      } catch {
        return null;
      }
      if (url.protocol !== 'https:') return null;
      return { url: url.href, text: normalizeLinkLabel(link.text), index };
    })
    .filter(Boolean)
    .sort((a, b) => linkPriority(a.text) - linkPriority(b.text) || a.index - b.index);
}

function authorMarkup(authors, selfAuthorIndex) {
  const names = String(authors ?? '').split(', ');
  if (Number.isInteger(selfAuthorIndex) && selfAuthorIndex >= 0 && selfAuthorIndex < names.length) {
    return names.map((name, index) => index === selfAuthorIndex
      ? `<strong class="publication-self-author">${escapeHtml(name)}</strong>`
      : escapeHtml(name)
    ).join(', ');
  }
  return String(authors ?? '').split(/(Hsin-Ying Lee)/gi).map(part =>
    part.toLocaleLowerCase() === 'hsin-ying lee'
      ? `<strong class="publication-self-author">${escapeHtml(part)}</strong>`
      : escapeHtml(part)
  ).join('');
}

function renderRecord(publication) {
  const title = displayTitle(publication).trim();
  const year = yearFor(publication);
  const category = ['image', 'video', '3d', 'other'].includes(publication.category)
    ? publication.category
    : 'other';
  const links = publicationLinks(publication);
  const linkMarkup = links.length
    ? `<div class="publication-record-links" aria-label="${escapeHtml(title)} links">${links.map(link =>
      `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.text)}</a>`
    ).join('')}</div>`
    : '';

  return `
            <li class="publication-record" data-publication-record data-year="${escapeHtml(year)}" data-category="${category}" data-featured="${publication.featured === true}" data-description="${escapeHtml(publication.description)}" data-image-path="${escapeHtml(publication.imageUrl)}" data-video-path="${escapeHtml(publication.videoUrl)}" data-poster-path="${escapeHtml(publication.posterUrl)}">
              <div>
                <h4 class="publication-title">${escapeHtml(title)}</h4>
                ${publication.authors ? `<p class="publication-authors">${authorMarkup(publication.authors, publication.selfAuthorIndex)}</p>` : ''}
                ${publication.venue ? `<p class="publication-venue">${escapeHtml(publication.venue)}</p>` : ''}
              </div>
              ${linkMarkup}
            </li>`;
}

function renderArchive(publications) {
  const grouped = new Map();
  for (const publication of publications) {
    const year = yearFor(publication);
    const records = grouped.get(year) || [];
    records.push(publication);
    grouped.set(year, records);
  }

  const years = [...grouped.keys()].sort((a, b) => {
    if (a === 'Other') return 1;
    if (b === 'Other') return -1;
    return Number(b) - Number(a);
  });

  return `<div class="publication-year-grid">${years.map(year => {
    const headingId = `publication-year-${year.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    return `
          <section class="publication-year" data-publication-year aria-labelledby="${headingId}">
            <h3 id="${headingId}">${escapeHtml(year)}</h3>
            <ul>${grouped.get(year).map(renderRecord).join('')}
            </ul>
          </section>`;
  }).join('')}
        </div>`;
}

const [sourceText, indexHtml] = await Promise.all([
  readFile(sourcePath, 'utf8'),
  readFile(indexPath, 'utf8')
]);
const publications = JSON.parse(sourceText);
if (!Array.isArray(publications)) throw new TypeError('Publication data must be an array.');

const start = indexHtml.indexOf(startMarker);
const end = indexHtml.indexOf(endMarker, start + startMarker.length);
if (start < 0 || end < 0 || indexHtml.indexOf(startMarker, start + startMarker.length) >= 0) {
  throw new Error('Could not find one publication archive marker pair in index.html.');
}

const updatedHtml = indexHtml.slice(0, start + startMarker.length) +
  `\n${renderArchive(publications)}\n              ` +
  indexHtml.slice(end);
await writeFile(indexPath, updatedHtml);
process.stdout.write(`Generated ${publications.length} publication records in index.html.\n`);
