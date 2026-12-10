// ==========================================
// CLOWN SHOP - SHOP OF CLOWN
// ==========================================

(() => {
    "use strict";

    const $ = id => document.getElementById(id);
    const STORAGE_KEY = "clownShopData";

    const cosmetics = [
        ["aura", "Aura"],
        ["deep", "Deep"],
        ["rainbow", "For Every Clown"],
        ["clowny", "Clowny"],
        ["groovy", "Groovy"],
        ["thunder", "Thunder"],
        ["triggerfish", "Triggerfish"]
    ];

    let data = {
        cents: 0,
        owned: [],
        equipped: "",
        completedLessons: []
    };

    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "{}"
        );

        data = { ...data, ...saved };
    } catch (error) {
        console.warn("Could not load shop data:", error);
    }

    let inventory = null;

    function save() {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(data)
        );
    }

    function formatMoney(value) {
        return "€" + value.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function updateBalance() {
        $("clown-money-value").textContent =
            formatMoney(data.cents / 100);
    }

    function animateMoney() {
        if (document.hidden) return;
        if (window.clownSettings?.batterySaver) return;

        const target = $("clown-money-icon")
            .getBoundingClientRect();

        const x = innerWidth * (0.3 + Math.random() * 0.4);
        const y = innerHeight * (0.3 + Math.random() * 0.4);

        const coin = document.createElement("img");

        coin.src = "case/money.avif";
        coin.className = "clown-flying-money";
        coin.style.left = x + "px";
        coin.style.top = y + "px";

        document.body.appendChild(coin);

        const dx = target.left + target.width / 2 - x;
        const dy = target.top + target.height / 2 - y;

        const animation = coin.animate([
            {
                opacity: 0,
                transform: "translate(-50%, -50%) scale(0.5)"
            },
            {
                opacity: 1,
                transform: "translate(-50%, -50%) scale(1)",
                offset: 0.25
            },
            {
                opacity: 1,
                transform: `translate(${dx * 0.5}px, ${dy * 0.5}px) scale(0.8)`,
                offset: 0.65
            },
            {
                opacity: 0,
                transform: `translate(${dx}px, ${dy}px) scale(0.2)`
            }
        ], {
            duration: 950,
            easing: "ease-in-out"
        });

        animation.onfinish = () => coin.remove();
        animation.oncancel = () => coin.remove();
    }

    function earn(amount) {
        const cents = Math.round(amount * 100);

        if (!Number.isFinite(cents) || cents <= 0) {
            return false;
        }

        data.cents += cents;

        try {
            save();
        } catch (error) {
            data.cents -= cents;
            return false;
        }

        updateBalance();
        animateMoney();
        return true;
    }

    function spend(amount) {
        const cents = Math.round(amount * 100);

        if (!Number.isFinite(cents) || cents <= 0) {
            return false;
        }

        if (data.cents < cents) {
            alert("You do not have enough euros!");
            return false;
        }

        data.cents -= cents;

        try {
            save();
        } catch (error) {
            data.cents += cents;
            return false;
        }

        updateBalance();
        return true;
    }

    function applyNametag(element, effect) {
        if (!element) return;

        const name = element.textContent;

        element.classList.add("clown-nametag");

        for (const [id] of cosmetics) {
            element.classList.remove("nametag-" + id);
        }

        element.textContent = name;

        if (!cosmetics.some(([id]) => id === effect)) {
            return;
        }

        element.style.color = "";
        element.classList.add("nametag-" + effect);

        if (effect === "clowny") {
            element.replaceChildren();

            Array.from(name).forEach((letter, index) => {
                const span = document.createElement("span");

                span.textContent = letter;
                span.className = index % 2 === 0
                    ? "clowny-orange"
                    : "clowny-white";

                element.appendChild(span);
            });
        }
    }

    function renderCosmetics() {
        const grid = $("clown-shop-cosmetics");
        grid.replaceChildren();

        for (const [id, name] of cosmetics) {
            const card = document.createElement("div");
            card.className = "clown-shop-item";

            const preview = document.createElement("div");
            preview.className = "clown-shop-preview";

            const example = document.createElement("span");
            example.textContent = "Clown Gamer";

            applyNametag(example, id);
            preview.appendChild(example);

            const title = document.createElement("strong");
            title.textContent = name;

            const button = document.createElement("button");

            const owned = data.owned.includes(id);
            const equipped = data.equipped === id;

            button.textContent = equipped
                ? "Unequip"
                : owned
                    ? "Equip"
                    : "Buy — €500";

            button.onclick = () => {
                if (equipped) {
                    data.equipped = "";
                } else if (owned) {
                    data.equipped = id;
                } else {
                    if (!confirm(`Buy ${name} for €500?`)) return;
                    if (!spend(500)) return;

                    data.owned.push(id);
                    data.equipped = id;
                }

                save();
                renderCosmetics();
            };

            card.append(preview, title, button);
            grid.appendChild(card);
        }
    }

    function renderClowns() {
        const grid = $("clown-shop-clowns");
        grid.replaceChildren();

        if (!inventory) {
            inventory = window.clownCaseShop.generateStock();
        }

        for (const clown of inventory) {
            const card = document.createElement("div");

            card.className = "clown-shop-item";
            card.style.setProperty("--shop-color", clown.color);

            const preview = document.createElement("div");
            preview.className = "clown-shop-preview";

            const image = document.createElement("img");
            image.src = clown.image;
            image.alt = clown.name;
            image.loading = "lazy";

            preview.appendChild(image);

            const name = document.createElement("strong");
            name.textContent = clown.name;

            const condition = document.createElement("small");
            condition.textContent = clown.condition;

            const price = Math.max(
                15,
                Math.round(clown.value * 120) / 100
            );

            const button = document.createElement("button");

            button.textContent = clown.sold
                ? "Sold Out"
                : "Buy — " + formatMoney(price);

            button.disabled = !!clown.sold;

            button.onclick = () => {
                if (clown.sold) return;

                if (!confirm(
                    `Buy ${clown.name} for ${formatMoney(price)}?`
                )) return;

                if (!spend(price)) return;

                if (!window.clownCaseShop.addToCollection(clown)) {
                    earn(price);
                    return;
                }

                clown.sold = true;
                renderClowns();
            };

            card.append(preview, name, condition, button);
            grid.appendChild(card);
        }
    }

    function openShop() {
        $("home-screen").hidden = true;
        $("clown-shop-screen").hidden = false;

        renderCosmetics();
        renderClowns();
    }

    function closeShop() {
        $("clown-shop-screen").hidden = true;
        $("home-screen").hidden = false;

        // Remove previews so their animations stop.
        $("clown-shop-cosmetics").replaceChildren();
        $("clown-shop-clowns").replaceChildren();
    }

    window.clownShop = {
        earn,
        spend,
        applyNametag,

        getEquipped() {
            return data.equipped;
        },

        completeLesson(level) {
            if (data.completedLessons.includes(level)) return;

            data.completedLessons.push(level);

            if (!earn(10)) {
                data.completedLessons.pop();
            }
        }
    };

    $("clown-shop-button").onclick = openShop;
    $("clown-shop-back").onclick = closeShop;

    updateBalance();

})();