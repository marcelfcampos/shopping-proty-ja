/* =========================================================
   0. RENDERIZA OS FAVORITOS SALVOS (mesmo molde de card da tela)
   ========================================================= */
(function () {
    const Fav = window.GruplaceFavorites;
    const grid = document.getElementById('products-grid-container');
    if (!Fav || !grid) return;


    // Cache compartilhado das imagens dos favoritos.
    const imagensFavoritasCache = new Map();

    let imagensFavoritasPromise = Promise.resolve();
    let bancoImagensPromise = null;

    function obterBancoImagens() {
        if (!bancoImagensPromise) {
            bancoImagensPromise = new Promise((resolve, reject) => {
                const req = indexedDB.open('gruplace-lojista');

                req.onsuccess = () => {
                    const db = req.result;
                    db.onversionchange = () => {
                        db.close();
                        bancoImagensPromise = null;
                    };
                    resolve(db);
                };

                req.onerror = () => {
                    bancoImagensPromise = null;
                    reject(req.error);
                };
            });
        }

        return bancoImagensPromise;
    }

    function prepararImagensFavoritos(favoritos) {
        const ids = [...new Set(
            favoritos
                .map(item => item.imgId)
                .filter(id => id && !imagensFavoritasCache.has(id))
        )];

        if (!ids.length) return Promise.resolve();

        return obterBancoImagens().then(db => {
            if (!db.objectStoreNames.contains('images')) {
                throw new Error('Armazenamento de imagens não encontrado.');
            }

            return new Promise((resolve, reject) => {
                const tx = db.transaction('images', 'readonly');
                const store = tx.objectStore('images');

                ids.forEach(id => {
                    const busca = store.get(id);

                    busca.onsuccess = () => {
                        const registro = busca.result;

                        if (registro?.blob && !imagensFavoritasCache.has(id)) {
                            imagensFavoritasCache.set(
                                id,
                                URL.createObjectURL(registro.blob)
                            );
                        }
                    };
                });

                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(
                    tx.error || new Error('Consulta de imagens interrompida.')
                );
            });
        });
    }

    function formatarPreco(valor) {
        if (valor === '' || valor == null) return '';

        const bruto = String(valor).trim().replace(/[^\d,.-]/g, '');
        const normalizado = bruto.includes(',')
            ? bruto.replace(/\./g, '').replace(',', '.')
            : bruto;

        const numero = Number(normalizado);

        return Number.isFinite(numero)
            ? numero.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
              })
            : '';
    }

    const PRECOS_DEMONSTRACAO = {
        'Tênis Air Force 1': {
            preco: 799.90, original: 999.88, desconto: '20% OFF'
        },
        'Kit skincare': {
            preco: 249.90, original: 294.00, desconto: '15% OFF'
        },
        'Conjunto Manga Longa': {
            preco: 135.00, original: 169.00, desconto: '20% OFF'
        },
        'Ultraboost Light': {
            preco: 899.90, original: 1199.87, desconto: '25% OFF'
        },
        'Camiseta algodão pima': {
            preco: 89.90, original: 128.43, desconto: '30% OFF'
        },
        'Perfume Essencial': {
            preco: 179.90, original: 204.43, desconto: '12% OFF'
        }
    };

    const DESCRICOES_DEMONSTRACAO = {
        'Tênis Air Force 1': 'Clássico de cano baixo com amortecimento Air para o dia a dia.',
        'Kit skincare': 'Seleção de itens para a rotina diária de cuidados com a pele.',
        'Conjunto Manga Longa': 'Renove seu visual com este lindo conjunto amarelo! Uma combinação de estilo, conforto e elegância para diversas ocasiões.',
        'Ultraboost Light': 'Tênis de corrida leve com amortecimento Boost.',
        'Camiseta algodão pima': 'Camiseta básica em algodão pima, macia e confortável.',
        'Perfume Essencial': 'Fragrância da linha Essencial para usar no dia a dia.'
    };

    function criarCard(item) {
        const card = document.createElement('article');
        card.className = 'product-card';
        card.dataset.id = item.id;
        card.dataset.category = item.categoria || 'moda';
        card.dataset.name = ((item.titulo || '') + ' ' + (item.marca || '')).toLowerCase();
        card.innerHTML = `
          <button type="button" class="favorite-toggle-button favorite-button" aria-label="Favorito">
            <svg class="favorite-toggle-icon favorite-icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.8 8.6c0 5.5-8.8 10.4-8.8 10.4S3.2 14.1 3.2 8.6A4.6 4.6 0 0 1 12 6.3a4.6 4.6 0 0 1 8.8 2.3Z"></path>
            </svg>
          </button>
          <div class="product-card-body">
            <div class="product-image-wrapper">
              <img class="product-image" alt="" loading="lazy">
            </div>
            <div class="product-header-row product-brand-row">
              <span class="product-brand truncate-text"></span>
              <button type="button" class="store-follow-button follow-button">Seguir</button>
            </div>
            <h4 class="product-title"></h4>
            <p class="product-card-desc"></p>
            <div class="product-price-wrapper">
              <span class="product-price"></span>
              <s class="product-price-old"></s>
              <span class="product-discount"></span>
            </div>
          </div>
          <button type="button" class="store-link-button view-store-button">
            Ver na loja
            <svg class="store-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M7 17 17 7"></path>
              <path d="M7 7h10v10"></path>
            </svg>
          </button>`;
        const img = card.querySelector('.product-image');
        img.style.visibility = 'hidden';

        img.addEventListener('load', () => {
            img.style.visibility = 'visible';
        });

        img.addEventListener('error', () => {
            img.style.visibility = 'hidden';
        });

        img.alt = item.alt || item.titulo || '';
        function usarImagemAlternativa() {
            if (item.img && !item.img.startsWith('blob:')) {
                img.src = item.img;
            }
        }

        if (item.img && !item.img.startsWith('blob:')) {
            img.src = item.img;
        } else if (item.imgId) {
            const cacheUrl = imagensFavoritasCache.get(item.imgId);

            if (cacheUrl) {
                img.src = cacheUrl;
            } else {
                imagensFavoritasPromise
                    .then(() => {
                        const url = imagensFavoritasCache.get(item.imgId);

                        if (url) {
                            img.src = url;
                        } else {
                            usarImagemAlternativa();
                        }
                    })
                    .catch(usarImagemAlternativa);
            }

        } else {
            usarImagemAlternativa();
        }

        img.alt = item.alt || item.titulo || '';
        card.querySelector('.product-brand').textContent = item.marca || '';
        card.querySelector('.product-title').textContent = item.titulo || '';
        const descricao = card.querySelector('.product-card-desc');
        descricao.textContent = item.descricao ||
            DESCRICOES_DEMONSTRACAO[item.titulo] || '';

        const demonstrativo = PRECOS_DEMONSTRACAO[item.titulo] || {};

        const precoAtual = item.preco !== '' && item.preco != null
            ? item.preco : demonstrativo.preco;

        const precoOriginal = item.precoOriginal !== '' && item.precoOriginal != null
            ? item.precoOriginal : demonstrativo.original;

        card.querySelector('.product-price').textContent = formatarPreco(precoAtual);

        const original = card.querySelector('.product-price-old');
        const precoOriginalFormatado = formatarPreco(precoOriginal);
        if (precoOriginalFormatado) {
            original.textContent = precoOriginalFormatado;
        } else {
            original.remove();
        }

        const desc = card.querySelector('.product-discount');
        const desconto = item.desconto || demonstrativo.desconto;
        if (desconto) desc.textContent = desconto; else desc.remove();
        return card;
    }

    grid.style.visibility = 'hidden';
    grid.innerHTML = '';

    const favoritos = Fav.getAll();

    // ZARA sempre no início, preservando a ordem de cadastro.
    favoritos.sort((a, b) => {
        const aZara = (a.marca || '').trim().toLowerCase() === 'zara';
        const bZara = (b.marca || '').trim().toLowerCase() === 'zara';
        return Number(bZara) - Number(aZara);
    });

    imagensFavoritasPromise = prepararImagensFavoritos(favoritos)
        .catch(erro => {
            console.error('Erro ao preparar imagens dos favoritos:', erro);
        });

    favoritos.forEach(item => grid.appendChild(criarCard(item)));

    imagensFavoritasPromise.then(() => {
        const imagens = [...grid.querySelectorAll('.product-image')]
            .filter(img => img.getAttribute('src'));

        return Promise.all(
            imagens.map(img => img.decode().catch(() => {}))
        );
    }).then(() => {
        grid.style.visibility = 'visible';
    });

    Fav.onChange(() => window.location.reload());
})();


    /* =========================================================
       1. FILTRO POR CATEGORIA
       ========================================================= */
    const categoryFilterButtons = document.querySelectorAll('.category-filter-button');
    const productCards = document.querySelectorAll('.product-card');

    function setActiveCategoryButton(activeButton) {
      categoryFilterButtons.forEach((button) => {
        const isActive = button === activeButton;
        button.classList.toggle('category-filter-button--active', isActive);
        button.classList.toggle('category-filter-button--inactive', !isActive);
      });
    }

    function filterProductsByCategory(category) {
      productCards.forEach((productCard) => {
        const productCategory = productCard.dataset.category;
        const shouldDisplay = category === 'todos' || productCategory === category;
        productCard.style.display = shouldDisplay ? 'flex' : 'none';
      });
    }

    categoryFilterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const selectedCategory = button.dataset.category;
        setActiveCategoryButton(button);
        filterProductsByCategory(selectedCategory);
      });
    });

    /* =========================================================
       2. BUSCA
       ========================================================= */
    const favoritesSearchInput = document.getElementById('favorites-search-input');

    function filterProductsBySearch(searchTerm) {
      productCards.forEach((productCard) => {
        const productName = productCard.dataset.name || '';
        const matchesSearch = productName.toLowerCase().includes(searchTerm);
        productCard.style.display = matchesSearch ? 'flex' : 'none';
      });
    }

    if (favoritesSearchInput) {
      favoritesSearchInput.addEventListener('input', (event) => {
        const searchTerm = event.target.value.toLowerCase().trim();
        filterProductsBySearch(searchTerm);
      });
    }

    /* =========================================================
       3. REMOÇÃO DOS FAVORITOS
       ========================================================= */
    const favoriteToggleButtons = document.querySelectorAll('.favorite-toggle-button');

    favoriteToggleButtons.forEach((favoriteButton) => {
      favoriteButton.addEventListener('click', () => {
        const productCard = favoriteButton.closest('.product-card');
        if (!productCard) {
          return;
        }

        if (window.GruplaceFavorites && productCard.dataset.id) {
          window.GruplaceFavorites.remove(productCard.dataset.id);
        }
        productCard.classList.add('product-card--removing');
        window.setTimeout(() => {
          productCard.remove();
        }, 300);
      });
    });

  

