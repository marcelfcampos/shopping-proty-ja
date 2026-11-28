const Fav = window.GruplaceFavorites;
        const dadosDoCard = (card) => {
            const txt = (sel) => {
                const el = card.querySelector(sel);
                return el ? el.textContent.trim() : '';
            };
            const imgEl = card.querySelector('.product-image');
            const marca = txt('.product-brand');
            const titulo = txt('.product-title');
            return {
                id: Fav.criarId(marca, titulo),
                marca: marca,
                titulo: titulo,
                preco: txt('.product-price'),
                desconto: txt('.product-discount'),
                img: imgEl ? (imgEl.getAttribute('src') || '') : '',
                alt: imgEl ? imgEl.alt : titulo
            };
        };
        const coracoes = [];
        document.querySelectorAll('article button[aria-label="Favoritar"]').forEach(btn => {
            const card = btn.closest('article');
            const svg = btn.querySelector('svg');
            if (!card || !svg) return;
            const dados = dadosDoCard(card);
            const aplicar = (ativo) => {
                svg.classList.toggle('favorite-icon-filled', ativo);
                svg.classList.toggle('favorite-icon-empty', !ativo);
                btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
            };
            aplicar(Fav.has(dados.id));
            coracoes.push(() => aplicar(Fav.has(dados.id)));
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                aplicar(Fav.toggle(dados));
            });
        });
        Fav.onChange(() => coracoes.forEach(atualizar => atualizar()));

        /* ============================================================
           3. ABAS DE FILTRO DO FEED
           ============================================================ */

        const filterTabs = document.querySelectorAll('.filter-tabs .tab-button');
        const filterButton = document.querySelector('.filter-tabs .tab-button-icon');
        const feedGrid = document.querySelector('.product-grid');

        if (filterButton) {
            filterButton.addEventListener('click', () => {
                window.location.href = '4-filtro-do-feed-aberto.html';
            });
        }

        if (feedGrid && filterTabs.length) {
            let activeFeedFilter = 'all';

            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'feed-filter-empty';
            emptyMessage.textContent = 'Nenhum conteúdo disponível nesta categoria.';
            emptyMessage.hidden = true;
            emptyMessage.style.cssText = 'grid-column: 1 / -1; text-align: center; padding: 32px 16px; color: #777; font-size: 14px;';
            feedGrid.appendChild(emptyMessage);

            function applyFeedFilter() {
                const cards = feedGrid.querySelectorAll(':scope > .product-card');
                let visibleCount = 0;

                cards.forEach(card => {
                    let show = false;

                    if (activeFeedFilter === 'all') {
                        show = true;
                    } else if (activeFeedFilter === 'news') {
                        show = card.classList.contains('feed-publication-card');
                    } else if (activeFeedFilter === 'offers') {
                        show = card.classList.contains('product-card-dinamico');
                    } else if (activeFeedFilter === 'coupons') {
                        show = card.classList.contains('coupon-card') ||
                            card.dataset.type === 'coupon' ||
                            card.hasAttribute('data-coupon-id');
                    }

                    card.hidden = !show;
                    if (show) visibleCount++;
                });

                emptyMessage.hidden = visibleCount > 0;
            }

            const filterTypes = ['all', 'news', 'offers', 'coupons'];

            filterTabs.forEach((tab, index) => {
                if (tab === filterButton || index > 3) return;

                tab.addEventListener('click', () => {
                    activeFeedFilter = filterTypes[index];

                    filterTabs.forEach(item => {
                        item.classList.remove('tab-button-active');
                        item.setAttribute('aria-pressed', 'false');
                    });

                    tab.classList.add('tab-button-active');
                    tab.setAttribute('aria-pressed', 'true');

                    applyFeedFilter();
                });
            });

            const feedObserver = new MutationObserver(() => {
                applyFeedFilter();
            });

            feedObserver.observe(feedGrid, { childList: true });

            applyFeedFilter();
        }

        /* ============================================================
           4. AMPLIAR IMAGEM DO PRODUTO — POPUP
           ============================================================ */

        const popupImagem = document.createElement('div');
        popupImagem.id = 'gruplace-image-popup';
        popupImagem.innerHTML = `
            <button type="button" class="gruplace-image-popup-close" aria-label="Fechar">&times;</button>
            <img src="" alt="">
        `;

        const botaoFecharPopup = popupImagem.querySelector('.gruplace-image-popup-close');
        Object.assign(botaoFecharPopup.style, {
            position: 'absolute',
            top: '20px',
            right: '24px',
            width: '44px',
            height: '44px',
            border: '1px solid rgba(255,255,255,0.5)',
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.55)',
            color: '#ffffff',
            fontSize: '32px',
            lineHeight: '1',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: '1'
        });
        Object.assign(popupImagem.style, {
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

        const imagemPopup = popupImagem.querySelector('img');
        Object.assign(imagemPopup.style, {
            maxWidth: '95%',
            maxHeight: '90vh',
            objectFit: 'contain',
            borderRadius: '8px',
            cursor: 'default'
        });

        const fecharPopup = () => {
            popupImagem.style.display = 'none';
            imagemPopup.src = '';
        };

        popupImagem.querySelector('.gruplace-image-popup-close').addEventListener('click', fecharPopup);
        popupImagem.addEventListener('click', (e) => {
            if (e.target === popupImagem) fecharPopup();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') fecharPopup();
        });

        document.body.appendChild(popupImagem);

        document.addEventListener('click', (e) => {
            const alvo = e.target;
            const wrapper = alvo instanceof Element
                ? alvo.closest('.product-image-wrapper')
                : null;

            if (!wrapper) return;

            e.preventDefault();
            e.stopPropagation();

            const img = wrapper.querySelector('img');
            if (!img) return;

            imagemPopup.src = img.currentSrc || img.src;
            imagemPopup.alt = img.alt || 'Imagem ampliada do produto';
            popupImagem.style.display = 'flex';
        });

        /* ============================================================
           5. VER NA LOJA E SEGUIR — abre a página da marca do card
           ============================================================ */
        const LOJAS = {
            nike:    '7-pagina-da-loja-nike.html',
            sephora: '7-pagina-da-loja-sephora.html',
            zara:    '7-pagina-da-loja-zara.html',
            adidas:  '7-pagina-da-loja-adidas.html',
            renner:  '7-pagina-da-loja-renner.html',
            natura:  '7-pagina-da-loja-natura.html',
        madero:  '7-pagina-da-loja-madero.html'
        };
        document.querySelectorAll('.view-store-button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const card = btn.closest('article');
                const marcaEl = card && card.querySelector('.product-brand');
                const marca = marcaEl ? marcaEl.textContent.trim().toLowerCase() : '';
                if (LOJAS[marca]) {
                    window.location.href = LOJAS[marca];
                }
            });
        });

        /* ============================================================
           6. SEGUIR LOJA — alterna "+ Seguir" / "Seguindo" e persiste
           ============================================================ */
        (function () {
            const Follow = window.GruplaceFollow;
            if (!Follow) return;
            const atualizadores = [];
            document.querySelectorAll('.product-card .follow-button').forEach(btn => {
                const card = btn.closest('.product-card');
                const marcaEl = card && card.querySelector('.product-brand');
                if (!marcaEl) return;
                const nome = marcaEl.textContent.trim();
                const id = Follow.criarId(nome);
                const aplicar = () => {
                    const ativo = Follow.has(id);
                    btn.textContent = ativo ? 'Seguindo' : '+ Seguir';
                    btn.classList.toggle('follow-button-active', ativo);
                    btn.setAttribute('aria-pressed', ativo ? 'true' : 'false');
                };
                atualizadores.push(aplicar);
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    Follow.toggle({ id: id, nome: nome });
                    atualizadores.forEach(fn => fn());
                });
            });
            atualizadores.forEach(fn => fn());
            Follow.onChange(() => atualizadores.forEach(fn => fn()));
        })();

