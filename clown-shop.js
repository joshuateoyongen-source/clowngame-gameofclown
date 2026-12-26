// ==========================================
// CLOWN SHOP - SHOP OF CLOWN
// ==========================================

(() => {
    "use strict";

    const $ = id => document.getElementById(id);
    const STORAGE_KEY = "clownShopData";

    const cosmetics = [
        ["aura", "Aura"],
        ["aura-purple", "Aura"],
        ["deep", "Deep"],
        ["rainbow", "For Every Clown"],
        ["clowny", "Clowny"],
        ["groovy", "Groovy"],
        ["thunder", "Thunder"],
        ["triggerfish", "Triggerfish"]
    ];

    const backgrounds = [
    {
        id: "regular",
        name: "Regular",
        image: "",
        price: 0
    },
    {
        id: "reef",
        name: "Reef",
        image: "reefpano3.jpg",
        price: 750
    },
    {
        id: "never-forget",
        name: "Never Forget",
        image: "images/maohiensis43.jpeg",
        price: 1000
    },
    {
        id: "nigripping",
        name: "A Ni-gripping Dive",
        image: "images/nigripes11.webp",
        price: 1000
    }
];

    let data = {
        cents: 0,
        owned: [],
        goldCasePurchases: [],
        equipped: "",
        completedLessons: [],
ownedBackgrounds: ["regular"],
equippedBackground: "regular"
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
        if (
    document.body.classList.contains("clown-run-active") ||
    document.body.classList.contains("christmas-surviveal")
) return;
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

const thunderTimers = new WeakMap();

function startThunder(element) {
    clearTimeout(thunderTimers.get(element));

    function schedule() {
        const delay = 1000 + Math.random() * 1700;

        const timer = setTimeout(() => {
            if (
                !element.isConnected ||
                !element.classList.contains("nametag-thunder")
            ) return;

            if (
                !document.hidden &&
                element.getClientRects().length > 0 &&
                !window.clownSettings?.batterySaver &&
                !window.clownSettings?.lowerJumpscare &&
                !matchMedia("(prefers-reduced-motion: reduce)").matches
            ) {
                const letters = Array.from(
                    element.querySelectorAll(".thunder-letter")
                );

                const count = Math.min(
                    letters.length,
                    Math.random() < 0.5 ? 1 : 2
                );

                for (let i = 0; i < count; i++) {
                    const index = Math.floor(
                        Math.random() * letters.length
                    );

                    const letter = letters.splice(index, 1)[0];

                    letter.animate([
                        { textShadow: "none" },
                        {
                            textShadow:
                                "0 0 4px yellow, 0 0 9px yellow",
                            color: "#ffff80"
                        },
                        { textShadow: "none" }
                    ], {
                        duration: 180
                    });
                }
            }

            schedule();
        }, delay);

        thunderTimers.set(element, timer);
    }

    schedule();
}


    function applyNametag(element, effect) {
        if (!element) return;
        clearTimeout(thunderTimers.get(element));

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
        if (effect === "thunder") {
    element.replaceChildren();

    Array.from(name).forEach(letter => {
        const span = document.createElement("span");
        span.textContent = letter;

        if (letter.trim()) {
            span.className = "thunder-letter";
        }

        element.appendChild(span);
    });

    startThunder(element);
}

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

function applyBackground() {
    const background = backgrounds.find(
        item => item.id === data.equippedBackground
    ) || backgrounds[0];

    document.body.classList.toggle(
        "clown-custom-background",
        background.id !== "regular"
    );

    if (background.image) {
        document.body.style.setProperty(
            "--clown-background-image",
            `url("${background.image}")`
        );

        document.getElementById(
            "background-fish-container"
        )?.replaceChildren();

    } else {
        document.body.style.removeProperty(
            "--clown-background-image"
        );
    }
}

function renderBackgrounds() {
    const grid = $("clown-shop-backgrounds");
    grid.replaceChildren();

    for (const background of backgrounds) {
        const card = document.createElement("div");
        card.className = "clown-shop-item";

        const preview = document.createElement("div");
        preview.className = "clown-background-preview";

        if (background.image) {
            preview.style.backgroundImage =
                `url("${background.image}")`;
        } else {
            preview.style.backgroundImage =
                "linear-gradient(180deg,#0077b6,#023e8a)";
        }

        const title = document.createElement("strong");
        title.textContent = background.name;

        const button = document.createElement("button");

        const owned = data.ownedBackgrounds.includes(
            background.id
        );

        const equipped =
            data.equippedBackground === background.id;

        button.textContent = equipped
            ? "Equipped"
            : owned
                ? "Equip"
                : "Buy — " + formatMoney(background.price);

        button.disabled = equipped;

        button.onclick = () => {
            const previous = {
                ...data,
                ownedBackgrounds: [...data.ownedBackgrounds]
            };

            if (!owned) {
                if (!confirm(
                    `Buy ${background.name} for ${formatMoney(background.price)}?`
                )) return;

                const cost = background.price * 100;

                if (data.cents < cost) {
                    alert("You do not have enough euros!");
                    return;
                }

                data.cents -= cost;
                data.ownedBackgrounds.push(background.id);
            }

            data.equippedBackground = background.id;

            try {
                save();
            } catch (error) {
                data = previous;
                alert("Could not save your background.");
                return;
            }

            updateBalance();
            applyBackground();
            renderBackgrounds();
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


const GOLD_CASE_PRICE = 400;
const GOLD_CASE_LIMIT = 5;
const GOLD_CASE_PERIOD = 24 * 60 * 60 * 1000;
window.goldCaseUnlocked = false;

function getGoldCasePurchases() {
    const now = Date.now();

    return (data.goldCasePurchases || []).filter(
        time => now - time < GOLD_CASE_PERIOD
    );
}

function getGoldCaseRemaining() {
    if (window.goldCaseUnlocked) return Infinity;

    return Math.max(
        0,
        GOLD_CASE_LIMIT - getGoldCasePurchases().length
    );
}

function updateGoldCaseButton() {
    const button = $("clown-buy-gold-case");
    const label = $("clown-gold-case-remaining");
    if (window.goldCaseUnlocked) {
    button.disabled = false;
    button.textContent = "Open Gold Case — €400";
    label.textContent = "Unlimited purchases (Developer Mode)";
    return;
}

    const remaining = getGoldCaseRemaining();

    button.disabled = remaining === 0;

    button.textContent = remaining === 0
        ? "Purchase Limit Reached"
        : "Open Gold Case — €400";

    label.textContent =
        remaining + "/5 purchases remaining";

    if (remaining === 0) {
        const oldest = Math.min(
            ...getGoldCasePurchases()
        );

        const nextPurchase = new Date(
            oldest + GOLD_CASE_PERIOD
        );

        label.textContent +=
            " — Next available: " +
            nextPurchase.toLocaleString();
    }
}

function purchaseGoldCase() {
    const purchases = getGoldCasePurchases();

    if (
    !window.goldCaseUnlocked &&
    purchases.length >= GOLD_CASE_LIMIT
) {
        alert("You can only open 5 Gold Cases every 24 hours.");
        return false;
    }

    const cost = GOLD_CASE_PRICE * 100;

    if (data.cents < cost) {
        alert("You do not have enough euros!");
        return false;
    }

    const previousCents = data.cents;
    const previousPurchases = data.goldCasePurchases;

    data.cents -= cost;

    data.goldCasePurchases = window.goldCaseUnlocked
    ? purchases
    : [...purchases, Date.now()];

    try {
        save();
    } catch (error) {
        data.cents = previousCents;
        data.goldCasePurchases = previousPurchases;

        alert("Could not save your Gold Case purchase.");
        return false;
    }

    updateBalance();
    updateGoldCaseButton();

    return true;
}

    function openShop() {
        $("home-screen").hidden = true;
        $("clown-shop-screen").hidden = false;

        renderCosmetics();
renderBackgrounds();
renderClowns();
updateGoldCaseButton();
    }

    function closeShop() {
        $("clown-shop-screen").hidden = true;
        $("home-screen").hidden = false;

        // Remove previews so their animations stop.
        $("clown-shop-cosmetics").replaceChildren();
        $("clown-shop-backgrounds").replaceChildren();
        $("clown-shop-clowns").replaceChildren();
    }

    window.unlockGoldCases = function (enabled = true) {
    window.goldCaseUnlocked = Boolean(enabled);

    updateGoldCaseButton();

    const again = $("cc-again");

    if (
        again &&
        again.textContent.includes("Gold Case")
    ) {
        again.disabled = getGoldCaseRemaining() === 0;

        again.textContent = again.disabled
            ? "Gold Case Purchase Limit Reached"
            : "Open Another Gold Case — €400";
    }

    console.log(
        window.goldCaseUnlocked
            ? "Gold Case purchase limit disabled."
            : "Gold Case purchase limit restored."
    );
};

    window.clownShop = {
        purchaseGoldCase,
getGoldCaseRemaining,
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
            } else {
                window.clownAnalytics?.record("beginner","lessonReward",{level,amount:10});
            }
        }
    };

    $("clown-shop-button").onclick = openShop;
    $("clown-shop-back").onclick = closeShop;

    $("clown-buy-crab-case").onclick = () => {
    if (!confirm("Open a Crab Case for €35?")) {
        return;
    }

    if (window.clownCaseShop.openCrabCase()) {
        $("clown-shop-screen").hidden = true;

        $("clown-shop-cosmetics").replaceChildren();
        $("clown-shop-backgrounds").replaceChildren();
        $("clown-shop-clowns").replaceChildren();
    }
};

    $("clown-buy-gold-case").onclick = () => {
    if (!confirm("Open a Gold Case for €400?")) {
        return;
    }

    if (window.clownCaseShop.openGoldCase()) {
        $("clown-shop-screen").hidden = true;

        $("clown-shop-cosmetics").replaceChildren();
        $("clown-shop-backgrounds").replaceChildren();
        $("clown-shop-clowns").replaceChildren();
    }
};


    updateBalance();
applyBackground();

})();