/* =========================================================
   VER NA LOJA — abre a página da loja do card
   ========================================================= */
(function () {
  const DESTINOS_LOJA = {
    'zara': '7-pagina-da-loja-zara.html',
    'nike': '7-pagina-da-loja-nike.html',
    'sephora': '7-pagina-da-loja-sephora.html',
    'renner': '7-pagina-da-loja-renner.html',
    'c-a': '7-pagina-da-loja-cea.html',
    'cea': '7-pagina-da-loja-cea.html',
    'apple': '7-pagina-da-loja-apple.html',
    'adidas': '7-pagina-da-loja-adidas.html',
    'natura': '7-pagina-da-loja-natura.html',
    'madero': '7-pagina-da-loja-madero.html'
  };
  const grid = document.getElementById('products-grid-container');
  if (!grid) return;

  function slug(texto) {
    return String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  grid.querySelectorAll('.store-link-button').forEach(btn => { btn.style.cursor = 'pointer'; });

  grid.addEventListener('click', (event) => {
    const botao = event.target.closest('.store-link-button');
    if (!botao) return;
    const card = botao.closest('.product-card');
    const marcaEl = card && card.querySelector('.product-brand');
    const destino = marcaEl ? DESTINOS_LOJA[slug(marcaEl.textContent)] : null;
    if (destino) {
      window.location.href = destino;
    }
  });
})();

/* =========================================================
   SEGUIR LOJA NA TELA 9 — usa o estado compartilhado (GruplaceFollow)
   ========================================================= */
(function () {
  const Follow = window.GruplaceFollow;
  const grid = document.getElementById('products-grid-container');
  if (!Follow || !grid) return;

  function dadosDoCard(botao) {
    const card = botao.closest('.product-card');
    const marcaEl = card && card.querySelector('.product-brand');
    if (!marcaEl) return null;
    const nome = marcaEl.textContent.trim();
    return { id: Follow.criarId(nome), nome: nome };
  }

  function aplicar(botao) {
    const d = dadosDoCard(botao);
    if (!d) return;
    const ativo = Follow.has(d.id);
    botao.textContent = ativo ? 'Seguindo' : 'Seguir';
    botao.setAttribute('aria-pressed', ativo ? 'true' : 'false');
  }

  function aplicarTodos() {
    grid.querySelectorAll('.store-follow-button').forEach(aplicar);
  }

  grid.addEventListener('click', (event) => {
    const botao = event.target.closest('.store-follow-button');
    if (!botao) return;
    const d = dadosDoCard(botao);
    if (!d) return;
    Follow.toggle(d);
    aplicarTodos();
  });

  aplicarTodos();
  Follow.onChange(aplicarTodos);
})();


/* GRUPLACE — AMPLIAÇÃO DE IMAGENS DOS FAVORITOS */
(function () {
    const popup = document.createElement('div');
    popup.id = 'gruplace-favorites-image-popup';

    popup.innerHTML = `
        <button type="button" aria-label="Fechar">&times;</button>
        <img src="" alt="">
    `;

    Object.assign(popup.style, {
        display: 'none',
        position: 'fixed',
        inset: '0',
        zIndex: '99999',
        background: 'rgba(0,0,0,0.88)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        cursor: 'zoom-out'
    });

    const fechar = popup.querySelector('button');
    Object.assign(fechar.style, {
        position: 'absolute',
        top: '20px',
        right: '24px',
        width: '44px',
        height: '44px',
        border: '1px solid rgba(255,255,255,0.5)',
        borderRadius: '50%',
        background: 'rgba(0,0,0,0.55)',
        color: '#fff',
        fontSize: '32px',
        lineHeight: '1',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: '1'
    });

    const imagemAmpliada = popup.querySelector('img');
    Object.assign(imagemAmpliada.style, {
        maxWidth: '95%',
        maxHeight: '90vh',
        objectFit: 'contain',
        borderRadius: '8px',
        cursor: 'default'
    });

    function fecharPopup() {
        popup.style.display = 'none';
        imagemAmpliada.src = '';
    }

    fechar.addEventListener('click', fecharPopup);

    popup.addEventListener('click', (event) => {
        if (event.target === popup) fecharPopup();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') fecharPopup();
    });

    document.body.appendChild(popup);

    // Delegação: funciona também com cards renderizados dinamicamente.
    document.addEventListener('click', (event) => {
        const alvo = event.target;
        const img = alvo instanceof Element
            ? alvo.closest('#products-grid-container .product-image-wrapper img')
            : null;

        if (!img || !img.src) return;

        event.preventDefault();
        event.stopPropagation();

        imagemAmpliada.src = img.currentSrc || img.src;
        imagemAmpliada.alt = img.alt || 'Imagem ampliada do favorito';
        popup.style.display = 'flex';
    });
})();