/* ============================================================
   7. OFERTAS DINÂMICAS DO PAINEL DO LOJISTA
   ============================================================ */
(function () {
    const KEY = 'gruplace:lojista:ofertas';
    const grid = document.querySelector('.product-grid');
    if (!grid) return;

    const Fav = window.GruplaceFavorites;
    const Follow = window.GruplaceFollow;
    const urls = new Map();
    const cardsClass = 'product-card-dinamico';

    function lerOfertas() {
        try {
            return JSON.parse(localStorage.getItem(KEY) || '[]');
        } catch {
            return [];
        }
    }

    function slug(s) {
        return String(s || '').normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function dataValida(o) {
        const agora = new Date();
        return o.feed === true &&
            !o.archived &&
            new Date(o.start) <= agora &&
            new Date(o.end) >= agora;
    }

    async function imagemDaOferta(o) {
        const capa = o.cover || {};
        if (capa.url) return capa.url;

        const id = capa.id || capa.imgId;
        if (!id) return '';

        if (urls.has(id)) return urls.get(id);

        try {
            const db = await new Promise((resolve, reject) => {
                const req = indexedDB.open('gruplace-lojista');
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });

            const registro = await new Promise((resolve, reject) => {
                const req = db.transaction('images', 'readonly')
                    .objectStore('images').get(id);
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });

            db.close();

            if (!registro?.blob) return '';

            const url = URL.createObjectURL(registro.blob);
            urls.set(id, url);
            return url;
        } catch (erro) {
            console.error('Erro ao carregar imagem da oferta:', erro);
            return '';
        }
    }

    function criarCard(o, imagem) {
        const loja = o.storeName || 'Loja';
        const titulo = o.title || 'Oferta especial';
        const card = document.createElement('article');
        card.className = 'product-card ' + cardsClass;
        card.dataset.offerId = o.id;

        const favorito = document.createElement('button');
        favorito.className = 'favorite-button';
        favorito.type = 'button';
        favorito.setAttribute('aria-label', 'Favoritar');
        favorito.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" class="favorite-icon" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path></svg>';

        const conteudo = document.createElement('div');
        const imagemBox = document.createElement('div');
        imagemBox.className = 'product-image-wrapper';

        if (imagem) {
            const img = document.createElement('img');
            img.src = imagem;
            img.alt = titulo;
            img.loading = 'lazy';
            img.className = 'product-image';
            imagemBox.appendChild(img);
        }

        const etiqueta = document.createElement('span');
        etiqueta.className = 'product-promo-tag';
        etiqueta.textContent = 'OFERTA';
        imagemBox.appendChild(etiqueta);
        conteudo.appendChild(imagemBox);

        const cabecalho = document.createElement('div');
        cabecalho.className = 'product-header-row';

        const marca = document.createElement('span');
        marca.className = 'product-brand truncate-text';
        marca.textContent = loja;

        const seguir = document.createElement('button');
        seguir.className = 'follow-button';
        seguir.type = 'button';
        seguir.textContent = '+ Seguir';

        if (Follow) {
            const followId = Follow.criarId(loja);
            const atualizar = () => {
                const ativo = Follow.has(followId);
                seguir.textContent = ativo ? 'Seguindo' : '+ Seguir';
                seguir.classList.toggle('follow-button-active', ativo);
                seguir.setAttribute('aria-pressed', String(ativo));
            };
            atualizar();
            seguir.addEventListener('click', e => {
                e.stopPropagation();
                Follow.toggle({ id: followId, nome: loja });
                atualizar();
            });
            Follow.onChange(atualizar);
        }

        cabecalho.append(marca, seguir);
        conteudo.appendChild(cabecalho);

        const nome = document.createElement('h4');
        nome.className = 'product-title';
        nome.textContent = titulo;
        conteudo.appendChild(nome);

        if (o.description) {
            const descricao = document.createElement('p');
            descricao.className = 'product-card-desc';
            descricao.textContent = o.description;
            conteudo.appendChild(descricao);
        }

        const preco = document.createElement('div');
        preco.className = 'product-price-wrapper';

        if (o.promo) {
            const atual = document.createElement('span');
            atual.className = 'product-price';
            atual.textContent = Number(o.promo).toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            });
            preco.appendChild(atual);
        }

        if (o.original) {
            const anterior = document.createElement('s');
            anterior.className = 'product-price-old';
            anterior.textContent = Number(o.original).toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            });
            preco.appendChild(anterior);
        }

        if (o.pct) {
            const desconto = document.createElement('span');
            desconto.className = 'product-discount';
            desconto.textContent = Math.round(Number(o.pct)) + '% OFF';
            preco.appendChild(desconto);
        }

        conteudo.appendChild(preco);
        card.append(favorito, conteudo);

        const link = document.createElement('a');
        link.className = 'view-store-button';

        const textoLink = document.createTextNode('Ver na loja');
        const iconeLink = document.createElementNS(
            'http://www.w3.org/2000/svg',
            'svg'
        );

        iconeLink.setAttribute('class', 'store-link-icon');
        iconeLink.setAttribute('viewBox', '0 0 24 24');
        iconeLink.setAttribute('fill', 'none');
        iconeLink.setAttribute('stroke', 'currentColor');
        iconeLink.setAttribute('stroke-width', '2');
        iconeLink.setAttribute('stroke-linecap', 'round');
        iconeLink.setAttribute('stroke-linejoin', 'round');
        iconeLink.setAttribute('aria-hidden', 'true');

        const caminho1 = document.createElementNS(
            'http://www.w3.org/2000/svg', 'path'
        );
        caminho1.setAttribute('d', 'M7 17 17 7');

        const caminho2 = document.createElementNS(
            'http://www.w3.org/2000/svg', 'path'
        );
        caminho2.setAttribute('d', 'M7 7h10v10');

        iconeLink.append(caminho1, caminho2);
        link.append(textoLink, iconeLink);

        link.href = o.storeId === 'loja-zara'
            ? '7-pagina-da-loja-zara.html#ofertas'
            : '#';
        card.appendChild(link);

        if (Fav) {
            const id = Fav.criarId(loja, titulo);
            const atualizarFavorito = () => {
                const ativo = Fav.has(id);
                favorito.setAttribute('aria-pressed', String(ativo));
                favorito.querySelector('svg').classList.toggle(
                    'favorite-icon-filled', ativo
                );
            };
            atualizarFavorito();
            favorito.addEventListener('click', e => {
                e.stopPropagation();
                Fav.toggle({
                    id,
                    marca: loja,
                    titulo,
                    descricao: o.description || '',
                    img: o.cover?.url && !o.cover.url.startsWith('blob:')
                        ? o.cover.url
                        : '',
                    imgId: o.cover?.kind === 'product'
                        ? (o.cover.imgId || '')
                        : (o.cover?.id || o.cover?.imgId || ''),
                    preco: o.promo || '',
                    precoOriginal: o.original || '',
                    desconto: o.pct ? Math.round(Number(o.pct)) + '% OFF' : '',
                });
                atualizarFavorito();
            });
            Fav.onChange(atualizarFavorito);
        }

        return card;
    }

    async function atualizarFeed() {
        const ofertas = lerOfertas().filter(dataValida);
        const existentes = new Set(
            [...grid.querySelectorAll('.' + cardsClass)]
                .map(card => card.dataset.offerId)
        );

        for (const o of ofertas) {
            if (existentes.has(o.id)) continue;
            const imagem = await imagemDaOferta(o);
            grid.appendChild(criarCard(o, imagem));
        }

        const idsValidos = new Set(ofertas.map(o => o.id));
        grid.querySelectorAll('.' + cardsClass).forEach(card => {
            if (!idsValidos.has(card.dataset.offerId)) card.remove();
        });

        // ZARA sempre no início, preservando a ordem de inserção.
        const cards = [...grid.children].filter(card =>
            card.classList.contains('product-card')
        );

        const ehZara = card =>
            (card.querySelector('.product-brand')?.textContent || '')
                .trim().toLowerCase() === 'zara';

        const zara = cards.filter(ehZara);
        const outrasLojas = cards.filter(card => !ehZara(card));

        [...zara, ...outrasLojas].forEach(card => {
            grid.appendChild(card);
        });
    }

    atualizarFeed()
        .catch(erro => console.error("Erro ao inicializar o feed:", erro))
        .finally(() => { grid.style.visibility = "visible"; });
    window.addEventListener('storage', e => {
        if (e.key === KEY) atualizarFeed();
    });
})();


/* INTEGRAÇÃO DE NOVIDADES DA ZARA DESATIVADA */
