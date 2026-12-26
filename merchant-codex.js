/* Clown Surviveal — Merchant Codex */

(() => {

    'use strict';

    const launch = document.getElementById(
        'merchant-codex-launch'
    );

    const openButton = document.getElementById(
        'merchant-codex-button'
    );

    const dialog = document.getElementById(
        'merchant-codex'
    );

    const closeButton = document.getElementById(
        'mc-close'
    );

    const search = document.getElementById(
        'mc-search'
    );

    const sort = document.getElementById(
        'mc-sort'
    );

    const count = document.getElementById(
        'mc-count'
    );

    const grid = document.getElementById(
        'mc-items'
    );

    const tabs = document.getElementById(
        'analytics-tabs'
    );

    if (
        !launch || !openButton || !dialog ||
        !closeButton || !search || !sort ||
        !count || !grid || !tabs
    ) return;


    // Show the Codex button only in the Surviveal tab.

    function updateCodexVisibility() {

        const selectedTab = tabs.querySelector(
            '[aria-selected="true"], .active, .ca-active, .selected'
        );

        const tabName = (
            selectedTab?.textContent || ''
        ).trim().toLowerCase();

        const isSurviveal =
            tabName.includes('surviveal') ||
            tabName.includes('survival');

        launch.hidden = !isSurviveal;

    }


    // Detect changes to the Analytics tabs.

    const tabObserver = new MutationObserver(
        updateCodexVisibility
    );

    tabObserver.observe(tabs, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
            'class',
            'aria-selected'
        ]
    });

    updateCodexVisibility();


    // Retrieve all merchant items.

    function getItems() {

        if (
            typeof window.getClownMerchantItems
            !== 'function'
        ) {
            return [];
        }

        return window.getClownMerchantItems();

    }


    // Load existing merchant artwork.

    function makeArtwork(item) {

        const wrapper = document.createElement('div');
        wrapper.className = 'mc-artwork';

        const fallback = document.createElement('span');
        fallback.className = 'mc-artwork-fallback';
        fallback.textContent = '?';

        const img = document.createElement('img');

        img.alt = item.name;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.hidden = true;

        const extensions = ['png', 'jpg', 'jpeg'];

        let attempt = 0;

        img.onload = () => {

            img.hidden = false;
            fallback.hidden = true;

        };

        img.onerror = () => {

            attempt++;

            if (attempt < extensions.length) {

                img.src =
                    `horrormusic/items/${item.id}.${extensions[attempt]}`;

            } else {

                img.onerror = null;
                img.hidden = true;
                fallback.hidden = false;

            }

        };

        wrapper.append(fallback, img);

        img.src =
            `horrormusic/items/${item.id}.png`;

        return wrapper;

    }


    // Build an individual item card.

    function makeCard(item) {

        const card = document.createElement('article');

        card.className = 'mc-item';

        const artwork = makeArtwork(item);

        const details = document.createElement('div');

        details.className = 'mc-item-details';

        const name = document.createElement('h3');

        name.textContent = item.name;


        // Immediate or equipped item.

        const type = document.createElement('span');

        type.className = item.immediate
            ? 'mc-type mc-immediate'
            : 'mc-type mc-equipped';

        if (item.immediate) {

            type.textContent = 'Immediate';

        } else {

            type.textContent =
                item.slots === 1
                    ? 'Equipped · 1 slot'
                    : `Equipped · ${item.slots} slots`;

        }


        // Item description.

        const description = document.createElement('p');

        description.className = 'mc-description';

        description.textContent = item.desc.replace(
            /\{\{coin\}\}/g,
            'Clown Coin'
        );


        // Original merchant price.

        const price = document.createElement('div');

        price.className = 'mc-price';

        const coin = document.createElement('img');

        coin.src = 'horrormusic/coin.png';
        coin.alt = 'Clown Coins';

        coin.onerror = () => coin.remove();

        const amount = document.createElement('strong');

        amount.textContent = item.cost;

        price.append(coin, amount);


        details.append(name, type, description);

        card.append(artwork, details, price);

        return card;

    }


    // Sort and filter the collection.

    function renderCodex() {

        const allItems = getItems();

        const query = search.value
            .trim()
            .toLowerCase();

        const items = allItems.filter(item => {

            return (
                item.name + ' ' + item.desc
            ).toLowerCase().includes(query);

        });


        switch (sort.value) {

            case 'newest':

                items.sort(
                    (a, b) => b.addedOrder - a.addedOrder
                );

                break;

            case 'oldest':

                items.sort(
                    (a, b) => a.addedOrder - b.addedOrder
                );

                break;

            case 'cheapest':

                items.sort(
                    (a, b) =>
                        a.cost - b.cost ||
                        b.addedOrder - a.addedOrder
                );

                break;

            case 'expensive':

                items.sort(
                    (a, b) =>
                        b.cost - a.cost ||
                        b.addedOrder - a.addedOrder
                );

                break;

            case 'alphabetical':

                items.sort(
                    (a, b) => a.name.localeCompare(b.name)
                );

                break;

        }


        count.textContent =
            `Showing ${items.length} of ${allItems.length} merchant items`;

        const fragment = document.createDocumentFragment();

        for (const item of items) {

            fragment.append(makeCard(item));

        }

        if (items.length === 0) {

            const empty = document.createElement('p');

            empty.className = 'mc-empty';

            empty.textContent = allItems.length
                ? 'No matching merchant items.'
                : 'Merchant catalogue unavailable.';

            fragment.append(empty);

        }

        grid.replaceChildren(fragment);

        grid.scrollTop = 0;

    }


    // Open the Codex.

    openButton.addEventListener('click', () => {

        search.value = '';

        sort.value = 'newest';

        renderCodex();

        if (!dialog.open) {

            dialog.showModal();

        }

        closeButton.focus();

    });


    // Close the Codex.

    closeButton.addEventListener('click', () => {

        dialog.close();

    });


    // Release the item cards when closed.

    dialog.addEventListener('close', () => {

        grid.replaceChildren();

    });


    // Search and sorting controls.

    let searchTimer;

    search.addEventListener('input', () => {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(() => {

            if (dialog.open) renderCodex();

        }, 120);

    });

    sort.addEventListener('change', renderCodex);


    // Click outside the Codex to close it.

    dialog.addEventListener('click', event => {

        if (event.target !== dialog) return;

        const rect = dialog.getBoundingClientRect();

        const outside =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;

        if (outside) dialog.close();

    });

})();