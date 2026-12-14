(() => {
  const comparison = document.querySelector('[data-scan-comparison]');
  const comparisonRange = comparison?.querySelector('[data-comparison-range]');
  const comparisonHandle = comparison?.querySelector('.scan-comparison-handle');
  const comparisonHelp = document.getElementById('scan-bim-comparison-help');

  if (comparison && comparisonRange && comparisonHandle && comparisonHelp) {
    function updateComparison() {
      const pointCloudPercent = Number(comparisonRange.value);
      comparison.style.setProperty('--comparison-position', `${pointCloudPercent}%`);
      comparisonRange.setAttribute('aria-valuetext', `${pointCloudPercent}% point cloud, ${100 - pointCloudPercent}% Revit model`);
    }

    comparisonRange.addEventListener('input', updateComparison);
    updateComparison();
    comparisonRange.hidden = false;
    comparisonHandle.hidden = false;
    comparisonHelp.hidden = false;
  }

  const research = document.getElementById('research');
  const selectedResults = document.getElementById('publication-selected-results');
  const archive = document.getElementById('publication-archive');
  const controls = document.getElementById('publication-controls');
  const previewToggle = document.getElementById('research-preview-toggle');
  const status = document.getElementById('publication-status');
  const searchInput = document.getElementById('publication-search');
  const resultCount = document.getElementById('publication-count');
  const scopeButtons = [...document.querySelectorAll('#publication-controls button[data-scope]')];
  const categoryButtons = [...document.querySelectorAll('#publication-controls button[data-category]')];

  if (research && selectedResults && archive && controls && previewToggle && status && searchInput && resultCount) {
    const selectedEditorial = new Map([
      // Paired preview derived from chicken_input.mp4 and sad_cat.mp4 at https://ziyaerkoc.com/preditor3d/ (CC BY-SA 4.0).
      ['https://arxiv.org/pdf/2412.06592', {
        includeSelected: true,
        order: 6,
        title: 'PrEditor3D',
        caption: 'Change the driver from a chicken to a cat while keeping the toy car intact.',
        poster: 'images/studio/preditor3d-chicken-cat-poster.jpg',
        previewVideo: 'videos/studio/preditor3d-chicken-cat-preview.mp4'
      }],
      ['https://arxiv.org/abs/1912.09421', {
        includeSelected: true,
        order: 5,
        title: 'Neural Design Network',
        caption: 'Generates graphic layouts from rules about the size and position of text and images.',
        image: 'images/studio/neural-design-layout-pair.png'
      }],
      ['https://daveredrum.github.io/SceneTex/static/SceneTex.pdf', {
        order: 1,
        title: 'SceneTex',
        caption: 'A text prompt gives the walls, floors, and furniture in a 3D room a matching style.',
        poster: 'images/studio/scenetex-room.jpg'
      }],
      ['https://arxiv.org/pdf/2412.04462', {
        includeSelected: true,
        order: 0,
        title: '4Real-Video',
        caption: 'The camera moves around a toy truck while time stands still.',
        poster: 'images/studio/4real-truck-orbit.jpg',
        previewVideo: 'videos/studio/4real-truck-orbit-preview.mp4',
      }],
      ['https://arxiv.org/abs/2306.17843', {
        order: 7,
        caption: 'Turns one photo into a 3D object you can view from other angles.'
      }],
      ['https://arxiv.org/abs/2212.04493', {
        order: 9,
        title: 'SDFusion',
        caption: 'Builds 3D shapes from partial geometry, images, or text.',
        image: 'images/studio/sdfusion-text-guided-completion.png'
      }],
      ['https://arxiv.org/abs/1808.00948', {
        order: 12,
        title: 'DRIT',
        caption: 'The same photo can be translated into several versions in a new visual style.'
      }],
      ['https://arxiv.org/abs/2410.24211', {
        order: 2,
        caption: 'Tracks how points in a video move through 3D space.'
      }],
      ['https://arxiv.org/abs/2407.12781', {
        order: 8,
        caption: 'Steers the camera along a chosen path in a generated video.'
      }],
      ['https://arxiv.org/abs/2301.09637', {
        order: 11,
        caption: 'Builds city scenes that can be explored across different scales.'
      }],
      ['https://arxiv.org/abs/2303.11396', {
        order: 10,
        title: 'Text2Tex',
        caption: 'Gives a 3D object new colors and materials from a text prompt.'
      }],
      ['https://arxiv.org/abs/1911.02001', {
        order: 13,
        caption: 'Generates dance motion that follows an audio track.'
      }],
      ['https://arxiv.org/abs/2406.07472', {
        order: 4,
        caption: 'Turns a text prompt into a moving scene you can view from different angles.'
      }],
      ['https://arxiv.org/abs/2402.19479', {
        order: 3,
        caption: 'Pairs 70 million video clips with descriptions of what happens in each one.'
      }],
      ['https://snap-research.github.io/discoscene/contents/discoscene.pdf', {
        includeSelected: false
      }]
    ]);
    let publications = [];
    let scope = ['#publication', '#publication-index'].includes(window.location.hash) ? 'all' : 'selected';
    let category = 'all';
    let selectedExpanded = false;
    const mobileQuery = window.matchMedia('(max-width: 700px)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const previewVideos = new Set();
    let previewsEnabled = !reducedMotionQuery.matches && 'IntersectionObserver' in window;
    let previewPreferenceSet = false;
    let previewObserver = null;

    const stringValue = value => typeof value === 'string' ? value : '';

    function localAsset(value) {
      const path = stringValue(value).trim();
      if (!path || path.includes('..') || path.startsWith('/') || !/^(images|videos)\//.test(path)) return '';
      return path;
    }

    function normalizePublication(row) {
      if (!row || row.tagName !== 'LI') return null;
      const title = stringValue(row.querySelector('.publication-title')?.textContent).trim();
      if (!title) return null;

      const authors = stringValue(row.querySelector('.publication-authors')?.textContent).trim();
      const venue = stringValue(row.querySelector('.publication-venue')?.textContent).trim();
      const yearFromVenue = venue.match(/\b(?:19|20)\d{2}\b/)?.[0];
      const year = stringValue(row.dataset.year).trim() || yearFromVenue || 'Other';
      let imagePath = stringValue(row.dataset.imagePath).trim();
      let videoPath = stringValue(row.dataset.videoPath).trim();
      let posterPath = stringValue(row.dataset.posterPath).trim();

      if (imagePath.toLowerCase().endsWith('.gif')) {
        const stem = imagePath.split('/').pop().slice(0, -4);
        videoPath = 'videos/publications/optimized/' + stem + '.mp4';
        posterPath = 'videos/publications/optimized/' + stem + '.jpg';
        imagePath = '';
      } else if (videoPath && !posterPath) {
        const stem = videoPath.split('/').pop().replace(/\.mp4$/i, '');
        posterPath = 'videos/publications/optimized/' + stem + '.jpg';
      }

      const links = [...row.querySelectorAll('.publication-record-links a')].map(link => ({
        url: link.getAttribute('href'),
        text: stringValue(link.textContent).trim() || 'Link'
      }));

      return {
        title,
        authors,
        venue,
        year,
        category: ['image', 'video', '3d', 'other'].includes(row.dataset.category) ? row.dataset.category : 'other',
        featured: row.dataset.featured === 'true',
        description: stringValue(row.dataset.description).trim(),
        imageUrl: localAsset(imagePath),
        videoUrl: localAsset(videoPath),
        posterUrl: localAsset(posterPath),
        links,
        archiveRow: row
      };
    }

    function externalLink(urlValue, label) {
      let url;
      try {
        url = new URL(urlValue);
      } catch {
        return null;
      }
      if (url.protocol !== 'https:') return null;

      const link = document.createElement('a');
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = label;
      return link;
    }

    function appendPublicationLinks(container, publication) {
      const links = document.createElement('div');
      links.className = 'publication-record-links';
      links.setAttribute('aria-label', publication.title + ' links');
      for (const source of publication.links) {
        const link = externalLink(source.url, source.text);
        if (link) links.append(link);
      }
      if (links.childElementCount) container.append(links);
    }

    function editorialFor(publication) {
      const paper = publication.links.find(link => link.text.toLocaleLowerCase().startsWith('paper'));
      return paper ? selectedEditorial.get(paper.url) || null : null;
    }

    function createPreviewVideo(publication, editorial) {
      const video = document.createElement('video');
      video.src = editorial?.previewVideo || publication.videoUrl;
      const poster = editorial?.poster || publication.posterUrl;
      if (poster) video.poster = poster;
      video.controls = false;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'none';
      video.dataset.researchPreview = '';
      video.setAttribute('aria-label', publication.title + ', muted looping preview');
      return video;
    }

    function createPreview(publication, editorial) {
      const media = document.createElement('div');
      media.className = 'research-media';

      if (publication.videoUrl || editorial?.previewVideo) {
        media.append(createPreviewVideo(publication, editorial));
      } else if (editorial?.image || publication.imageUrl) {
        const image = document.createElement('img');
        image.src = editorial?.image || publication.imageUrl;
        image.alt = publication.title + ' paper figure';
        image.loading = 'lazy';
        image.decoding = 'async';
        media.append(image);
      } else {
        const emptyMedia = document.createElement('span');
        emptyMedia.className = 'research-media-placeholder';
        emptyMedia.textContent = 'Paper';
        media.append(emptyMedia);
      }

      return media;
    }

    function videoIsInView(video) {
      const bounds = video.getBoundingClientRect();
      return bounds.width > 0 && bounds.height > 0 && bounds.bottom > 0 && bounds.top < window.innerHeight &&
        bounds.right > 0 && bounds.left < window.innerWidth;
    }

    function syncPreviewVideo(video) {
      if (!video.isConnected) return;
      const shouldPlay = previewsEnabled && !selectedResults.hidden && video.dataset.inView === 'true';
      if (shouldPlay && video.paused) {
        const playRequest = video.play();
        if (playRequest) playRequest.catch(() => {});
      } else if (!shouldPlay && !video.paused) {
        video.pause();
      }
    }

    function updatePreviewToggle() {
      previewToggle.textContent = previewsEnabled ? 'Pause previews' : 'Play previews';
      previewToggle.setAttribute('aria-pressed', String(previewsEnabled));
    }

    function syncRegisteredPreviewVideos() {
      previewVideos.forEach(syncPreviewVideo);
    }

    function registerPreviewVideos() {
      previewVideos.forEach(video => {
        if (video.isConnected) return;
        previewObserver?.unobserve(video);
        previewVideos.delete(video);
      });

      for (const video of selectedResults.querySelectorAll('video[data-research-preview]')) {
        if (previewVideos.has(video)) continue;
        video.dataset.inView = 'false';
        video.pause();
        previewVideos.add(video);
        if (previewObserver) {
          previewObserver.observe(video);
        } else {
          video.dataset.inView = 'false';
        }
      }
    }

    if ('IntersectionObserver' in window) {
      previewObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const video = entry.target;
          video.dataset.inView = String(entry.isIntersecting);
          syncPreviewVideo(video);
        }
      }, { threshold: 0.2 });
    }

    const updateMotionPreference = () => {
      if (previewPreferenceSet) return;
      previewsEnabled = !reducedMotionQuery.matches && Boolean(previewObserver);
      updatePreviewToggle();
      syncRegisteredPreviewVideos();
    };
    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', updateMotionPreference);
    } else {
      reducedMotionQuery.addListener(updateMotionPreference);
    }
    previewToggle.addEventListener('click', () => {
      previewPreferenceSet = true;
      previewsEnabled = !previewsEnabled;
      if (!previewObserver && previewsEnabled) {
        previewVideos.forEach(video => {
          video.dataset.inView = String(videoIsInView(video));
        });
      }
      updatePreviewToggle();
      syncRegisteredPreviewVideos();
    });

    function createSelectedCard(publication, editorial) {
      const card = document.createElement('article');
      card.className = 'research-card';

      const media = createPreview(publication, editorial);
      media.setAttribute('aria-label', publication.title + ' visual preview');

      const copy = document.createElement('div');
      copy.className = 'research-card-copy';

      const colon = publication.title.indexOf(':');
      const hasShortSourceTitle = colon > 0 && colon <= 36 && colon < publication.title.length - 1;
      const title = document.createElement('h3');
      title.textContent = editorial?.title || (hasShortSourceTitle ? publication.title.slice(0, colon).trim() : publication.title);
      copy.append(title);

      const captionText = editorial?.caption || (hasShortSourceTitle ? publication.title.slice(colon + 1).trim() : publication.description);
      if (captionText) {
        const subtitle = document.createElement('p');
        subtitle.className = 'research-card-subtitle';
        subtitle.textContent = captionText;
        copy.append(subtitle);
      }

      const venue = document.createElement('p');
      venue.className = 'research-card-venue';
      venue.textContent = publication.venue;
      copy.append(venue);

      if (publication.description) {
        const description = document.createElement('p');
        description.className = 'research-card-description';
        description.textContent = publication.description;
        copy.append(description);
      }

      appendPublicationLinks(copy, publication);
      card.append(media, copy);
      return card;
    }

    function currentMatches(source) {
      const query = searchInput.value.trim().toLocaleLowerCase();
      return source.filter(publication => {
        const matchesCategory = category === 'all' || publication.category === category;
        const editorial = editorialFor(publication);
        const searchable = [publication.title, publication.authors, publication.venue, editorial?.title]
          .join(' ')
          .toLocaleLowerCase();
        return matchesCategory && searchable.includes(query);
      });
    }

    function renderSelected(matches) {
      selectedResults.replaceChildren();

      if (!matches.length) {
        const empty = document.createElement('p');
        empty.className = 'publication-empty';
        const allMatches = currentMatches(publications);
        empty.append(document.createTextNode('No selected papers match these filters. '));
        if (allMatches.length) {
          const seeAll = document.createElement('button');
          seeAll.type = 'button';
          seeAll.className = 'inline-filter-link';
          seeAll.textContent = 'View ' + allMatches.length + ' ' + (allMatches.length === 1 ? 'result' : 'results') + ' in All publications';
          seeAll.addEventListener('click', () => setScope('all', { share: true, focusScope: true }));
          empty.append(seeAll);
        } else {
          empty.append(document.createTextNode('No matching publications in All. Clear the search or choose another category.'));
        }
        selectedResults.append(empty);
        return;
      }

      const ordered = matches
        .map((publication, index) => ({ publication, index, editorial: editorialFor(publication) }))
        .sort((a, b) => (a.editorial?.order ?? Infinity) - (b.editorial?.order ?? Infinity) || a.index - b.index);
      const collapsed = mobileQuery.matches && !selectedExpanded && ordered.length > 6;
      const visible = collapsed ? ordered.slice(0, 6) : ordered;

      const grid = document.createElement('div');
      grid.className = 'research-card-grid';
      grid.id = 'selected-publication-grid';
      visible.forEach(({ publication, editorial }) => {
        grid.append(createSelectedCard(publication, editorial));
      });
      selectedResults.append(grid);

      if (mobileQuery.matches && ordered.length > 6) {
        const expand = document.createElement('button');
        expand.type = 'button';
        expand.className = 'research-expand-button';
        expand.textContent = collapsed ? `Show all ${ordered.length} selected papers` : 'Show fewer selected papers';
        expand.setAttribute('aria-controls', grid.id);
        expand.setAttribute('aria-expanded', String(!collapsed));
        expand.addEventListener('click', () => {
          const wasExpanded = selectedExpanded;
          selectedExpanded = !selectedExpanded;
          renderPublications();
          if (wasExpanded) {
            selectedResults.querySelector('.research-expand-button')?.focus();
          } else {
            const firstNewCardHeading = selectedResults.querySelectorAll('.research-card h3')[6];
            if (firstNewCardHeading) {
              firstNewCardHeading.tabIndex = -1;
              firstNewCardHeading.focus();
            }
          }
        });
        selectedResults.append(expand);
      }
    }

    function renderArchive(matches) {
      const matchingRows = new Set(matches.map(publication => publication.archiveRow));
      for (const row of archive.querySelectorAll('[data-publication-record]')) {
        row.hidden = !matchingRows.has(row);
      }
      for (const year of archive.querySelectorAll('[data-publication-year]')) {
        year.hidden = !year.querySelector('.publication-record:not([hidden])');
      }
      let empty = archive.querySelector('.publication-empty');
      if (!matches.length) {
        if (!empty) {
          empty = document.createElement('p');
          empty.className = 'publication-empty';
          archive.append(empty);
        }
        empty.textContent = 'No publications match these filters. Clear the search or choose another category.';
      } else {
        empty?.remove();
      }
    }

    function updateControls() {
      for (const button of scopeButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.scope === scope));
      }
      for (const button of categoryButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.category === category));
      }
    }

    function updateScopeHash(nextScope) {
      const nextHash = nextScope === 'all' ? '#publication-index' : '#research';
      if (window.location.hash === nextHash) return;

      const url = new URL(window.location.href);
      url.hash = nextHash;
      const method = nextScope === 'all' && window.location.hash === '#publication' ? 'replaceState' : 'pushState';
      window.history[method](window.history.state, '', url);
    }

    function setScope(nextScope, { share = false, focusScope = false } = {}) {
      if (nextScope !== 'selected' && nextScope !== 'all') return;
      if (scope !== nextScope) {
        scope = nextScope;
        updateControls();
        renderPublications();
      }
      if (share) updateScopeHash(nextScope);
      if (focusScope) scopeButtons.find(button => button.dataset.scope === nextScope)?.focus();
    }

    function renderPublications() {
      if (!publications.length) return;
      const source = scope === 'all' ? publications : publications.filter(publication =>
        editorialFor(publication)?.includeSelected ?? publication.featured
      );
      const matches = currentMatches(source);
      const needsQualifier = matches.length !== source.length || category !== 'all' || searchInput.value.trim();
      const countLabel = scope === 'all'
        ? (matches.length === 1 ? 'publication' : 'publications')
        : (matches.length === 1 ? 'selected paper' : 'selected papers');
      resultCount.textContent = matches.length + ' ' + countLabel +
        (needsQualifier ? ' · ' + source.length + ' in this view' : '');
      previewToggle.hidden = scope !== 'selected' || !matches.some(publication =>
        publication.videoUrl || editorialFor(publication)?.previewVideo
      );
      updatePreviewToggle();

      if (scope === 'all') {
        selectedResults.replaceChildren();
        selectedResults.hidden = true;
        archive.hidden = false;
        renderArchive(matches);
      } else {
        archive.hidden = true;
        selectedResults.hidden = false;
        renderSelected(matches);
      }

      updateControls();
      registerPreviewVideos();
    }

    scopeButtons.forEach(button => {
      button.addEventListener('click', () => setScope(button.dataset.scope, { share: true }));
    });
    categoryButtons.forEach(button => {
      button.addEventListener('click', () => {
        category = button.dataset.category;
        updateControls();
        renderPublications();
      });
    });
    searchInput.addEventListener('input', renderPublications);

    function syncScopeFromHash() {
      if (window.location.hash === '#research') setScope('selected');
      if (window.location.hash === '#publication-index' || window.location.hash === '#publication') setScope('all');
      if (!window.location.hash) setScope('selected');
    }

    document.addEventListener('click', event => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest('a[href="#research"], a[href="#publication-index"], a[href="#publication"]');
      if (!link) return;
      setScope(link.getAttribute('href') === '#research' ? 'selected' : 'all');
    });
    window.addEventListener('hashchange', syncScopeFromHash);
    window.addEventListener('popstate', syncScopeFromHash);
    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', renderPublications);
    } else {
      mobileQuery.addListener(renderPublications);
    }

    publications = [...archive.querySelectorAll('[data-publication-record]')]
      .map(normalizePublication)
      .filter(Boolean);
    if (publications.length) {
      controls.hidden = false;
      status.hidden = true;
      updateControls();
      renderPublications();
    } else {
      status.textContent = 'The static publication archive is empty.';
    }
  }

  const video = document.getElementById('demo-video');
  const chapterButtons = [...document.querySelectorAll('[data-seek-to]')];

  if (video && chapterButtons.length) {
    let pendingSeek = null;
    let waitingForMetadata = false;

    function seekWhenReady() {
      waitingForMetadata = false;
      if (pendingSeek === null) return;
      video.currentTime = pendingSeek;
      pendingSeek = null;
    }

    function selectChapter(button) {
      const seconds = Number(button.dataset.seekTo);
      if (!Number.isFinite(seconds)) return;
      if (video.readyState >= 1) {
        pendingSeek = null;
        video.currentTime = seconds;
      } else {
        pendingSeek = seconds;
        if (!waitingForMetadata) {
          waitingForMetadata = true;
          video.addEventListener('loadedmetadata', seekWhenReady, { once: true });
          video.load();
        }
      }

      const playRequest = video.play();
      if (playRequest) playRequest.catch(() => {});
    }

    chapterButtons.forEach(button => {
      button.addEventListener('click', () => selectChapter(button));
    });
  }
})();
