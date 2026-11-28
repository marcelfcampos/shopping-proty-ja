
        // ============================================================
        // 1. FUNCIONALIDADE DE BUSCA DINÂMICA POR LOJAS
        // ============================================================

        const searchInput =
            document.getElementById('search-input');

        const storeCards =
            document.querySelectorAll('.store-card');

        searchInput.addEventListener('input', (e) => {

            const term =
                e.target.value.toLowerCase().trim();

            storeCards.forEach(card => {

                const storeName =
                    card.querySelector('h3')
                        .textContent
                        .toLowerCase();

                const storeCategory =
                    card.querySelector('p')
                        .textContent
                        .toLowerCase();

                if (
                    storeName.includes(term) ||
                    storeCategory.includes(term)
                ) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        });


        // ============================================================
        // 2. INTERATIVIDADE DOS BOTÕES DE CATEGORIA
        // ============================================================

        const categoryBtns =
            document.querySelectorAll('.category-btn');

        categoryBtns.forEach(btn => {

            btn.addEventListener('click', () => {

                categoryBtns.forEach(b => {

                    b.querySelector('.category-icon')
                        .classList
                        .remove('category-icon--selected');

                });

                btn.querySelector('.category-icon')
                    .classList
                    .add('category-icon--selected');

                const categoria = btn.dataset.category;

                if (categoria === 'todas') {
                    searchInput.value = '';
                } else {
                    searchInput.value =
                        btn.querySelector('span').textContent;
                }

                searchInput.dispatchEvent(
                    new Event('input')
                );
            });
        });


        // ============================================================
        // 3. CLIQUE NOS CARDS DE LOJAS EM DESTAQUE
        // ============================================================

        storeCards.forEach(card => {

            card.addEventListener('click', () => {

                const storeName =
                    card.querySelector('h3').textContent;

                const destino = card.dataset.href ||
                    (card.dataset.store ? `7-pagina-da-loja-${card.dataset.store}.html` : null);

                if (destino) {
                    window.location.href = destino;
                }
            });
        });


// ============================================================
// 4. ACESSIBILIDADE DOS CARDS (cursor, foco e teclado)
// ============================================================
storeCards.forEach(card => {
    if (!card.dataset.store && !card.dataset.href) return;
    card.style.cursor = 'pointer';
    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            card.click();
        }
    });
});
