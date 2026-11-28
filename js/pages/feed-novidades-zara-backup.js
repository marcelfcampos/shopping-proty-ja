/* INTEGRACAO DE NOVIDADES NO FEED DO CONSUMIDOR */
(function () {
  'use strict';

  const KEY = 'gruplace:lojista:novidades';
  const DB = 'gruplace-lojista';
  const grid = document.querySelector('.product-grid');
  if (!grid) return;

  const Fav = window.GruplaceFavorites;
  const Follow = window.GruplaceFollow;
  const urls = new Map();
  const cardsClass = 'feed-publication-card';
  let dbPromise;
  let version = 0;

  const style = document.createElement('style');
  style.textContent = `
    .feed-publication-card { display:flex; flex-direction:column; }
    .feed-publication-card .publication-body {
      display:flex; flex-direction:column; flex:1; min-width:0;
    }
    .feed-publication-card .product-image-wrapper { position:relative; }
    .feed-publication-card .product-image-wrapper img,
    .feed-publication-card .product-image-wrapper video {
      width:100%; height:100%; object-fit:cover;
    }
    .feed-publication-card .publication-commercial {
      margin:8px 0; font-weight:700; font-size:13px;
    }
    .feed-publication-card .publication-event {
      display:flex !important;
      flex-direction:column !important;
      align-items:flex-start;
      gap:6px;
      width:100%;
      margin:8px 0;
      font-size:12px;
      line-height:1.5;
    }
    .feed-publication-card .publication-event span {
      display:block !important;
      width:100%;
      white-space:normal;
    }
    .feed-publication-card .view-store-button { margin-top:auto; }
  `;
  document.head.appendChild(style);

  function readPosts() {
    try {
      const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
      const now = Date.now();

      return rows.filter(post => {
        if (!['published', 'scheduled'].includes(post.saved)) return false;
        const date = new Date(post.publishAt).getTime();
        if (!Number.isFinite(date) || date > now) return false;

        const ev = post.event;
        if (post.category === 'eventos' && ev) {
          if (['cancelado', 'encerrado'].includes(ev.situation)) return false;
          if (ev.date) {
            const end = new Date(
              `${ev.date}T${ev.end || ev.start || '23:59'}`
            ).getTime();
            if (Number.isFinite(end) && end < now) return false;
          }
        }
        return true;
      }).sort((a, b) =>
        new Date(b.publishAt) - new Date(a.publishAt)
      );
    } catch (e) {
      console.error('Erro ao ler novidades:', e);
      return [];
    }
  }

  function openDB() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB, 1);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }

  async function getMedia(id) {
    if (!id) return '';
    if (urls.has(id)) return urls.get(id);
    const db = await openDB();
    const item = await new Promise((resolve, reject) => {
      const req = db.transaction('images', 'readonly')
        .objectStore('images').get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!item?.blob) return '';
    const url = URL.createObjectURL(item.blob);
    urls.set(id, url);
    return url;
  }

  function element(tag, cls, value) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value !== undefined) el.textContent = value;
    return el;
  }

  const tags = {
    produtos:'NOVIDADE', colecoes:'COLEÇÃO', reposicao:'REPOSIÇÃO',
    marcas:'MARCA', eventos:'EVENTO', institucional:'LOJA'
  };

  function createCard(post) {
    const loja = post.storeName || 'Loja';
    const titulo = post.title || 'Novidade da loja';
    const card = element('article', 'product-card product-card--post ' + cardsClass);
    card.dataset.newsId = post.id;

    const favorite = element('button', 'favorite-button');
    favorite.type = 'button';
    favorite.setAttribute('aria-label', 'Favoritar');
    favorite.innerHTML =
      '<svg class="favorite-icon" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path></svg>';

    const postBody = element('div', 'product-post-body');
    const imageBox = element('div', 'product-image-wrapper');
    const tag = element('span', 'product-promo-tag',
      tags[post.category] || 'NOVIDADE');
    imageBox.appendChild(tag);

    const content = element('div', 'product-post-content');
    const header = element('div', 'product-header-row');
    header.appendChild(element('span', 'product-brand truncate-text', loja));

    const follow = element('button', 'follow-button', '+ Seguir');
    follow.type = 'button';

    if (Follow) {
      const fid = Follow.criarId(loja);
      const update = () => {
        const active = Follow.has(fid);
        follow.textContent = active ? 'Seguindo' : '+ Seguir';
        follow.classList.toggle('follow-button-active', active);
        follow.setAttribute('aria-pressed', String(active));
      };
      update();
      follow.addEventListener('click', e => {
        e.stopPropagation();
        Follow.toggle({ id: fid, nome: loja });
        update();
      });
      Follow.onChange(update);
    }

    header.appendChild(follow);
    content.appendChild(header);
    content.appendChild(element('h4', 'product-title', titulo));

    if (post.description)
      content.appendChild(element('p', 'product-card-desc', post.description));

    if (post.commercialInfo)
      content.appendChild(element('div', 'publication-commercial',
        post.commercialInfo));

    if (post.category === 'eventos' && post.event) {
      const ev = post.event;
      const info = element('div', 'publication-event');

      if (ev.date) info.appendChild(element('span', '',
        'Data: ' + ev.date.split('-').reverse().join('/') +
        (ev.start ? ' · ' + ev.start : '') +
        (ev.end ? '–' + ev.end : '')));

      if (ev.location)
        info.appendChild(element('span', '', 'Local: ' + ev.location));

      content.appendChild(info);
    }

    const actions = element('div', 'product-post-actions');

    if (post.cta?.label && post.cta?.url) {
      try {
        const url = new URL(post.cta.url, location.href);
        if (['http:', 'https:'].includes(url.protocol)) {
          const link = element('a', 'view-store-button view-store-button-spaced',
            post.cta.label);
          link.href = url.href;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          actions.appendChild(link);
        }
      } catch (e) {
        console.warn('Link de publicação inválido:', e);
      }
    }

    postBody.append(imageBox, content, actions);
    card.append(favorite, postBody);

    if (Fav) {
      const id = Fav.criarId(loja, titulo);
      const update = () => {
        const active = Fav.has(id);
        favorite.setAttribute('aria-pressed', String(active));
        favorite.querySelector('svg')?.classList.toggle(
          'favorite-icon-filled', active
        );
      };
      update();
      favorite.addEventListener('click', e => {
        e.stopPropagation();
        Fav.toggle({
          id, marca: loja, titulo, descricao: post.description || '',
          imagem: urls.get(post.media?.id) || '',
          imgId: post.media?.id || ''
        });
        update();
      });
      Fav.onChange(update);
    }

    return card;
  }
  async function fillMedia(card, post, currentVersion) {
    const box = card.querySelector('.product-image-wrapper');
    try {
      const url = await getMedia(post.media?.id);
      if (currentVersion !== version || !card.isConnected) return;

      if (url) {
        const media = post.media;
        const el = document.createElement(
          media.kind === 'video' ? 'video' : 'img'
        );
        if (media.kind === 'video') {
          el.controls = true;
          el.playsInline = true;
          el.preload = 'metadata';
          el.src = url + '#t=0.1';
        } else {
          el.src = url;
          el.alt = post.title || 'Imagem da publicação';
          el.loading = 'lazy';
          el.className = 'product-image';
        }
        box.insertBefore(el, box.firstChild);
      } else {
        box.appendChild(element('span', 'product-card-desc', 'Publicação'));
      }
    } catch (e) {
      console.error('Erro ao carregar mídia da novidade:', e);
    }
  }

  async function refresh() {
    const currentVersion = ++version;
    const posts = readPosts();

    grid.querySelectorAll('.' + cardsClass).forEach(card => card.remove());

    for (const post of posts) {
      const card = createCard(post);
      grid.appendChild(card);
      fillMedia(card, post, currentVersion);
    }
  }

  refresh();
  window.addEventListener('storage', e => {
    if (!e.key || e.key === KEY) refresh();
  });
  window.addEventListener('gruplace:news-changed', refresh);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  setInterval(refresh, 30000);
})();