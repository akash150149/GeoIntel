document.addEventListener('DOMContentLoaded', () => {
  const briefListEl = document.getElementById('briefList');
  const searchInput = document.getElementById('searchInput');
  const welcomeState = document.getElementById('welcomeState');
  const contentState = document.getElementById('contentState');
  const briefDateEl = document.getElementById('briefDate');
  const mindmapContainer = document.getElementById('mindmapContainer');
  const mindmapImage = document.getElementById('mindmapImage');
  const articleContent = document.getElementById('articleContent');
  const paginationEl = document.getElementById('pagination');

  // --- State ---
  let currentPage = 1;
  const PAGE_LIMIT = 20;
  let searchDebounceTimer = null;

  // --- Init ---
  loadBriefList();

  // --- Load the paginated list ---
  function loadBriefList(page = 1, searchQuery = '') {
    briefListEl.innerHTML = '<div class="loading-spinner">Loading...</div>';

    let url = '';
    if (searchQuery.trim()) {
      url = `/api/briefs?q=${encodeURIComponent(searchQuery.trim())}`;
    } else {
      url = `/api/briefs?page=${page}&limit=${PAGE_LIMIT}`;
    }

    fetch(url)
      .then(res => res.json())
      .then(data => {
        // Detect if response is paginated (has .briefs array) or flat array (search results)
        const isPaginated = data && !Array.isArray(data) && data.briefs;
        const briefs = isPaginated ? data.briefs : data;
        const total = isPaginated ? data.total : briefs.length;
        const totalPages = isPaginated ? data.totalPages : 1;

        renderBriefList(briefs);
        renderPagination(page, totalPages, total, searchQuery);
      })
      .catch(err => {
        briefListEl.innerHTML = '<div class="error-state">Failed to load briefs.</div>';
        console.error('Failed to load briefs:', err);
      });
  }

  // --- Render sidebar brief list ---
  function renderBriefList(list) {
    briefListEl.innerHTML = '';

    if (!list || list.length === 0) {
      briefListEl.innerHTML = '<div class="empty-list">No archives found.</div>';
      return;
    }

    list.forEach(brief => {
      const el = document.createElement('div');
      el.className = 'brief-item';
      el.dataset.dateIso = brief.date_iso;

      const title = document.createElement('h3');
      title.textContent = brief.display_date;

      const subtitle = document.createElement('p');
      subtitle.textContent = brief.date_iso;

      el.appendChild(title);
      el.appendChild(subtitle);
      el.addEventListener('click', () => openBrief(brief.date_iso, el));
      briefListEl.appendChild(el);
    });
  }

  // --- Render pagination controls ---
  function renderPagination(page, totalPages, total, searchQuery) {
    if (!paginationEl) return;
    paginationEl.innerHTML = '';

    // Don't show pagination in search mode
    if (searchQuery && searchQuery.trim()) {
      paginationEl.innerHTML = `<span class="page-info">${total} result(s)</span>`;
      return;
    }

    if (totalPages <= 1) return;

    const prev = document.createElement('button');
    prev.textContent = '← Prev';
    prev.className = 'page-btn';
    prev.disabled = page <= 1;
    prev.addEventListener('click', () => {
      currentPage = page - 1;
      loadBriefList(currentPage);
    });

    const info = document.createElement('span');
    info.className = 'page-info';
    info.textContent = `${page} / ${totalPages}`;

    const next = document.createElement('button');
    next.textContent = 'Next →';
    next.className = 'page-btn';
    next.disabled = page >= totalPages;
    next.addEventListener('click', () => {
      currentPage = page + 1;
      loadBriefList(currentPage);
    });

    paginationEl.appendChild(prev);
    paginationEl.appendChild(info);
    paginationEl.appendChild(next);
  }

  // --- Open a specific brief ---
  function openBrief(dateIso, element) {
    document.querySelectorAll('.brief-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');

    fetch(`/api/briefs/${dateIso}`)
      .then(res => res.json())
      .then(data => {
        welcomeState.classList.add('hidden');
        contentState.classList.remove('hidden');

        briefDateEl.textContent = data.display_date;

        if (data.mind_map_url) {
          mindmapImage.src = data.mind_map_url;
          mindmapContainer.classList.remove('hidden');
        } else {
          mindmapContainer.classList.add('hidden');
        }

        articleContent.innerHTML = data.html_output;
      })
      .catch(err => {
        articleContent.innerHTML = '<p class="error-state">Failed to load this brief.</p>';
        console.error('Failed to load brief:', err);
      });
  }

  // --- Server-side search with 400ms debounce ---
  searchInput.addEventListener('input', e => {
    const term = e.target.value;
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      currentPage = 1;
      loadBriefList(1, term);
    }, 400);
  });
});
