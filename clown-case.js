
// ==========================================
// CLOWN CASE EASTER EGG
// ==========================================

(() => {
    "use strict";

    const tiers = [
        {
            chance: 55,
            color: "59, 130, 246",
            sound: "normalitem",
            species: {
                Ocellaris: 1.00,
                Percula: 1.50,
                Frenatus: 1.65,
                Akallopisos: 2.40,
                Sandarancinos: 3.10,
                Melanopus: 3.00,
                Polymnus: 2.40,
                Clarkii: 1.35,
                Bicinctus: 2.80,
                Sebae: 4.50,
                Ephippium: 5.00,
                Perideraion: 2.40,
                Biaculeatus: 2.60
            }
        },
        {
            chance: 25,
            color: "168, 85, 247",
            sound: "normalitem",
            species: {
                Akindynos: 11.20,
                Allardi: 14.00,
                Latifasciatus: 18.40,
                Pacificus: 13.00,
                Nigripes: 15.60,
                Rubrocinctus: 10.20,
                Leucokranos: 16.20,
                Tricinctus: 17.50,
                Chrysopterus: 14.30,
                Annamensis: 10.55,
            }
        },
        {
            chance: 13,
            color: "244, 120, 185",
            sound: "coolitem",
            species: {
                Chrysogaster: 23.60,
                Chagosensis: 34.40,
                "A fake": 35.60,
                Barberi: 30.10,
                Latezonatus: 38.40,
                Chrysargyrus: 32.70,
                Japonicus: 33.10,
                Epigrammata: 29.50,
                Laticlavius: 19.00,
            }
        },
        {
            chance: 5,
            color: "239, 68, 68",
            sound: "coolitem",
            species: {
                Mccullochi: 65.40,
                Fuscocaudatus: 74.20,
                Maohiensis: 83.40,
                Snyderi: 60.10
            }
        },
        {
            chance: 2,
            color: "255, 215, 0",
            sound: "golditem",
            gold: true,
            species: {
                Guanu: 230.00,
                Thiellei: 220.40,
                Omanensis: 176.50,
                Milii: 130.90
            }
        }
    ];

    const RANDOM_TIER_CHANCE = 0.01;

const randomTier = {
    color: "192, 192, 192",
    random: true
};

    const conditions = [
        {
            name: "Breeding Female",
            min: 2,
            max: 4
        },
        {
            name: "Breeding Male",
            min: 1.3,
            max: 2.1
        },
        {
            name: "Paired with Anemone",
            min: 1.3,
            max: 1.6
        },
        {
            name: "Breeding Unavailable Male B.U.M.",
            min: 0.5,
            max: 1.2
        }
    ];

    const $ = id => document.getElementById(id);

    const screen = $("clown-case-screen");
    const opening = $("cc-opening");
    const reveal = $("cc-reveal");
    const track = $("cc-track");
    const viewport = $("cc-window");

    let spinning = false;
    let currentCaseType = "regular";

    const COLLECTION_KEY = "clownCaseCollection";

    const CASE_COUNT_KEY = "clownCaseLifetimeCount";

let lifetimeCases = 0;

try {
    lifetimeCases =
        Number(localStorage.getItem(CASE_COUNT_KEY)) || 0;
} catch (error) {
    console.warn("Could not load case count", error);
}

let collection = [];

try {
    const stored = JSON.parse(
        localStorage.getItem(COLLECTION_KEY) || "[]"
    );

    if (Array.isArray(stored)) {
        collection = stored;
    }
} catch (error) {
    console.warn("Could not load clown collection", error);
}

let currentReward = null;
let rewardSaved = false;
let collectionPage = 0;
let selectedCollectionClown = null;
const sellSound = new Audio("horrormusic/coinspend.mp3");
sellSound.preload = "auto";
sellSound.volume = 0.7;

    // Reuse the existing fish database.
    const imageMap = new Map();

    function normalize(name) {
        const key = name.toLowerCase().trim();

        return key === "latifaciatus"
            ? "latifasciatus"
            : key;
    }

    for (const entry of fish) {
        const key = normalize(entry.species);

        if (!imageMap.has(key)) {
            imageMap.set(key, []);
        }

        imageMap.get(key).push(entry.image);
    }

    function pick(array) {
        return array[
            Math.floor(Math.random() * array.length)
        ];
    }

    // Prepare the four sound effects.
    const sounds = {};

    for (const name of [
        "casestep",
        "normalitem",
        "coolitem",
        "golditem"
    ]) {
        sounds[name] = new Audio(
            `case/${name}.mp3`
        );

        sounds[name].preload = "auto";
    }

    function playSound(name) {
        const audio = sounds[name];

        
        audio.currentTime = 0;
        audio.play().catch(() => {});
    }

    // A small reusable pool allows rapid ticking.
    const tickPool = Array.from(
        { length: 8 },
        () => sounds.casestep.cloneNode()
    );

    let tickIndex = 0;

    function playTick() {
        const audio = tickPool[tickIndex];

        tickIndex = (tickIndex + 1) % tickPool.length;

        audio.volume = 0.25;
        audio.currentTime = 0;
        audio.play().catch(() => {});
    }

    function stopTicks() {
        for (const audio of tickPool) {
            audio.pause();
            audio.currentTime = 0;
        }
    }

    function rollTier(crabCase = false) {
    if (!crabCase && Math.random() < RANDOM_TIER_CHANCE) {
        return randomTier;
    }

    const availableTiers = crabCase
        ? tiers.slice(1)
        : tiers;

    const totalChance = availableTiers.reduce(
        (sum, tier) => sum + tier.chance,
        0
    );

    let roll = Math.random() * totalChance;

    for (const tier of availableTiers) {
        roll -= tier.chance;

        if (roll < 0) return tier;
    }

    return availableTiers[availableTiers.length - 1];
}

function rollRandomRewardTier() {
    const weights = [
        [tiers[4], 15], // Gold
        [tiers[3], 15], // Red
        [tiers[2], 30], // Pink
        [tiers[1], 30]  // Purple
    ];

    let roll = Math.random() * 90;

    for (const [tier, weight] of weights) {
        roll -= weight;

        if (roll < 0) return tier;
    }

    return tiers[1];
}

    function rollClown(crabCase = false, goldCase = false) {
    const rolledTier = goldCase
        ? tiers.find(tier => tier.gold)
        : rollTier(crabCase);

const isRandom = rolledTier === randomTier;

const tier = isRandom
    ? rollRandomRewardTier()
    : rolledTier;
        const name = pick(Object.keys(tier.species));

        const images = imageMap.get(normalize(name));

        return {
            tier,
            name,
            isRandom: isRandom,
            image: images?.length ? pick(images) : "",
            baseValue: tier.species[name]
        };
    }

    // Build an individual scrolling card.
function makeCard(clown) {
    const card = document.createElement("div");

    card.className = "cc-item";

    card.style.setProperty(
        "--cc-color",
        clown.isRandom
            ? randomTier.color
            : clown.tier.color
    );

    const name = document.createElement("div");
    name.className = "cc-item-name";

    if (clown.isRandom) {
        const symbol = document.createElement("img");

        symbol.src = "case/silver.png";
        symbol.alt = "Random";
        symbol.className = "cc-gold-symbol";

        name.textContent = "Random";

        card.append(symbol, name);

    } else if (clown.tier.gold) {
        const symbol = document.createElement("img");

        symbol.src = "case/gold.png";
        symbol.alt = "Rare Clown";
        symbol.className = "cc-gold-symbol";

        name.textContent = "Rare Clown";

        card.append(symbol, name);

    } else {
        const image = document.createElement("img");

        if (clown.image) image.src = clown.image;

        image.alt = clown.name;
        name.textContent = clown.name;

        card.append(image, name);
    }

    return card;
}

function formatClownName(element, name) {
    element.textContent = "";

    if (name.startsWith("CrabTrak ")) {
        const prefix = document.createElement("span");

        prefix.className = "cc-crabtrak";
        prefix.textContent = "CrabTrak";

        element.append(prefix, " " + name.slice(9));
    } else {
        element.textContent = name;
    }
}

function rollGoldMultiplier(baseValue) {
    const jackpotChance = 0.04;
    const jackpotMinimum = 1000000;
    const tailExponent = 0.8;

    if (Math.random() < jackpotChance) {
        const jackpotValue =
            jackpotMinimum /
            Math.pow(1 - Math.random(), 1 / tailExponent);

        return jackpotValue / baseValue;
    }

    // Ordinary Gold value distribution.
    return 2 - 9.5 * Math.log(1 - Math.random());
}

    function showReward(clown) {

        lifetimeCases++;

try {
    localStorage.setItem(
        CASE_COUNT_KEY,
        String(lifetimeCases)
    );
} catch (error) {
    console.warn("Could not save case count", error);
}
        const condition = pick(conditions);


const multiplier =
    clown.tier.gold &&
    condition.name === "Breeding Female"
        ? rollGoldMultiplier(clown.baseValue)
        : condition.min +
          Math.random() * (condition.max - condition.min);

// Independent 4% chance of CrabTrak.
const isCrabTrak = Math.random() < 0.11;

const crabTrakMultiplier = isCrabTrak
    ? 1.05 + Math.random() * 0.55
    : 1;

const caseMultiplier = currentCaseType === "gold" ? 1.10 : 1;

const value =
    clown.baseValue *
    multiplier *
    crabTrakMultiplier *
    caseMultiplier;

        reveal.style.setProperty(
            "--cc-color",
            clown.tier.color
        );

        const image = $("cc-reveal-image");

        if (clown.image) {
            image.src = clown.image;
        } else {
            image.removeAttribute("src");
        }

        image.alt = clown.name;

        formatClownName(
    $("cc-reveal-name"),
    isCrabTrak ? "CrabTrak " + clown.name : clown.name
);

        $("cc-reveal-condition").textContent =
            condition.name;

        $("cc-reveal-value").textContent =
            "€" + value.toFixed(2);

            currentReward = {
    name: isCrabTrak
        ? "CrabTrak " + clown.name
        : clown.name,

    image: clown.image,
    condition: condition.name,
    value: Number(value.toFixed(2)),
    color: clown.tier.color,
    isCrabTrak: isCrabTrak
};

window.clownAnalytics?.record("case","caseReward",{
    name:currentReward.name,value:currentReward.value,crabtrak:isCrabTrak,
    tier:clown.isRandom?"Random":["Blue","Purple","Pink","Red","Gold"][tiers.indexOf(clown.tier)],
    rewardTier:["Blue","Purple","Pink","Red","Gold"][tiers.indexOf(clown.tier)],
    caseType:currentCaseType
});
rewardSaved = false;

$("cc-save").hidden = false;
$("cc-collection-button").hidden = false;

if (window.clownSettings?.autoSaveCases) {
    saveReward();
}

        opening.hidden = true;
        reveal.hidden = false;
        track.replaceChildren();

        stopTicks();
        playSound(clown.tier.sound);

        spinning = false;
        $("cc-again").disabled =
    currentCaseType === "gold" &&
    window.clownShop.getGoldCaseRemaining() === 0;

if ($("cc-again").disabled) {
    $("cc-again").textContent =
        "Gold Case Purchase Limit Reached";
}
    }

    function cashOutReward() {
    if (!currentReward || rewardSaved) return true;

    if (!window.clownShop.earn(currentReward.value)) {
        alert("Could not save your euros.");
        return false;
    }

    window.clownAnalytics?.record("case","caseCash",{amount:currentReward.value,source:"case reward"});
    currentReward = null;
    rewardSaved = true;

    return true;
}

    function openCase(caseType = "regular") {
    if (spinning) return false;

    if (!cashOutReward()) return false;

    if (caseType === "crab") {
        if (!window.clownShop.spend(35)) {
            return false;
        }
    }
    if (caseType === "gold") {
    if (!window.clownShop.purchaseGoldCase()) {
        return false;
    }
}

    currentCaseType = caseType;
    $("cc-again").disabled = false;

    $("cc-again").textContent =
    caseType === "gold"
        ? "Open Another Gold Case — €400"
        : caseType === "crab"
            ? "Open Another Crab Case — €35"
            : "Open Another Case";

    spinning = true;

        $("cc-collection-button").hidden = true;
$("cc-collection").hidden = true;
$("cc-collection-detail").hidden = true;
$("cc-save").hidden = true;

currentReward = null;
rewardSaved = false;

        $("home-screen").hidden = true;

        screen.hidden = false;
        reveal.hidden = true;
        opening.hidden = false;

        playSound("normalitem");

        // The winner is selected before spinning.
        const winner = rollClown(
    currentCaseType === "crab",
    currentCaseType === "gold"
);

        const totalCards = 65;
        const winningIndex = 55;
        const fastCase = window.clownSettings?.speedUpCases;

const duration = fastCase ? 3800 : 7600;

        track.replaceChildren();
        track.style.transform = "translateX(0px)";

        const fragment = document.createDocumentFragment();

        for (let i = 0; i < totalCards; i++) {
            const clown =
    i === winningIndex
        ? winner
        : rollClown(
            currentCaseType === "crab",
            currentCaseType === "gold"
        );

            fragment.appendChild(makeCard(clown));
        }

        track.appendChild(fragment);

        // Measure the real card spacing.
        const first = track.children[0];
        const second = track.children[1];

        const cardWidth = first.offsetWidth;

        const randomOffset = (Math.random() - 0.5) * cardWidth * 0.94;

        const step =
            second.offsetLeft - first.offsetLeft;

        const firstCenter =
            first.offsetLeft + cardWidth / 2;


        const center = viewport.clientWidth / 2;

const destination =
    firstCenter +
    winningIndex * step -
    center +
    randomOffset;    
        const startTime = performance.now();

        let lastIndex = Math.floor(
    (viewport.clientWidth / 2 - firstCenter + step / 2) /
    step
);

let lastRenderTime = -Infinity;
const frameInterval = 1000 / 40;


let nextFrameTime = 0;
        function animate(now) {
            const frameInterval =
    1000 / (window.clownSettings?.fps || 60);

if (
    now < nextFrameTime - 0.5 &&
    now - startTime < duration
) {
    requestAnimationFrame(animate);
    return;
}

if (
    !nextFrameTime ||
    now - nextFrameTime > frameInterval
) {
    nextFrameTime = now;
}

nextFrameTime += frameInterval;
            if (
    now - startTime < duration &&
    now - lastRenderTime < frameInterval - 1
) {
    requestAnimationFrame(animate);
    return;
}

lastRenderTime = now;
            const progress = Math.min(
                (now - startTime) / duration,
                1
            );

            // Fast initially, gradually slowing.
            const eased =
                1 - Math.pow(1 - progress, 4);


            const distance = destination * eased;

            track.style.transform =
                `translateX(${-distance}px)`;

            const currentIndex = Math.floor(
    (distance + center - firstCenter + step / 2) /
    step
);

            // Tick whenever a card crosses the indicator.
            while (lastIndex < currentIndex) {
                lastIndex++;
                playTick();
            }

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                setTimeout(
    () => showReward(winner),
    fastCase ? 225 : 450
);
                
            }
        }

        requestAnimationFrame(animate);
    }


// Save the current clown permanently.
function saveReward() {
    if (!currentReward || rewardSaved) return;

    const updatedCollection = [
        ...collection,
        { ...currentReward }
    ];

    try {
        localStorage.setItem(
            COLLECTION_KEY,
            JSON.stringify(updatedCollection)
        );
    } catch (error) {
        alert("Unable to save clown. Storage may be full.");
        return;
    }

    collection = updatedCollection;
    rewardSaved = true;

    $("cc-save").hidden = true;
}

// Format prices on the small collection cards.
function formatCollectionPrice(value) {
    if (value > 999) {
        return "€" + (value / 1000).toFixed(2) + "k";
    }

    return "€" + value.toFixed(2);
}

// Display the collection, sorted by value.
function renderCollection() {
    $("cc-lifetime-cases").textContent =
    "You have opened " +
    lifetimeCases.toLocaleString("en-US") +
    " Clown Cases in your life";
    const grid = $("cc-collection-grid");

    const sorted = [...collection].sort(
        (a, b) => b.value - a.value
    );

    const totalPages = Math.max(
        1,
        Math.ceil(sorted.length / 10)
    );

    collectionPage = Math.max(
        0,
        Math.min(collectionPage, totalPages - 1)
    );

    const pageItems = sorted.slice(
        collectionPage * 10,
        collectionPage * 10 + 10
    );

    grid.replaceChildren();

    for (const clown of pageItems) {
        const card = document.createElement("button");

        card.type = "button";
        card.className = "cc-collection-card";

        card.style.setProperty(
            "--cc-color",
            clown.color
        );

        const image = document.createElement("img");

        if (clown.image) {
            image.src = clown.image;
        }

        image.alt = clown.name;

        const name = document.createElement("div");
        name.className = "cc-collection-name";
        formatClownName(name, clown.name);

        const price = document.createElement("div");
        price.className = "cc-collection-price";
        price.textContent =
            formatCollectionPrice(clown.value);

        card.append(image, name, price);

        card.addEventListener("click", () => {
            showCollectionDetail(clown);
        });

        grid.appendChild(card);
    }

    $("cc-collection-count").textContent =
        collection.length +
        (collection.length === 1
            ? " clown"
            : " clowns");

    $("cc-page-number").textContent =
        (collectionPage + 1) + " / " + totalPages;

    $("cc-prev").disabled =
        collectionPage === 0;

    $("cc-next").disabled =
        collectionPage >= totalPages - 1;
}

// Open the collection from the reward screen.
function openCollection() {
    if (spinning) return;

    reveal.hidden = true;

    $("cc-collection-button").hidden = true;
    $("cc-collection-detail").hidden = true;
    $("cc-collection").hidden = false;

    collectionPage = 0;

    renderCollection();
}

// Return to the original unboxed clown.
function closeCollection() {
    $("cc-collection").hidden = true;
    $("cc-collection-detail").hidden = true;

    reveal.hidden = false;

    $("cc-save").hidden = rewardSaved;
    $("cc-collection-button").hidden = false;
}

// View a saved clown enlarged.
function showCollectionDetail(clown) {
    selectedCollectionClown = clown;
    $("cc-collection").hidden = true;

    const detail = $("cc-collection-detail");

    detail.style.setProperty(
        "--cc-color",
        clown.color
    );

    const image = $("cc-detail-image");

    if (clown.image) {
        image.src = clown.image;
    } else {
        image.removeAttribute("src");
    }

    image.alt = clown.name;

    formatClownName($("cc-detail-name"), clown.name);

    $("cc-detail-condition").textContent =
        clown.condition;

    $("cc-detail-value").textContent =
        "€" + clown.value.toFixed(2);

    detail.hidden = false;
}


function openSellConfirmation() {
    if (!selectedCollectionClown) return;

    $("cc-sell-message").textContent =
        "Are you sure you want to sell your " +
        selectedCollectionClown.name + "?";

    $("cc-sell-confirmation").hidden = false;
    $("cc-sell-cancel").focus();
}

function closeSellConfirmation() {
    $("cc-sell-confirmation").hidden = true;
}

function sellSelectedClown() {
    if (!selectedCollectionClown) return;

    const index = collection.indexOf(
        selectedCollectionClown
    );

    if (index === -1) {
        closeSellConfirmation();
        return;
    }


    const saleValue = selectedCollectionClown.value;
    const updatedCollection = collection.filter(
        (_, i) => i !== index
    );

    try {
        localStorage.setItem(
            COLLECTION_KEY,
            JSON.stringify(updatedCollection)
        );
    } catch (error) {
        console.warn("Could not sell clown:", error);
        alert("Could not sell this clown.");
        return;
    }

    collection = updatedCollection;
selectedCollectionClown = null;

if(window.clownShop.earn(saleValue))window.clownAnalytics?.record("case","caseCash",{amount:saleValue,source:"collection sale"});

closeSellConfirmation();
closeCollectionDetail();
renderCollection();

sellSound.currentTime = 0;
sellSound.play().catch(error => {
    console.warn("Sell sound failed:", error);
});
}

// Return to the same collection page.
function closeCollectionDetail() {
    selectedCollectionClown = null;
closeSellConfirmation();
    $("cc-collection-detail").hidden = true;
    $("cc-collection").hidden = false;
}


    function returnToMenu() {
        if (spinning) return;
if (!cashOutReward()) return;

stopTicks();

        for (const audio of Object.values(sounds)) {
            audio.pause();
            audio.currentTime = 0;
        }

        screen.hidden = true;
        reveal.hidden = true;

        $("cc-collection-button").hidden = true;
$("cc-collection").hidden = true;
$("cc-collection-detail").hidden = true;
$("cc-save").hidden = true;

currentReward = null;

        track.replaceChildren();

        $("home-screen").hidden = false;
    }

    $("clown-case-button").addEventListener(
    "click",
    () => openCase("regular")
);

$("cc-again").addEventListener(
    "click",
    () => openCase(currentCaseType)
);

    $("cc-return").addEventListener(
        "click",
        returnToMenu
    );


$("cc-save").addEventListener(
    "click", saveReward
);

$("cc-collection-button").addEventListener(
    "click", openCollection
);

$("cc-close-collection").addEventListener(
    "click", closeCollection
);

$("cc-close-detail").addEventListener(
    "click", closeCollectionDetail
);

$("cc-prev").addEventListener("click", () => {
    collectionPage--;
    renderCollection();
});

$("cc-next").addEventListener("click", () => {
    collectionPage++;
    renderCollection();
});


$("cc-sell").addEventListener(
    "click",
    openSellConfirmation
);

$("cc-sell-cancel").addEventListener(
    "click",
    closeSellConfirmation
);

$("cc-sell-confirm").addEventListener(
    "click",
    sellSelectedClown
);



window.clownCaseShop = {
    openGoldCase() {
    openCase("gold");

    return spinning &&
        currentCaseType === "gold";
},

    openCrabCase() {
    openCase("crab");

    return spinning &&
        currentCaseType === "crab";
},

    generateStock() {
        const stock = [];

        while (stock.length < 8) {
            const clown = rollClown(true);

            // Exclude blue rarity.
            if (clown.tier === tiers[0]) continue;
            if (!clown.image) continue;

            const condition = pick(conditions);

            const maxMultiplier =
                clown.tier.gold &&
                condition.name === "Breeding Female"
                    ? 21
                    : condition.max;

            const multiplier =
                condition.min +
                Math.random() *
                (maxMultiplier - condition.min);

            const isCrabTrak = Math.random() < 0.11;

            const crabTrakMultiplier = isCrabTrak
                ? 1.05 + Math.random() * 0.55
                : 1;

            const value = Number((
                clown.baseValue *
                multiplier *
                crabTrakMultiplier
            ).toFixed(2));

            if (value < 15) continue;

            stock.push({
                name: isCrabTrak
                    ? "CrabTrak " + clown.name
                    : clown.name,

                image: clown.image,
                condition: condition.name,
                value,
                color: clown.tier.color,
                isCrabTrak,
                sold: false
            });
        }

        return stock;
    },

    addToCollection(clown) {
        const newClown = { ...clown };

        delete newClown.sold;

        const updatedCollection = [
            ...collection,
            newClown
        ];

        try {
            localStorage.setItem(
                COLLECTION_KEY,
                JSON.stringify(updatedCollection)
            );
        } catch (error) {
            alert("Could not save your purchased clown.");
            return false;
        }

        collection = updatedCollection;

        return true;
    }

};  

})();
