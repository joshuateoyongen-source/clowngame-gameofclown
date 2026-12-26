/* Clown Run: isolated single-player survival mode. Uses the existing fish and clownfishGuide globals. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const ui = {
    home: $('home-screen'), screen: $('clown-run-screen'), button: $('clown-run-button'),
    day: $('cr-day'), hp: $('cr-hp'), fill: $('cr-health-fill'), distance: $('cr-distance'),
    reef: $('cr-reef'), world: $('cr-world'), markers: $('cr-markers'), notice: $('cr-notice'),
    inspect: $('cr-inspect'), inspectImage: $('cr-inspect-image'), flashlight: $('cr-flashlight'),
    guessPanel: $('cr-guess-panel'), guess: $('cr-guess'), feedback: $('cr-feedback'),
    overlay: $('cr-overlay'),
intro: $('cr-intro'),
curtain: $('cr-curtain'),
countdown: $('cr-countdown'),
result: $('cr-result'),
    death: $('cr-death'), jumpscare: $('cr-jumpscare'), music: $('cr-music'),
    next: $('cr-next'), guessButton: $('cr-guess-button'), submit: $('cr-submit'),
    inspectBack: $('cr-inspect-back'), exit: $('cr-exit'), deathExit: $('cr-death-exit'), restart: $('cr-restart')
  };

  if (!ui.screen || !ui.button || typeof fish === 'undefined' || typeof clownfishGuide === 'undefined') return;
  const BASE_MAX_HP = 4000;
  let MAX_HP = BASE_MAX_HP;
  const REEF_PANORAMAS = [
    'reefpano1.jpg',
    'reefpano2.jpg',
    'reefpano3.jpg',
    'reefpano4.jpg',
    'reefpano5.jpg'
];
  const SFX_DIR = 'horrormusic/';
  // Introductory cinematic soundtrack
const introMusic = new Audio('horrormusic/dark.mp3');
introMusic.loop = true;
introMusic.preload = 'auto';
introMusic.volume = 0;

// Triggerfish silhouette in the reef
const triggerShadow = document.createElement('img');

triggerShadow.id = 'cr-trigger-shadow';
triggerShadow.src = 'horrormusic/triggerfish.png';

ui.world.appendChild(triggerShadow);

let lastShadowTime = 0;
let shadowHideTimer = null;


let introMusicFadeId = null;
  const sfx = {
    step1: new Audio(SFX_DIR + 'step1.mp3'),
    step2: new Audio(SFX_DIR + 'step2.mp3'),
    countdown: new Audio(SFX_DIR + 'horrorcountdown.mp3'),
    locked: new Audio(SFX_DIR + 'horrorguesslockedin.mp3'),
    loss: new Audio('duelsmusic/losehealth.mp3'),
    jump: new Audio(SFX_DIR + 'triggerjumpscare.mp3'),
    awful: new Audio(SFX_DIR + 'triggerjumpscare.mp3'),
    horrorguessed: new Audio('horrormusic/horrorguessednew.mp3')
  };


// Amplify the triggerfish's actual catch jumpscare.
const jumpAudioContext = new (
    window.AudioContext || window.webkitAudioContext
)();

const jumpSource = jumpAudioContext.createMediaElementSource(sfx.jump);

const jumpGain = jumpAudioContext.createGain();

// 40% louder than the original audio signal.
jumpGain.gain.value = 1.4;

jumpSource.connect(jumpGain);
jumpGain.connect(jumpAudioContext.destination);

sfx.step1.preload = 'auto';
sfx.step2.preload = 'auto';

sfx.step1.load();
sfx.step2.load();

  // Day 49 soundtrack uses a gain node so 120% is possible without invalid audio.volume.
  // Play gameplay music directly without routing it through Web Audio.
let finalMusicContext = null;
let finalMusicGain = null;

const forebodingMusic = new Audio('horrormusic/foreboding.mp3');
forebodingMusic.preload = 'auto';
forebodingMusic.loop = true;
forebodingMusic.volume = 1;

let forebodingFadeId = null;

function playForebodingMusic() {
    clearInterval(forebodingFadeId);
    forebodingMusic.pause();
    forebodingMusic.currentTime = 0;
    forebodingMusic.volume = 1;
    forebodingMusic.play().catch(console.warn);
}

function fadeOutForebodingMusic(duration = 1500) {
    clearInterval(forebodingFadeId);

    const startVolume = forebodingMusic.volume;
    const startTime = performance.now();

    forebodingFadeId = setInterval(() => {
        const progress = Math.min(
            (performance.now() - startTime) / duration, 1
        );

        forebodingMusic.volume = startVolume * (1 - progress);

        if (progress >= 1) {
            clearInterval(forebodingFadeId);
            forebodingFadeId = null;
            forebodingMusic.pause();
            forebodingMusic.currentTime = 0;
        }
    }, 30);
}

function stopForebodingMusic() {
    clearInterval(forebodingFadeId);
    forebodingFadeId = null;
    forebodingMusic.pause();
    forebodingMusic.currentTime = 0;
    forebodingMusic.volume = 1;
}

  // Prepare the accepted-guess sound
sfx.horrorguessed.preload = 'auto';
sfx.horrorguessed.volume = 0.3;
sfx.loss.volume = 0.4;
sfx.horrorguessed.load();
sfx.horrorguessed.addEventListener('canplaythrough', () => {
  console.log('Horror guessed sound ready!');
}, { once: true });

function playHorrorGuessed() {
  const sound = sfx.horrorguessed;

  sound.pause();
  sound.currentTime = 0;
  sound.volume = 0.3;

  if (sound.readyState >= 3) {
    sound.play().catch(console.warn);
  } else {
    sound.addEventListener('canplay', () => {
      sound.currentTime = 0;
      sound.play().catch(console.warn);
    }, { once: true });

    sound.load();
  }
}


function fadeIntroMusic(targetVolume, duration = 1500) {
    cancelAnimationFrame(introMusicFadeId);

    const startingVolume = introMusic.volume;
    const startTime = performance.now();

    if (targetVolume > 0) {
        introMusic.play().catch(error => {
            console.warn('Intro music could not play:', error);
        });
    }

    function animate(now) {
        const progress = Math.min(1, (now - startTime) / duration);

        introMusic.volume = Math.max(
            0,
            Math.min(1,
                startingVolume + (targetVolume - startingVolume) * progress
            )
        );

        if (progress < 1) {
            introMusicFadeId = requestAnimationFrame(animate);
        } else if (targetVolume === 0) {
            introMusic.pause();
            introMusic.currentTime = 0;
        }
    }

    introMusicFadeId = requestAnimationFrame(animate);
}

function stopIntroMusic() {
    cancelAnimationFrame(introMusicFadeId);

    introMusic.pause();
    introMusic.currentTime = 0;
    introMusic.volume = 0;
}
  const musicbox = new Audio('horrormusic/musicbox.mp3');
musicbox.loop = true;
musicbox.volume = 0;

musicbox.preload = "auto";

musicbox.addEventListener("error", () => {
    console.warn("Music box loading failed:", musicbox.error);
});

let musicboxFadeId = null;
let musicboxRequested = false;

function fadeMusicbox(targetVolume, duration = 1500) {
    cancelAnimationFrame(musicboxFadeId);

    const startVolume = musicbox.volume;
    const startTime = performance.now();

    function animate(now) {
        const progress = Math.min(
            1,
            (now - startTime) / duration
        );

        musicbox.volume = Math.max(
            0,
            Math.min(
                1,
                startVolume +
                (targetVolume - startVolume) * progress
            )
        );

        if (progress < 1) {
            musicboxFadeId = requestAnimationFrame(animate);
        } else if (targetVolume === 0) {
            musicbox.pause();
            musicbox.currentTime = 0;
        }
    }

    if (targetVolume === 0) {
        musicboxRequested = false;
    }

    musicboxFadeId = requestAnimationFrame(animate);
}

function startGameEndMusic() {
    musicboxRequested = true;

    cancelAnimationFrame(musicboxFadeId);

    musicbox.pause();
    musicbox.currentTime = 0;
    musicbox.muted = false;
    musicbox.loop = true;
    musicbox.volume = 0.05;

    attemptMusicboxPlayback();
}

function attemptMusicboxPlayback() {
    if (!musicboxRequested || !musicbox.paused) return;

    musicbox.play().then(() => {
        if (!musicboxRequested) {
            musicbox.pause();
            return;
        }

        fadeMusicbox(0.28, 2000);

    }).catch(error => {
        console.warn(
            'Musicbox playback failed:',
            error,
            musicbox.src
        );
    });
}

// Retry if the browser initially blocks autoplay.
document.addEventListener('click', attemptMusicboxPlayback);
document.addEventListener('keydown', attemptMusicboxPlayback);
  Object.values(sfx).forEach(a => { a.preload = 'auto'; });
  const deathReason = document.createElement('p');

deathReason.id = 'cr-death-reason';
deathReason.textContent = 'Lack of HP';
deathReason.hidden = true;

$('cr-death-heading').insertAdjacentElement('afterend', deathReason);
  const state = {
    running:false, active:false, day:1, hp:MAX_HP, elapsed:0, lastTick:0,
    catchTime:40, distance:30, stepIndex:0, species:'', clues:[], inspected:new Set(),
    guessLockUntil:0, speedBoostUntil:0, history:[], viewX:.5, viewY:.5, raf:0, timer:0, dark:false, coins:1, inventory:[], owned:new Set(), nextMerchantDay:2, pendingDistance:0, distanceBonus:0, mungNextDay:false, inventoryPaused:false, shopOpen:false, shopItems:[], hints:new Map(), extraSlots:0, extraSlotsBought:0, pepperUses:0, kazooUsed:false, csGlovesDistance:15, fishBaitActive:false, maxHpPenalty:0, decoyCheckedDay:false, decoyDistractedUntil:0, decoySlowForDay:false, vestUsedToday:false, spearClicks:0, spearLastClick:0, lanternX:50, lanternY:50, anemoneReturnsRemaining:1, anemoneExtraDuration:0, anemoneFoodBought:false, hushUses:0, hushUsedToday:false, giftDistanceBonus:0,
anemoneHealAmount:50, anemoneSafeUntil:0, anemonePausedDistance:0,
    clownInstinct:false, frensForLife:false, bloodOrange:false, frenDiscountId:null,
    bloodDrainSeconds:0, gobyChecked:false, flareActive:false, reefImage:null, encounterLocation:null,
    helperAnswers:new Map()
  };
  // Merchant items. Images are optional: put item artwork in horrormusic/items/<id>.png.
  const ITEMS = [
    {id:'gloves',name:'Gloves',cost:3,desc:'While in your inventory, start every day with the triggerfish 10 m farther away.'},
    {id:'basket',name:'Basket of Gloves',cost:7,desc:'While in your inventory, start every day with the triggerfish 25 m farther away.'},
    {id:'helmet',name:'Diving Helmet',cost:6,desc:'Create a glow around all clues in the reef.'},
    {id:'treasure',name:'Buried Treasure Map',cost:3,desc:'30% chance to earn a coin when inspecting a new clue.'},
    {id:'cookie',name:'Astral Cookie',cost:2,desc:'Immediately gain 0–5 Clown Coins.',immediate:true},
    {id:'anemone',name:'Anemone Protection',cost:5,desc:'If the triggerfish catches you, sting it back to 20m away. Once per day.'},
    {id:'goggles',name:'Diving Goggles',cost:5,desc:'Brighter reefs; no monochrome effect on seventh days.'},
    {id:'book',name:'Clown Book - Book of Clown',cost:4,desc:'Mark 10 species, one of which is the correct one.'},
    {id:'bandaid',name:'Bandaid',cost:2,desc:'Immediately heal 300 HP.',immediate:true},
    {id:'plaster',name:'Plaster',cost:1,desc:'Immediately heal 150 HP.',immediate:true},
    {id:'vitamins',name:'Vitamins',cost:5,desc:'Heal 50 HP at the start of each day.'},
    {id:'clyde',name:'Hidden Clyde',cost:3,desc:'Mark seven incorrect species with a red cross.'},
    {id:'saddle',name:'Clown Saddle',cost:2,desc:'Highlight Ephippium, Polymnus, Annamensis, Laticlavius or Sebae when correct.'},
    {id:'pill',name:'Clown Pill',cost:15,desc:'Immediately restore full health.',immediate:true},
    {id:'kash',name:'Kash',cost:3,desc:'Immediately gain 0–4 coins and heal 10–200 HP.',immediate:true},
    {id:'batteries',name:'Batteries',cost:3,desc:'Double the flashlight viewing diameter.'},
    {id:'degree',name:'Cape Town University Degree',cost:3,desc:'Highlight the correct African clown species.'},
    {id:'beanie',name:'Black Beanie',cost:2,desc:'While in your inventory, start every day with +4m distance; highlight Barberi if correct.'},
    {id:'family',name:'Family Tree',cost:12,desc:'Show the correct or a similar species in the bottom-left corner.'},
    {id:'beans',name:'Mung Beans',cost:1,desc:'For the next day only, start with 20 m extra distance.',immediate:true},
    {id:'bait',name:'Fish Bait',cost:3,desc:'Increase the number of clues in the reef; the triggerfish moves 10% faster.'},
    {id:'pepper',name:'Pepper Spray',cost:12,desc:'When caught, instead finish the day safely and lose 800 HP. Each subsequent use doubles this damage.'},
    {id:'coupon',name:'Coupon',cost:2,desc:'All merchant items cost one fewer coin while this is held.'},
    {id:'food',name:'Fishy Food',cost:3,desc:'Immediately heal 800 HP or lose 400 HP.',immediate:true},
    {id:'slot',name:'Extra Slot',cost:15,desc:'Permanently increase inventory capacity by one.',immediate:true},
    {id:'beets',name:"Bear's Beets",cost:3,desc:'Permanently increase maximum HP by 600.',immediate:true},
    {id:'armour',name:'Jockey Armour',cost:6,desc:'Reduce all damage taken by 20%.'},
    {id:'converter',name:'Clown Converter',cost:5,desc:'Negate the next damage and heal by that amount; then consume this item.'},
    {id:'csgloves',name:'CS Gloves',cost:4,desc:'Push the triggerfish back by 15m; each day spend one coin to increase this bonus by 1 m.'},
    {id:'cursed',name:'Cursed Gloves',cost:9,desc:'Start 30 m farther away, but lose 2,000 maximum HP while held.'},
    {id:'strawberry',name:'Strawberry',cost:14,desc:'Immediately heal 50% of maximum HP.',immediate:true},
    {id:'vest',name:'Triggerproof Vest',cost:5,desc:'Once per day when caught, push the triggerfish back to 35 m. Reduce HP to 100, or to 50 if already below 100; no damage below 50 HP.'},
    {id:'kazoo',name:'Kazoo',cost:5,desc:'On an Awful Guess, push the triggerfish back 20 m. Once per day.'},
    {id:'razor',name:'Razor',cost:1,desc:'Gain 3 coins if you guess with the triggerfish within 3m.'},
    {id:'shield',name:'Face Shield',cost:2,desc:'Remove Awful Guess jumpscare and guessing lockout.'},
    {id:'farmrelax',name:'Fish Farm Relax',cost:2,desc:'Earn 1 extra {{coin}} each day.'},
    {id:'farm3',name:'Fish Farm 3',cost:5,desc:'Earn 2 extra {{coin}} each day.'},
    {id:'decoy',name:'A fake decoy',cost:4,desc:'Fake decoys may distract the Triggerfish if it gets too close.'},
    {id:'puppet',name:'Finger Puppet',cost:1,desc:'While held, start each day with the triggerfish 5 m farther away.'},
    {id:'algae',name:'Algae a la mode',cost:2,desc:'Heal 200 HP.',immediate:true},
    {id:'pellets',name:'Fish Pellets',cost:2,desc:'Heal 200 HP.',immediate:true},
    {id:'reefheal',name:'Reef Heal',cost:6,desc:'Remove the seventh-day monochrome effect while equipped.'},
    {id:'lantern',name:'Lantern',cost:3,desc:'On every fifth day, your cursor illuminates a region of the reef.'},
    {id:'seasalt',name:'Seasalt',cost:2,desc:'Immediately heal 150 HP.',immediate:true},
    {id:'pricetag',name:'Price Tag',cost:2,desc:'Discarding an item refunds its original price minus one coin.'},
    {id:'spear',name:'Sailfish Spear',cost:3,desc:'While the triggerfish silhouette is visible, click on it to spear it and knock it back.'},
    {id:'ring',name:"Hypnotist's Ring",cost:7,desc:'Prevent triggerfish from acceleration during the day, including if after an Awful Guess.'},
    {id:'barrel',name:"Davy Jone's barrel of barrels",cost:4,desc:'Gain a random item and add it to your inventory.',immediate:true},
    {id:'detector',name:'Metal Detector',cost:1,desc:'50% chance to earn one coin at the end of each day.'},
    {id:'mints',name:'Fresh Mints',cost:1,desc:'50% chance to heal 65 HP at the end of each day.'},
    {id:'ketchup',name:'Ketchup',cost:3,desc:'Highlight the correct species when it is Barberi, Frenatus, Melanopus, Ephippium or Rubrocinctus.'},
    {id:'hat',name:'Clown Hat',cost:4,desc:'Clown Hats attract Clowns and make them easier to see.'},
    {id:'orb',name:"Clark E.'s Orb of Remembrance",cost:2,desc:'Highlight Chrysopterus or Maohiensis when correct; wrong guesses for these species deal double damage.'},
    // NEW ITEMS

{
    id:'clarkiiheat',
    name:'Clarkii Heat',
    cost:2,
    desc:'Clarkii and its four variants become much rarer while held.'
},

{
    id:'voil',
    name:'V Oil',
    cost:4,
    desc:'At the start of each day, 92% chance to heal 55 HP and 8% chance to restore Return to Anemone.'
},

{
    id:'anemonebud',
    name:'Anemone Bud',
    cost:5,
    desc:'Immediately restore Return to Anemone.',
    immediate:true
},

{
    id:'anemoneplankton',
    name:'Anemone Plankton',
    cost:3,
    desc:'Immediately gain a 50% chance to restore Return to Anemone.',
    immediate:true
},

{
    id:'anemoneenjoyer',
    name:'Anemone Enjoyer',
    cost:4,
    desc:'Permanently increase Return to Anemone duration by 3 seconds.',
    immediate:true
},

{
    id:'anemonesupport',
    name:'Anemone Support',
    cost:3,
    desc:'Permanently increase Return to Anemone healing to 1000 HP.',
    immediate:true
},

{
    id:'phonefren',
    name:'Phone a Fren',
    cost:6,
    desc:'Each day, 13% chance to restore Return to Anemone.'
},

{
    id:'mccullockdown',
    name:'Mccul-lockdown',
    cost:4,
    desc:'Disable Return to Anemone while held. Mccullochi and Latezonatus become much more common.'
},
    {id:'hushmoney',name:'Hush Money',cost:4,desc:'Once per day when caught, pay 10 coins (5 more per successful use) to push the triggerfish back 30m.'},
    {id:'anemonefood',name:'Anemone Food',cost:4,desc:'Once per game: permanently increase Return to Anemone duration by 1–5 seconds.',immediate:true},
    {id:'fishnet',name:'Fish Net',cost:4,desc:'Cluster the clownfish images in a randomly selected area of the reef.'},
    {id:'skunkspray',name:'Skunk Spray',cost:1,desc:'Reveal Akallopisos, Pacificus, Perideraion or Sandarancinos; each day 75% chance to lose 20 HP.'},
    {id:'sketchygoggles',name:'Sketchy $2 Diving Goggles',cost:2,desc:'Invert the reef and clown image colours on every seventh day instead of monochrome.'},
    {id:'giftbasket',name:'Gift Basket',cost:6,desc:'Randomly restore Return to Anemone, heal 850 HP, or permanently add 10m triggerfish distance until day 49.',immediate:true},
    {id:'clowninstinct',name:'Clown Instinct',cost:8,desc:'Restore Return to Anemone. Your instinct activates automatically if the Triggerfish is near, and heals an extra 500 HP.',immediate:true},
    {id:'frensforlife',name:'Frens for Life',cost:3,desc:'The merchant is your Friend! Future discounts on certain items!',immediate:true},
    {id:'bloodorange',name:'Blood Orange',cost:4,desc:'Heal to full health, but start 8m closer to the triggerfish each day.',immediate:true},
    {id:'bloodlantern',name:'Blood Lantern',cost:2,desc:'Fully illuminate the reef while held, but it slowly sucks out your soul.'},
    {id:'watchmangoby',name:'Watchman Goby',cost:4,desc:'When the triggerfish is near, your goby friend will try to help restore Return to Anemone.'},
    {id:'personalhelperfren',name:'Personal Helper Fren',cost:3,desc:'Your fren gives a second opinion before your guess locks in.'},
    {id:'motmotmaps',name:'MotmotMaps',cost:5,desc:'Use MotmotMaps to view where in the world you are.'},
    {id:'scrapbook',name:'Scrapbook',cost:5,desc:'Open a scrapbook during a day to view another image of the clown. Single use.'},
    {id:'thesaurus',name:'The Saurus',cost:5,desc:'Open a thesaurus during a day to check the first letter of the clown name. Single use.'},
    {id:'defibrillator',name:'Defibrillator',cost:8,desc:'When you would run out of HP, resuscitate yourself to negate the damage.'},
    {id:'emergencyflare',name:'Emergency Flare',cost:5,desc:'Throw a flare on a day to illuminate the reef. Single use.'},
    {id:'railgun',name:'Magnetically-Amplified Photon Converging Railgun',cost:6,slots:2,desc:'Right-click the reef to aim, then right-click the crosshair to fire, dispersing the entire reef. Uses two slots. Single use.'},
    {id:'triggermask',name:'Trigger Mask',cost:3,desc:'Clown images swim around the reef slowly.'},
    {id:'phytofeed',name:'Phytofeed',cost:1,immediate:true,desc:'Heal 150 HP.'},
    {id:'zoofeed',name:'Zoofeed',cost:1,immediate:true,desc:'Heal 40 HP on each of the next four days.'},
    {id:'catchgame',name:'Catch Game',cost:1,immediate:true,desc:'You may now refresh the shop once per visit for one clown coin.'},
    {id:'liquidpain',name:'Liquid Pain',cost:3,immediate:true,desc:'Pain. It causes a lot of pain; but at the very least it makes the trigger start 20m further away.'},
    {id:'miniaturiser',name:'Miniaturiser',cost:3,desc:'Miniaturize yourself. The Triggerfish loses track of you, but rushes once it finds you.'},
    {id:'cuttlefish',name:'Cuttlefish Extract',cost:3,desc:'Heal 200 HP on a correct guess; take 50% more damage on an incorrect guess.'},
    {id:'timewarp',name:'Time Warp',cost:4,desc:'Start each day either 10 m farther away or 5 m closer to the Triggerfish.'},
    {id:'sourliquorice',name:'Sour Liquorice',cost:4,desc:'Heal for 125HP per every successful guess, but take 40HP of damage every day.'},
    {id:'blindfold',name:'Blindfold',cost:1,immediate:true,desc:'Gain 11 coins. Miss your next two merchant visits.'},
    {id:'turtleegg',name:'Turtle Egg',cost:2,desc:'Turtle will vow to protect you.'},
    {id:'dejaclown',name:'Déjà Clown',cost:5,immediate:true,desc:'Haven`t you seen that clown before?'},
    {id:'sock',name:'Sock',cost:1,desc:'Sock will return...'},
    {id:'clownreviveal',name:'Clown Reviveal',cost:2,immediate:true,desc:'The next time you become weak, resuscitate to 200HP but lose everything.'},
    {id:'diveadvisor',name:'DiveAdvisor',cost:11,desc:'The reefs that you visit have two clown species instead of one. Guessing either is a correct guess. Your trip lasts for seven days.'},
    {id:'clownmovement',name:'Clown Movement',cost:4,desc:'Clowns adore moving.'},
    {id:'zipboots',name:'Zip Boots',cost:4,immediate:true,desc:'Skip the next two days.'},
    {id:'crabtrak',name:'CrabTrak',cost:7,desc:'Hold the scroll mouse button to attract the clown images towards your cursor.'},
    {id:'clownfiles',name:'The Clown Files',cost:4,immediate:true,desc:'Receive a piece of paper forecasting future clown appearances.'},
    {id:'lightcarry',name:'Lightcarry',cost:6,desc:'Slow the Triggerfish by 6%, and an additional 10% per empty inventory slot.'},
  {id:'tradeagreement',name:'Trade Agreement',cost:4,
desc:'Once per merchant visit, exchange another equipped item for a random item of equal or greater value.'},

{id:'blackpearl',name:'Black Pearl',cost:3,
desc:'Absorb 10% of incoming damage. When discarded, heal twice the amount of damage absorbed.'},

{id:'counterfeitcoin',name:'Counterfeit Coin',cost:1,immediate:true,
desc:'Immediately gain 8 Clown Coins. On future merchant visits, there is a 25% chance of being caught and losing all your coins.'},

{id:'suspiciousflippers',name:'Suspicious Flippers',cost:3,
desc:'The Triggerfish swims 30% slower, but you lose 2 HP every second while diving.'},

{id:'clowningaround',name:'Clowning Around',cost:4,
desc:'Heal 500 HP when you correctly identify a clown with the Triggerfish within 5m of you.'},

{id:'mantisshrimpbuddy',name:'Mantis Shrimp Buddy',cost:4,
desc:'Right-click an inspected clown to refocus the image, or right-click the Triggerfish silhouette to punch it 15–20m away. Six-second shared cooldown. One successful punch per day.'},

{id:'blowfishblowout',name:'Blowfish Blowout',cost:3,
desc:'Sacrifice 250 HP to change the clown species and slow the Triggerfish by 60% for eight seconds. One use per day.'},

{id:'inkinsurance',name:'Ink Insurance',cost:4,
desc:'An accepted incorrect guess blinds the Triggerfish for the first eight seconds of the next ordinary day.'},

{id:'hermitcrabshell',name:'Hermit Crab Shell',cost:2,immediate:true,
desc:'Permanently gain an inventory slot that can only accommodate an item with an original price of 3 coins or less.'},

{id:'bluefinbuffs',name:'Bluefin Buffs',cost:4,immediate:true,
desc:'Immediately heal 700 HP.'},

{id:'candyclown',name:'Candy Clown',cost:1,immediate:true,
desc:'Immediately heal either 90 HP or 210 HP.'},

{id:'balaclowna',name:'Bala Clowna',cost:10,
desc:'While equipped, start each day with the Triggerfish 35m farther away.'},

{id:'glovehat',name:'Glove Hat',cost:13,
desc:'While equipped, start each day with the Triggerfish 45m farther away.'},
  ];
  // MERCHANT CODEX DATA

window.getClownMerchantItems = () => {
    return ITEMS.map((item, index) => ({
        id: item.id,
        name: item.name,
        cost: item.cost,
        desc: item.desc || '',
        immediate: Boolean(item.immediate),
        slots: item.immediate ? 0 : (item.slots || 1),
        addedOrder: index
    }));
};
  const hasItem = id => state.inventory.includes(id);
  const ordinaryCapacity = () => 5 + state.extraSlots;

const inventoryCapacity = () =>
    ordinaryCapacity() + state.exp.hermitSlots;

const slotsFor = id =>
    ITEMS.find(item => item.id === id)?.slots || 1;

const inventoryUsed = () =>
    state.inventory.reduce(
        (total, id) => total + slotsFor(id),
        0
    );

const shellEligible = item =>
    item &&
    !item.immediate &&
    item.cost <= 3 &&
    (item.slots || 1) === 1;

function inventoryFits(ids) {
    let totalSlots = 0;
    let normalSlotsRequired = 0;

    for (const id of ids) {
        const item = ITEMS.find(entry => entry.id === id);
        const slots = slotsFor(id);

        totalSlots += slots;

        if (!shellEligible(item)) {
            normalSlotsRequired += slots;
        }
    }

    return (
        totalSlots <= inventoryCapacity() &&
        normalSlotsRequired <= ordinaryCapacity()
    );
}

const fitsItem = item =>
    inventoryFits([...state.inventory, item.id]);
  const barrelPool = () => ITEMS.filter(item=>!item.immediate&&!hasItem(item.id)&&fitsItem(item));
  const normalItemPrice=item=>Math.max(0,item.cost-(hasItem('coupon')&&item.cost>=3?1:0));
  const itemPrice=item=>state.frensForLife&&state.frenDiscountId===item.id
    ?Math.max(1,normalItemPrice(item)-2):normalItemPrice(item);
  const permanentMerchantItemBought=id=>
    (id==='clowninstinct'&&state.clownInstinct)||(id==='frensforlife'&&state.frensForLife)||(id==='bloodorange'&&state.bloodOrange)||
    (id==='catchgame'&&state.exp.catchGame)||(id==='liquidpain'&&state.exp.liquidPain)||
    (id==='dejaclown'&&state.exp.deja)||(id==='clownreviveal'&&state.exp.revive)||
    (id==='turtleegg'&&state.exp.turtleHatched) ||
(id==='counterfeitcoin'&&state.exp.counterfeit) ||
(id==='hermitcrabshell'&&state.exp.hermitSlots>=2);
  // === Merchant expansion: shared run state and item effects ===
  const newExpansionState = () => ({
    catchGame:false, refreshed:false, liquidPain:false, blindVisits:0,
    feeds:[], turtleAge:0,turtleHatched:false, diveAge:0, second:'',
    secondLocation:null, seen:new Set(), deja:false, dejaToday:false,
    revive:false, skipDays:0, future:new Map(), miniTime:0,
    miniNext:0, miniSpeed:0, miniLock:0, maskTime:0,
    crabHeld:false, crabX:0, crabY:0, aim:null, busy:false,

// New merchant expansion
tradeUsed:false,

pearlAbsorbed:0,
pearlRemainder:0,

counterfeit:false,

flipperDrain:0,

mantisCooldown:0,
mantisPunched:false,

blowfishUsed:false,
blowfishSlow:0,
originalSpecies:[],

inkPending:false,
inkRemaining:0,

hermitSlots:0
  });
  state.exp = newExpansionState();
  const answers = () => [state.species,state.exp.second].filter(Boolean);
  const isCorrect = guess => guess!=null && answers().includes(guess);
  const matchAnswer = guess => isCorrect(guess)?guess:
    (answers().find(answer=>similarEnough(guess,answer))||state.species);
  function removeExpansionItem(id){
    state.inventory=state.inventory.filter(x=>x!==id);
    refreshItemEffects();
  }
  function acquireEquipment(id){
    state.inventory.push(id);state.owned.add(id);
    if(id==='turtleegg')state.exp.turtleAge=0;
    if(id==='diveadvisor')state.exp.diveAge=0;
  }
  function reviveFromHealth(){
    if(!state.exp.revive||state.specialDay||state.hp>0)return false;
    state.exp.revive=false;
    state.inventory=[];changeCoins(-state.coins);
    refreshItemEffects();
    state.hp=Math.min(200,MAX_HP);setHp(state.hp);
    analyticsRunEvent("heal",{amount:state.hp,source:"Clown Reviveal"});
    merchantItemNotice('CLOWN REVIVEAL — 200 HP. Your loot is gone!');
    return true;
  }

  // Effects use the existing game frame loop; no extra animation loop.
  function expansionSpeed(dt){
    let factor=state.exp.turtleHatched ? .8 : 1;
    if (hasItem('suspiciousflippers')) {
    factor *= 0.7;
}
    if(hasItem('lightcarry')){
      const empty=Math.max(0,inventoryCapacity()-inventoryUsed());
      factor*=Math.max(.05,1-.06-.10*empty);
    }
    if(hasItem('miniaturiser')&&!state.specialDay){
      const e=state.exp;
      e.miniTime+=dt;
      if(e.miniTime>=e.miniLock)factor*=2.1;
      else {
        if(e.miniTime>=e.miniNext){
          e.miniNext=e.miniTime+rand(.7,2.1);
          e.miniSpeed=pick([0,0,.25,-.4,.6]);
        }
        factor*=e.miniSpeed;
      }
    }
    if (state.exp.blowfishSlow > 0) {
    factor *= 0.4;

    state.exp.blowfishSlow = Math.max(
        0,
        state.exp.blowfishSlow - dt
    );
}
if (state.exp.inkRemaining > 0) {
    factor = 0;

    state.exp.inkRemaining = Math.max(
        0,
        state.exp.inkRemaining - dt
    );

    ui.screen.classList.add(
        'cr-ink-insurance-active'
    );
} else {
    ui.screen.classList.remove(
        'cr-ink-insurance-active'
    );
}
    return factor;
  }
  function updateExpansionClues(dt){
    const move=hasItem('clownmovement'), drift=hasItem('triggermask'), pull=hasItem('crabtrak')&&state.exp.crabHeld;
    if(!move&&!drift&&!pull)return;
    if(!ui.inspect.hidden)return;
    for(const c of state.clues){
      if(move){
        c.photoTimer-=dt;
        if(c.photoTimer<=0){
          const choices=c.photos.filter(img=>img!==c.img);
          if(choices.length){
            c.img=pick(choices);c.element.style.backgroundImage='url('+JSON.stringify(c.img)+')';
          }
          c.photoTimer=rand(2,7);
        }
      }
      if(drift){
        c.turnTimer-=dt;
        if(c.turnTimer<=0){
          const a=rand(0,Math.PI*2);
          c.vx=Math.cos(a)*.045;c.vy=Math.sin(a)*.045;c.turnTimer=rand(2,7);
        }
        c.x+=c.vx*dt;c.y+=c.vy*dt;
        if(c.x<.04||c.x>.96)c.vx*=-1;
        if(c.y<.04||c.y>.96)c.vy*=-1;
      }
      if(pull){
        // Cursor is transformed into coordinates in the panned/zoomed reef.
        const dx=state.exp.crabX-c.x,dy=state.exp.crabY-c.y;
        const d=Math.hypot(dx,dy);
        if(d>.018){const step=Math.min(d-.018,.07*dt);c.x+=dx/d*step;c.y+=dy/d*step;}
      }
      if(drift||pull){
        c.x=Math.max(.04,Math.min(.96,c.x));c.y=Math.max(.04,Math.min(.96,c.y));
        c.element.style.left=c.x*100+'%';c.element.style.top=c.y*100+'%';
      }
    }
    if(drift||pull)updatePan();
  }
  function expansionPointer(event){
    const r=ui.world.getBoundingClientRect();
    state.exp.crabX=Math.max(0,Math.min(1,(event.clientX-r.left)/r.width));
    state.exp.crabY=Math.max(0,Math.min(1,(event.clientY-r.top)/r.height));
  }
  ui.reef.addEventListener('pointerdown',event=>{
    if(event.button!==1||!hasItem('crabtrak')||!merchantToolsAvailable())return;
    event.preventDefault();state.exp.crabHeld=true;expansionPointer(event);
  });
  ui.reef.addEventListener('auxclick',event=>{
    if(event.button===1&&state.running&&hasItem('crabtrak'))event.preventDefault();
  });
  window.addEventListener('pointerup',()=>{state.exp.crabHeld=false;});
  window.addEventListener('blur',()=>{state.exp.crabHeld=false;});

  // A shared overlay for the laser, turtle, Sock, Déjà Clown and skip sequence.
  const expansionScene=document.createElement('div');
  expansionScene.className='cr-expansion-scene';expansionScene.hidden=true;
  ui.screen.append(expansionScene);
  const railCross=document.createElement('div');
  railCross.className='cr-rail-cross';railCross.hidden=true;ui.reef.append(railCross);
  const railAudio=new Audio('horrormusic/railgun.mp3');railAudio.preload='none';
  const turtleAudio=new Audio('clownfps/fire.mp3');turtleAudio.preload='none';
  let expansionGeneration=0;
  function clearExpansionScene(){
    ++expansionGeneration;expansionScene.hidden=true;expansionScene.replaceChildren();
    expansionScene.className='cr-expansion-scene';railCross.hidden=true;
    railAudio.pause();railAudio.currentTime=0;turtleAudio.pause();
    expansionScene.onclick=null;
    state.exp.aim=null;state.exp.crabHeld=false;state.exp.busy=false;
  }
  function effectNode(className,text=''){
    const node=document.createElement('div');node.className=className;node.textContent=text;
    expansionScene.append(node);return node;
  }
  function beginExpansionScene(className){
    expansionScene.replaceChildren();expansionScene.hidden=false;
    expansionScene.className='cr-expansion-scene '+className;
    return ++expansionGeneration;
  }
  function effectAlive(g){return state.running&&g===expansionGeneration;}
  function showDeja(){
    if(!state.exp.deja||!state.exp.dejaToday)return;
    const g=beginExpansionScene('cr-deja-scene');
    effectNode('cr-deja-text','Déjà Clown');
    setTimeout(()=>{if(effectAlive(g))clearExpansionScene();},2900);
  }
  async function hatchTurtle(){
    const g=beginExpansionScene('cr-turtle-scene');
    const img=document.createElement('img');img.className='cr-turtle-hatch';
    img.src='horrormusic/turtle.png';img.alt='Turtle hatched';
    img.onerror=()=>{img.hidden=true;};expansionScene.append(img);
    effectNode('cr-turtle-text','Your turtle has hatched!');
    const deja=state.exp.deja&&state.exp.dejaToday;
    if(deja){expansionScene.classList.add('cr-deja-scene');effectNode('cr-deja-text','Déjà Clown');}
    play(turtleAudio);
    await wait(deja?2900:2200);
    if(effectAlive(g))clearExpansionScene();
  }
  async function sockEscape(){
    state.exp.busy=true;
    const g=beginExpansionScene('cr-sock-scene');
    removeExpansionItem('sock');
    stopAudio();await wait(3000);
    if(!effectAlive(g))return;
    expansionScene.classList.add('cr-sock-fade');await wait(450);
    if(!effectAlive(g))return;
    clearExpansionScene();
    if(state.specialDay){
      state.active=true;await revealDay(null,0,true);
    }else{
      finalDayEscape();
    }
  }

  function railClick(event){
    if(!hasItem('railgun')||!merchantToolsAvailable()||anemoneActive())return false;
    const r=ui.reef.getBoundingClientRect();
    const x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
    if(x<0||x>1||y<0||y>1)return false;
    if(state.exp.aim&&Math.hypot((x-state.exp.aim.x)*r.width,(y-state.exp.aim.y)*r.height)<55){
      fireRailgun();return true;
    }
    state.exp.aim={x,y};railCross.style.left=x*100+'%';railCross.style.top=y*100+'%';railCross.hidden=false;
    return true;
  }
  async function fireRailgun(){
    if(state.exp.busy||!state.exp.aim||!hasItem('railgun'))return;
    const target=state.exp.aim, reef=ui.reef.getBoundingClientRect();
    const fish=triggerShadow.getBoundingClientRect();
    // The blast fills most of the visible reef. An off-screen fish is safe.
    const hit=triggerShadow.classList.contains('cr-shadow-visible')&&
      fish.right>reef.left&&fish.left<reef.right&&fish.bottom>reef.top&&fish.top<reef.bottom;
    state.exp.busy=true;cancelAnimationFrame(state.raf);
    railCross.hidden=true;state.exp.aim=null;
    const g=beginExpansionScene('cr-rail-scene');
    const beam=effectNode('cr-rail-beam');
    beam.style.left=(reef.left+target.x*reef.width-ui.screen.getBoundingClientRect().left)+'px';
    beam.style.top=(reef.top+target.y*reef.height-ui.screen.getBoundingClientRect().top)+'px';
    const musicWasPlaying=!ui.music.paused;
    const otherSounds=[ui.music,introMusic,musicbox,forebodingMusic,niceMusic,endOfDayMusic,coinSpendSound,
      anemoneRestoreSound,triggerfishStep1,triggerfishStep2,...evilLaughSounds,catchupSound,...Object.values(sfx)];
    otherSounds.forEach(a=>a.pause());
    removeExpansionItem('railgun');updateNewMerchantUI();updateReturnButton();
    if(hit){
      state.distanceBonus+=999999-state.distance;state.distance=999999;
      triggerShadow.classList.remove('cr-shadow-visible');clearTimeout(shadowHideTimer);
      ui.distance.textContent='999999 m away';
    }
    // Audio ends naturally, or use a bounded fallback if the file is absent.
    const firedAt=performance.now();
    await new Promise(resolve=>{
      let done=false;let timer;
      const finish=()=>{if(done)return;done=true;clearTimeout(timer);
        railAudio.removeEventListener('ended',finish);railAudio.removeEventListener('error',finish);
        setTimeout(resolve,Math.max(0,2200-(performance.now()-firedAt)));};
      railAudio.addEventListener('ended',finish);railAudio.addEventListener('error',finish);
      timer=setTimeout(finish,30000);
      railAudio.currentTime=0;
      railAudio.play().catch(()=>setTimeout(finish,2200));
    });
    if(!effectAlive(g))return;
    clearExpansionScene();state.lastTick=0;
    if(hit)merchantItemNotice('DIRECT HIT — 999999 m!');
    else merchantItemNotice('The Triggerfish escaped the blast!');
    if(musicWasPlaying)play(ui.music,false);
    updateNewMerchantUI();updateReturnButton();
    if(state.active)state.raf=requestAnimationFrame(tick);
  }

  // Schedule ordinary primary species only when the classified files are bought.
  function prepareClownFiles(){
    for(let day=state.day+1;day<=49;day++){
      if(!state.exp.future.has(day))state.exp.future.set(day,pickWeightedSpecies().name);
    }
    const counts=new Map();
    for(let day=state.day+1;day<=49;day++){
      const name=state.exp.future.get(day);if(name)counts.set(name,(counts.get(name)||0)+1);
    }
    const list=[...counts].sort(()=>Math.random()-.5).slice(0,randomInt(3,4));
    const paper=document.createElement('div');paper.className='cr-files-paper';
    const title=document.createElement('strong');title.textContent='CLASSIFIED — THE CLOWN FILES';paper.append(title);
    for(const [name,count] of list){
      const row=document.createElement('p');row.textContent=name+'  ·  '+count;paper.append(row);
    }
    const note=document.createElement('small');note.textContent='Scheduled ordinary days; skips may change counts.';paper.append(note);
    // The shop remains visible. Click the paper to dismiss it early.
    const g=beginExpansionScene('cr-files-scene');expansionScene.append(paper);
    expansionScene.onclick=()=>{if(effectAlive(g))clearExpansionScene();};
    setTimeout(()=>{if(effectAlive(g))clearExpansionScene();},9000);
  }
  async function afterMerchant(){
    const g=++expansionGeneration;
    // Day 49's scripted theft and final encounter cannot be bypassed by boots.
    while(state.exp.skipDays>0&&state.day<48&&effectAlive(g)){
      state.exp.skipDays--;state.day++;
      expansionScene.hidden=false;expansionScene.className='cr-expansion-scene cr-zip-scene';
      for(const label of ['DAY '+state.day,'3','2','1','DIVE!']){
        expansionScene.replaceChildren();effectNode('cr-zip-text',label);
        await wait(125);if(!effectAlive(g))return;
      }
      state.exp.future.delete(state.day);
      if(state.day>=state.nextMerchantDay)state.nextMerchantDay=state.day+randomInt(2,3);
    }
    if(!effectAlive(g))return;
    state.exp.skipDays=0;clearExpansionScene();
    if(state.day===48){finalDayTheft();return;}
    state.day++;startDay();
  }

  // Ages count completed playable ordinary days, not duplicate special retries.
  function completeExpansionDay(){
    if(!state.specialDay){
      if(hasItem('diveadvisor'))state.exp.diveAge++;
      if(hasItem('turtleegg'))state.exp.turtleAge++;
    }
  }
  function beginExpansionDay(){
    const e=state.exp;
    e.flipperDrain = 0;

e.mantisCooldown = 0;
e.mantisPunched = false;

e.blowfishUsed = false;
e.blowfishSlow = 0;
e.originalSpecies = [];

e.inkRemaining = 0;

if (!state.specialDay && e.inkPending) {
    e.inkRemaining = 8;
    e.inkPending = false;
}

ui.screen.classList.remove('cr-ink-insurance-active');
    e.second='';e.secondLocation=null;e.dejaToday=false;e.crabHeld=false;
    e.miniTime=0;e.miniNext=0;e.miniSpeed=0;e.miniLock=rand(5,10);
    if(!state.specialDay){
      if(hasItem('diveadvisor')&&e.diveAge>=7)removeExpansionItem('diveadvisor');
      for(const feed of e.feeds){heal(40);feed.left--;}
      e.feeds=e.feeds.filter(feed=>feed.left>0);
      if(hasItem('sourliquorice'))applyDamage(40,'Sour Liquorice');
      if(hasItem('turtleegg')&&e.turtleAge>=12){
        e.turtleHatched=true;removeExpansionItem('turtleegg');
        // Countdown starts the hatching animation below.
        e.hatchToday=true;
      }
    }
  }

  function chooseFrenDiscount(exclude){
    const choices=state.shopItems.filter(item=>!item.sold&&item.id!==exclude&&normalItemPrice(item)>1&&!permanentMerchantItemBought(item.id)&&!hasItem(item.id));
    // If every remaining item costs 1 coin, it stays at the minimum.
    const remaining=choices.length?choices:state.shopItems.filter(item=>!item.sold&&item.id!==exclude&&!permanentMerchantItemBought(item.id)&&!hasItem(item.id));
    state.frenDiscountId=state.frensForLife&&remaining.length?remaining[randomInt(0,remaining.length-1)].id:null;
  }
  const randomInt = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
  let shopPurchaseAnimating = false;
  const coinHud = document.createElement('div'); coinHud.className='cr-coin-hud';
  const invButton = document.createElement('button'); invButton.type='button'; invButton.className='cr-inventory-button'; invButton.textContent='Your Inventory';
  const merchant = document.createElement('div'); merchant.className='cr-merchant-modal'; merchant.hidden=true;
  const inventoryModal = document.createElement('div'); inventoryModal.className='cr-merchant-modal cr-inventory-modal'; inventoryModal.hidden=true;
  const familyHint = document.createElement('div'); familyHint.className='cr-family-hint'; familyHint.hidden=true;
  let familyHintReady = false;
  let familyHintTimer = null;
  function updateFamilyHintVisibility() {
    familyHint.hidden = !(hasItem('family') && familyHintReady && state.running && state.active && !state.shopOpen && ui.overlay.hidden && !ui.curtain.classList.contains('cr-black'));
  }
  function hideFamilyHint() {
    familyHintReady = false;
    clearTimeout(familyHintTimer);
    familyHintTimer = null;
    familyHint.hidden = true;
  }
  ui.screen.append(coinHud,invButton,merchant,inventoryModal,familyHint);
  // Once-per-run emergency refuge; future restoration items can increment anemoneReturnsRemaining.
  const returnButton=document.createElement('button');
  returnButton.type='button';returnButton.className='cr-return-anemone';
  returnButton.textContent='Return to Anemone';returnButton.hidden=true;
  ui.screen.append(returnButton);
  // New merchant tools are local to Surviveal; the regular species selector is retained.
  const toolBar=document.createElement('div');toolBar.className='cr-item-tools';toolBar.hidden=true;
  const propPanel=document.createElement('div');propPanel.className='cr-item-prop';propPanel.hidden=true;
  const itemNotice=document.createElement('div');itemNotice.className='cr-item-notice';itemNotice.hidden=true;
  itemNotice.setAttribute('role','status');
  ui.reef.append(toolBar,propPanel);ui.screen.append(itemNotice);
  let propTimer=null,noticeTimer=null;
  const tools=new Map();
  function makeTool(id,icon,name){
    const el=document.createElement('button');el.type='button';el.className='cr-item-tool';
    el.textContent=icon;el.title=name;el.setAttribute('aria-label',name);el.hidden=true;
    el.addEventListener('click',()=>useMerchantTool(id));
    toolBar.append(el);tools.set(id,el);
  }
  makeTool('scrapbook','🖼','Use Scrapbook');
  makeTool('thesaurus','Aa','Use The Saurus');
  makeTool('emergencyflare','✷','Use Emergency Flare');
  makeTool(
    'blowfishblowout',
    '🐡',
    'Blowfish Blowout — 250 HP'
);
  toolBar.addEventListener('pointermove',event=>event.stopPropagation());
  toolBar.addEventListener('touchmove',event=>event.stopPropagation(),{passive:true});
  function merchantItemNotice(message){
    clearTimeout(noticeTimer);itemNotice.textContent=message;itemNotice.hidden=false;
    noticeTimer=setTimeout(()=>{itemNotice.hidden=true;noticeTimer=null;},2400);
  }
  function hideMerchantProp(){
    clearTimeout(propTimer);propTimer=null;propPanel.hidden=true;propPanel.replaceChildren();
    propPanel.className='cr-item-prop';
  }
  function showMerchantProp(kind,content){
    hideMerchantProp();
    propPanel.className='cr-item-prop cr-item-prop-'+kind;
    propPanel.append(content);propPanel.hidden=false;
    // Animate arrival, hold and departure once; no continuous rendering loop.
    propTimer=setTimeout(hideMerchantProp,5100);
  }
  function merchantToolsAvailable(){
    return state.running&&state.active&&!state.exp.busy&&!state.inventoryPaused&&!state.shopOpen&&inventoryModal.hidden&&ui.overlay.hidden&&ui.inspect.hidden;
  }
  function useBlowfishBlowout() {
    if (
        !merchantToolsAvailable() ||
        !hasItem('blowfishblowout') ||
        state.exp.blowfishUsed ||
        state.specialDay ||
        anemoneActive()
    ) return;

    if (state.hp <= 250) {
        merchantItemNotice(
            'Not enough HP to use Blowfish Blowout!'
        );

        return;
    }

    const original = [...answers()];

    const choices = available.filter(
        entry => !original.includes(entry.name)
    );

    if (choices.length < original.length) return;

    const selected = pick(choices);

    const other = original.length > 1
        ? pick(
            choices.filter(
                entry => entry.name !== selected.name
            )
        )
        : null;

    // Sacrifice exactly 250 HP.
    state.hp -= 250;
    setHp(state.hp);

    analyticsRunEvent('damage', {
        amount: 250,
        source: 'Blowfish Blowout'
    });

    state.exp.originalSpecies = original;
    state.exp.blowfishUsed = true;

    // Temporary slowdown.
    state.exp.blowfishSlow = 8;

    // Replace the species without resetting the day.
    state.species = selected.name;
    state.exp.second = other?.name || '';

    answers().forEach(
        name => state.exp.seen.add(name)
    );

    state.encounterLocation =
        window.clownSurvivealMap
            ?.sampleLocation(state.species) || null;

    state.exp.secondLocation = other
        ? window.clownSurvivealMap
            ?.sampleLocation(other.name) || null
        : null;

    // Remove information belonging to the old encounter.
    state.helperAnswers.clear();
    helperMessage.hidden = true;

    hideMerchantProp();

    ui.inspect.hidden = true;

    // Populate the reef with the replacement species.
    createClues(
        selected.imgs,
        other?.imgs || []
    );

    refreshItemEffects();

    ui.reef.animate([
        { opacity: 1 },
        { opacity: 0.2 },
        { opacity: 1 }
    ], {
        duration: 450
    });

    merchantItemNotice(
        'BLOWFISH BLOWOUT! New species encountered.'
    );

    updateNewMerchantUI();
} 
  function useMerchantTool(id){
    if(!merchantToolsAvailable()||!hasItem(id))return;
    if (id === 'blowfishblowout') {
    useBlowfishBlowout();
    return;
}
    if(id==='scrapbook'){
      const imgs=available.find(entry=>entry.name===state.species)?.imgs||[];
      const seen=new Set(state.clues.map(clue=>clue.img));
      const alternatives=imgs.filter(path=>!seen.has(path));
      const image=pick(alternatives.length?alternatives:imgs);
      if(!image)return;
      const photo=document.createElement('img');photo.src=image;photo.alt='Photograph of the correct clown';photo.draggable=false;
      showMerchantProp('photo',photo);
    }else if(id==='thesaurus'){
      const page=document.createElement('div');page.className='cr-saurus-page';
      page.textContent=answers().map(name=>name.trim().charAt(0).toUpperCase()).join(' / ');
      page.setAttribute('aria-label','First letter: '+page.textContent);
      showMerchantProp('saurus',page);
    }else if(id==='emergencyflare'){
      state.flareActive=true;
      ui.reef.classList.remove('cr-flare-flash');void ui.reef.offsetWidth;ui.reef.classList.add('cr-flare-flash');
    }else return;
    state.inventory=state.inventory.filter(item=>item!==id);
    refreshItemEffects();
  }
  // Personal Helper Fren uses the normal species dropdown.

const helperMessage = document.createElement('div');

helperMessage.className = 'cr-helper-message';
helperMessage.hidden = true;

helperMessage.setAttribute('role', 'status');

ui.guessPanel.append(helperMessage);

function showHelperAssessment() {
    if (
        !merchantToolsAvailable() ||
        !hasItem('personalhelperfren') ||
        !ui.guess.value
    ) {
        helperMessage.hidden = true;
        return;
    }

    const value = ui.guess.value;

    if (!state.helperAnswers.has(value)) {
        const correct = isCorrect(value);

        state.helperAnswers.set(
            value,
            Math.random() < 0.22 ? !correct : correct
        );
    }

    const agrees = state.helperAnswers.get(value);

    helperMessage.textContent = agrees
        ? "Your Personal Helper Friend agrees!"
        : "Your Personal Helper Friend doesn't think that that is correct";

    helperMessage.classList.toggle(
        'cr-helper-agrees',
        agrees
    );

    helperMessage.hidden = false;
}
  function updateNewMerchantUI(){
    const useHelper = hasItem('personalhelperfren');
    const usable = merchantToolsAvailable();

    if (!usable || !useHelper) {
        helperMessage.hidden = true;
    }
    for (const [id, button] of tools) {
    button.hidden = !usable || !hasItem(id);

    if (
        id === 'blowfishblowout' &&
        (
            state.exp.blowfishUsed ||
            state.specialDay
        )
    ) {
        button.hidden = true;
    }
}
    toolBar.hidden=!usable||![...tools.values()].some(button=>!button.hidden);
    const bright=hasItem('bloodlantern')||state.flareActive;
    ui.screen.classList.toggle('cr-full-reef-light',bright);
    // Remove the baked-in dark gradient as well as CSS darkness filters.
    if(state.reefImage){
      const background=bright?`url("${state.reefImage}")`:`linear-gradient(180deg, rgba(2,14,25,.38), rgba(0,0,0,.58)), url("${state.reefImage}")`;
      if(ui.world.style.backgroundImage!==background)ui.world.style.backgroundImage=background;
    }
  }
  // MotmotMaps uses the existing offline geographical data and the same location
  // is stored in the encounter history for the end-of-run map.
  const mapProp=document.createElement('div');mapProp.className='cr-countdown-map';mapProp.hidden=true;
  const mapPaper=document.createElement('div');mapPaper.className='cr-countdown-map-paper';
  const mapImage=document.createElement('img');mapImage.src='indopac.jpg';mapImage.alt='Indo-Pacific range clue';mapImage.draggable=false;
  const mapPin=document.createElement('span');mapPin.className='cr-countdown-map-pin';
  const secondMapPin=mapPin.cloneNode();secondMapPin.hidden=true;
  const mapHeading=document.createElement('div');mapHeading.className='cr-map-two-heading';mapHeading.hidden=true;
  mapHeading.textContent='one of these two locations';
  mapPaper.append(mapImage,mapPin,secondMapPin);mapProp.append(mapHeading,mapPaper);ui.overlay.append(mapProp);
  function openMotmotMap(){
    if(!hasItem('motmotmaps')||!state.encounterLocation)return;
    const [x,y]=state.encounterLocation;
    const other=state.exp.secondLocation;
    const {mapWidth,mapHeight,extendedWidth}=window.clownSurvivealMap;
    const paperWidth=x>=mapWidth||(other&&other[0]>=mapWidth)?extendedWidth:mapWidth;
    mapPaper.style.aspectRatio=paperWidth+'/'+mapHeight;
    mapImage.style.width=(mapWidth/paperWidth*100)+'%';
    mapPin.style.left=(x/paperWidth*100)+'%';mapPin.style.top=(y/mapHeight*100)+'%';
    secondMapPin.hidden=!other;mapHeading.hidden=!other;
    if(other){
      secondMapPin.style.left=(other[0]/paperWidth*100)+'%';
      secondMapPin.style.top=(other[1]/mapHeight*100)+'%';
    }
    mapProp.className='cr-countdown-map';mapProp.hidden=false;void mapProp.offsetWidth;
    mapProp.classList.add('cr-countdown-map-open');
  }
  function closeMotmotMap(animated){
    if(animated&&!mapProp.hidden){mapProp.classList.remove('cr-countdown-map-open');mapProp.classList.add('cr-countdown-map-close');}
    else{mapProp.hidden=true;mapProp.className='cr-countdown-map';}
  }
  function clearNewMerchantUI(){
    ui.screen.classList.remove('cr-ink-insurance-active');
    hideMerchantProp();closeMotmotMap(false);ui.reef.classList.remove('cr-flare-flash');
    helperMessage.hidden = true;
toolBar.hidden = true;
    clearTimeout(noticeTimer);noticeTimer=null;itemNotice.hidden=true;
  }

  const anemoneArtwork=document.createElement('img');
  anemoneArtwork.className='cr-anemone-art';anemoneArtwork.src='horrormusic/anemone.png';
  anemoneArtwork.alt='';anemoneArtwork.draggable=false;anemoneArtwork.hidden=true;
  ui.reef.append(anemoneArtwork);
  const anemoneMessage=document.createElement('div');
  anemoneMessage.className='cr-anemone-message';anemoneMessage.hidden=true;
  anemoneMessage.innerHTML='<strong>Back in the Anemone</strong><span>everything will be okay</span><small>+50HP</small>';
  ui.screen.append(anemoneMessage);
  const niceMusic=new Audio('horrormusic/nicemusic.mp3');niceMusic.loop=true;niceMusic.volume=.65;
  let anemoneTimer = null;
let anemoneFadeTimer = null;
  let anemoneMessageTimer = null;
  function anemoneActive(){return state.anemoneSafeUntil>0;}
  const anemoneRestoreSound = new Audio('christmas/sleighbell.mp3');
anemoneRestoreSound.volume = 0.8;

function restoreAnemone() {

    // Already available: do absolutely nothing.
    if (state.anemoneReturnsRemaining > 0) {
        return false;
    }

    // Restore exactly one use.
    state.anemoneReturnsRemaining = 1;

    updateReturnButton();

    // Play restoration sound.
    anemoneRestoreSound.pause();
    anemoneRestoreSound.currentTime = 0;

    anemoneRestoreSound.play().catch(() => {});

    // Create floating image.
    const image = document.createElement('img');

    image.src = 'horrormusic/items/anemone.png';
    image.className = 'cr-anemone-restore-animation';

    ui.screen.append(image);

    // Position it below the inventory button.
    const buttonRect = invButton.getBoundingClientRect();
    const screenRect = ui.screen.getBoundingClientRect();

    image.style.left =
        (buttonRect.left - screenRect.left + buttonRect.width / 2) + 'px';

    image.style.top =
        (buttonRect.bottom - screenRect.top + 95) + 'px';

    // Remove it after the animation.
    image.addEventListener('animationend', () => {
        image.remove();
    }, {once:true});

    setTimeout(() => image.remove(), 1600);

    return true;
}
  function updateReturnButton() {

    returnButton.hidden = !(
        state.running &&
        state.active &&
        !state.exp.busy &&
        !state.shopOpen &&
        state.anemoneReturnsRemaining > 0 &&
        !hasItem('mccullockdown') &&
        !anemoneActive() &&
        ui.overlay.hidden &&
        !ui.curtain.classList.contains('cr-black')
    );
}
  function stopAnemoneRefuge(resume=false){
    if(!anemoneActive())return;
    clearTimeout(anemoneTimer);anemoneTimer=null;
    state.anemoneSafeUntil=0;
    niceMusic.pause();niceMusic.currentTime=0;
    ui.screen.classList.remove('cr-anemone-refuge');
    clearTimeout(anemoneMessageTimer);anemoneMessageTimer=null;
    anemoneMessage.hidden = true;

clearTimeout(anemoneFadeTimer);
anemoneFadeTimer = null;

if (resume && state.running && state.active) {
    // Fade out the anemone over 1.2 seconds.
    anemoneArtwork.classList.add('cr-anemone-leaving');

    anemoneFadeTimer = setTimeout(() => {
        anemoneArtwork.hidden = true;
        anemoneArtwork.classList.remove('cr-anemone-leaving');
        anemoneFadeTimer = null;
    }, 1200);
} else {
    // Hide immediately if the game is ending.
    anemoneArtwork.hidden = true;
    anemoneArtwork.classList.remove('cr-anemone-leaving');
}
    // Resume at the original starting speed; in-day speed boosts are cleared.
    state.speedBoostUntil=0;state.lastTick=performance.now();
    if (resume && state.running && state.active) {

    // Push the triggerfish back by 4 metres.
    state.distanceBonus += 4;
    state.distance = state.anemonePausedDistance + 4;

    ui.distance.textContent =
        `${Math.ceil(state.distance)} m away`;

    // Resume normal horror music.
    ui.music.volume = 0;
    play(ui.music, false);

    // 70% chance of a jumpscare sound if the
    // triggerfish is 12 metres away or closer.
    if (state.distance <= 12 && Math.random() < 0.7) {

        analyticsRunEvent("jumpscare");
        sfx.jump.pause();
        sfx.jump.currentTime = 0;

        sfx.jump.play().catch(error => {
            console.warn('Jumpscare sound failed:', error);
        });
    }
}
    updateReturnButton();updateLantern();
  }
  returnButton.addEventListener('click',()=>{
    if (
    returnButton.hidden ||
    !state.running ||
    !state.active ||
    anemoneActive() ||
    state.anemoneReturnsRemaining < 1 ||
    hasItem('mccullockdown')
) return;
    state.anemoneReturnsRemaining--;
    state.anemonePausedDistance=state.distance;
    const refugeDuration = Math.max(1000,9000 + state.anemoneExtraDuration - (state.day===49?3000:0));

state.anemoneSafeUntil =
    performance.now() + refugeDuration;
    state.speedBoostUntil=0;
    ui.music.pause();
    for(const sound of [sfx.step1,sfx.step2,sfx.awful,sfx.jump]){sound.pause();sound.currentTime=0;}
    triggerShadow.classList.remove('cr-shadow-visible');
    ui.screen.style.setProperty('--cr-danger','0');
    ui.world.style.translate='0 0';
    ui.screen.classList.add('cr-anemone-refuge');
    clearTimeout(anemoneFadeTimer);
anemoneFadeTimer = null;
anemoneArtwork.classList.remove('cr-anemone-leaving');
anemoneMessage.querySelector('small').textContent =
    `+${state.anemoneHealAmount+(state.clownInstinct?500:0)}HP`;
    anemoneArtwork.hidden = false;
anemoneMessage.hidden = false;

// Restart the green text animation.
anemoneMessage.style.animation = 'none';
void anemoneMessage.offsetWidth;
anemoneMessage.style.animation = '';
    clearTimeout(anemoneMessageTimer);
    anemoneMessageTimer=setTimeout(()=>{anemoneMessage.hidden=true;anemoneMessageTimer=null;},3500);
    heal(state.anemoneHealAmount+(state.clownInstinct?500:0));
    play(niceMusic,false);
    updateReturnButton();updateLantern();
    anemoneTimer = setTimeout(
    () => stopAnemoneRefuge(true),
    refugeDuration
);
  });
  const merchantStyles=document.createElement('style'); merchantStyles.textContent=`
.cr-shop-card.cr-sold-out {
    position: relative;
    background: #050505;
    border: 2px solid #292929;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 125px;
    pointer-events: none;
}

.cr-sold-out-text {
    color: #ff2929;
    font-size: 25px;
    font-weight: 900;
    transform: rotate(-12deg);
    text-shadow: 0 0 9px rgba(255, 0, 0, 0.5);
}


/* Return to Anemone restoration animation */
.cr-anemone-restore-animation {
    position: absolute;

    width: 65px;
    height: 65px;

    object-fit: contain;

    transform: translateX(-50%);

    pointer-events: none;

    z-index: 300;

    animation: cr-anemone-restored 1.5s ease-out forwards;
}

@keyframes cr-anemone-restored {
    0% {
        opacity: 0;
        transform: translate(-50%, 15px) scale(0.65);
    }

    20% {
        opacity: 1;
    }

    75% {
        opacity: 0.9;
    }

    100% {
        opacity: 0;
        transform: translate(-50%, -95px) scale(0.4);
    }
}


.cr-anemone-art.cr-anemone-leaving {
    animation: cr-anemone-depart 1.2s ease-in forwards !important;
}

@keyframes cr-anemone-depart {
    from {
        opacity: 1;
    }

    to {
        opacity: 0;
    }
}

@keyframes cr-anemone-message-animation {
    0% {
        opacity: 0;
    }

    17% {
        opacity: 1;
    }

    75% {
        opacity: 1;
    }

    100% {
        opacity: 0;
    }
}

  /* Special death screen for running out of HP */
#clown-run-screen.cr-health-death #cr-death {
    background: #000;
    text-align: center;
}

#clown-run-screen.cr-health-death #cr-death-heading {
    color: #ff2020;
    font-size: clamp(48px, 9vw, 90px);
    font-weight: 900;
    text-shadow: 0 0 18px rgba(255, 0, 0, 0.35);
    animation: cr-health-death-appear 1.8s ease-out both;
}

#clown-run-screen.cr-health-death #cr-death-reason {
    color: #d0d0d0;
    font-size: 20px;
    margin: 10px 0 30px;
    animation: cr-health-death-appear 1.8s ease-out 0.5s both;
}

#clown-run-screen.cr-health-death #cr-death > p,
#clown-run-screen.cr-health-death #cr-run-map,
#clown-run-screen.cr-health-death #cr-restart,
#clown-run-screen.cr-health-death #cr-death-exit {
    animation: cr-health-death-appear 1.5s ease-out 1s both;
}

@keyframes cr-health-death-appear {
    from {
        opacity: 0;
        transform: translateY(15px);
    }

    to {
        opacity: 1;
        transform: translateY(0);
    }
}
    /* Day and triggerfish details occupy separate lines on the right. */
    #clown-run-screen .cr-hud{position:relative;min-height:76px;padding-top:43px;box-sizing:border-box;align-items:center;}
    #clown-run-screen #cr-day{position:absolute;right:8px;top:3px;white-space:nowrap;}
    #clown-run-screen .cr-enemy{position:absolute;right:8px;top:35px;white-space:nowrap;z-index:12;pointer-events:none;}
    #clown-run-screen .cr-health{position:absolute;top:6px;left:50%;transform:translateX(-50%);width:34%;max-width:380px;min-width:140px;margin:0;text-align:center;z-index:12;}
    @media(max-width:650px){#clown-run-screen .cr-hud{min-height:115px;padding-top:72px;}#clown-run-screen .cr-health{top:65px;width:55%;max-width:220px;}#clown-run-screen .cr-enemy strong{font-size:18px;}}
    .cr-coin-hud{position:absolute;top:12px;left:145px;z-index:75;color:#ffe08c;font-weight:800;background:#1c1026df;padding:8px 12px;border:1px solid #b38b48;border-radius:12px;display:flex;gap:7px;align-items:center}
    .cr-coin-hud img{width:24px;height:24px;object-fit:contain}
    .cr-coin-hud,.cr-inventory-button{transition:opacity .25s ease}
    /* Keep the wallet and inventory button above the merchant, without covering inventory details. */
    #clown-run-screen.cr-shop-hud .cr-coin-hud,
    #clown-run-screen.cr-shop-hud .cr-inventory-button{z-index:225}
    .cr-merchant-modal.cr-inventory-modal{z-index:250}
    .cr-merchant-modal.cr-shop-enter{animation:cr-merchant-enter .32s cubic-bezier(.2,.85,.25,1) both}
    .cr-merchant-modal.cr-shop-exit{animation:cr-merchant-exit .28s ease-in both;pointer-events:none}
    @keyframes cr-merchant-enter{from{transform:translateX(105%);opacity:.65}to{transform:translateX(0);opacity:1}}
    @keyframes cr-merchant-exit{from{transform:translateX(0);opacity:1}to{transform:translateX(-105%);opacity:.65}}

    .cr-hud-hidden{opacity:0!important;visibility:hidden!important;pointer-events:none!important}
    .cr-coin-particle{position:fixed!important;width:25px!important;height:25px!important;object-fit:contain;pointer-events:none;z-index:1000;animation:cr-coin-gain .75s ease-out forwards}
    .cr-coin-particle.cr-coin-loss{animation:cr-coin-loss .75s ease-in forwards}
    @keyframes cr-coin-gain{0%{transform:translate(var(--coin-x),48px) scale(.8);opacity:0}20%{opacity:1}100%{transform:translate(0,0) scale(.5);opacity:0}}
    @keyframes cr-coin-loss{0%{transform:translate(0,0) scale(.7);opacity:1}100%{transform:translate(var(--coin-x),52px) scale(.85);opacity:0}}
    .cr-inventory-button{position:absolute;top:12px;left:12px;z-index:76;background:#24182f;color:#fff2d4;border:1px solid #b38b48;border-radius:10px;padding:9px;cursor:pointer;font-weight:bold}
    .cr-merchant-modal[hidden],.cr-family-hint[hidden]{display:none!important}
    .cr-merchant-modal{position:absolute;inset:0;z-index:200;background:rgba(4,5,12,.96);color:#f4e6c9;display:flex;align-items:center;justify-content:center;overflow:auto;padding:20px;box-sizing:border-box}
    .cr-shop-panel{width:min(850px,100%);max-height:95%;overflow:auto;text-align:center}
    .cr-shop-panel h2{color:#f9cf74;font-size:clamp(24px,4vw,38px);margin:0 0 14px}
    .cr-shop-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:16px 0}
    .cr-shop-card{display:flex;flex-direction:column;align-items:center;min-height:260px;padding:12px 8px;border:2px solid #8b6d42;border-radius:13px;background:#221a24;gap:10px}
    .cr-shop-card strong{min-height:36px}.cr-shop-art{height:94px;width:90%;object-fit:contain;background:#17131b;border:1px dashed #685a48;border-radius:9px}
    .cr-shop-description{flex:1;font-size:13px;line-height:1.4}.cr-shop-cost{font-weight:800;color:#ffe08c}
    .cr-shop-panel button{cursor:pointer;padding:9px 14px;border-radius:8px;background:#d2a45d;color:#160d17;border:0;font-weight:800}
    .cr-shop-panel button:disabled{opacity:.45;cursor:not-allowed}.cr-shop-panel .cr-shop-close{background:#e8dfcd;margin-top:10px}
    /* A bought card fades away while its artwork flies into Your Inventory. */
    .cr-shop-card.cr-purchased{animation:cr-purchased-card-fade .7s ease-out both;pointer-events:none}
    @keyframes cr-purchased-card-fade{from{opacity:1;filter:blur(0)}to{opacity:0;filter:blur(2px)}}
    .cr-item-flying{position:fixed!important;z-index:10010!important;pointer-events:none!important;object-fit:contain!important;background:transparent!important;border:0!important;filter:drop-shadow(0 3px 9px #f3d48a88)}
    .cr-inline-coin{width:18px;height:18px;object-fit:contain;display:inline-block;vertical-align:-4px;margin:0 2px}
    .cr-heal-float{position:fixed;z-index:10020;pointer-events:none;color:#ff4d55;font-size:16px;font-weight:900;text-shadow:0 1px 4px #100;white-space:nowrap;animation:cr-heal-float-up 1.05s ease-out both}
    @keyframes cr-heal-float-up{0%{transform:translate(-50%,0) scale(.9);opacity:0}15%{opacity:1}70%{opacity:1}100%{transform:translate(-50%,-32px) scale(.75);opacity:0}}
    #clown-run-screen .cr-inventory-button{pointer-events:auto;touch-action:manipulation}
    .cr-inventory-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr))}
    .cr-inventory-card{min-height:290px;gap:8px}
    .cr-inventory-card .cr-shop-art{width:min(100%,180px);height:105px}
    .cr-inventory-card .cr-shop-description{flex:1}
    .cr-inventory-card button{width:100%;margin-top:auto}
    .cr-inventory-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
    .cr-inventory-grid button{min-height:55px}.cr-family-hint{position:absolute;bottom:18px;left:12px;z-index:78;background:#211b2bdf;color:#ffe4a2;padding:10px;border:1px solid #9a7e4d;border-radius:10px;max-width:250px}
    #clown-run-screen .cr-anemone-feedback{color:#aaffad!important;text-shadow:0 0 12px #4cf26d!important}
    .cr-return-anemone{position:absolute;left:12px;bottom:12px;z-index:80;background:#17465edc;color:#d7f5ff;border:1px solid #5aacc8;border-radius:9px;padding:10px 13px;font-weight:800;cursor:pointer;box-shadow:0 0 12px #2679a544}
    .cr-return-anemone[hidden],.cr-anemone-art[hidden],.cr-anemone-message[hidden]{display:none!important}
    /* Keep Family Tree above the button, with space between both controls. */
    #clown-run-screen:has(.cr-return-anemone:not([hidden])) .cr-family-hint{bottom:65px}
    .cr-anemone-art {
    position: absolute;
    left: 0;
    bottom: 0;

    width: 100%;
    height: 50%;

    object-fit: fill;
    object-position: center bottom;

    z-index: 11;
    pointer-events: none;

    opacity: 0;
    animation: cr-anemone-message-animation 3.5s ease both;
}
    @keyframes cr-anemone-arrive{to{opacity:1}}
    .cr-anemone-message{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);z-index:95;pointer-events:none;text-align:center;color:#8dff91;text-shadow:0 2px 9px #003f17,0 0 15px #001d0c;display:flex;flex-direction:column;gap:7px;animation:cr-anemone-message-animation 3.5s ease both}
    .cr-merchant-art{position:absolute;right:clamp(10px,3vw,35px);bottom:clamp(10px,3vh,30px);width:clamp(85px,15vw,180px);max-height:25%;object-fit:contain;pointer-events:none;z-index:1}
    .cr-shop-panel{position:relative;z-index:2}
    #clown-run-screen.cr-morpho #cr-world,#clown-run-screen.cr-morpho #cr-inspect-image{filter:invert(1)!important}
    #clown-run-screen.cr-morpho .cr-clue{filter:invert(1)!important}
    .cr-anemone-message strong{font-size:clamp(25px,5vw,52px);font-weight:900}
    .cr-anemone-message span{font-size:clamp(17px,3vw,27px)}
    .cr-anemone-message small{font-size:clamp(15px,2vw,20px)}
    #clown-run-screen.cr-anemone-refuge .cr-enemy{visibility:hidden!important}
    #clown-run-screen.cr-anemone-refuge #cr-world{filter:brightness(1.65) saturate(1.2)!important}
    #clown-run-screen.cr-anemone-refuge #cr-flashlight{display:none!important}
    #clown-run-screen.cr-anemone-refuge .cr-lantern-light{display:none!important}
    #clown-run-screen.cr-anemone-refuge .cr-clue{filter:brightness(1.35)!important}
    #clown-run-screen.cr-anemone-refuge #cr-trigger-shadow{visibility:hidden!important}
    #clown-run-screen.cr-anemone-refuge.cr-monochrome #cr-world{filter:brightness(1.65) saturate(1.2)!important}
    .cr-clue.cr-clue-glow{box-shadow:0 0 12px 8px #f8df5b66,0 0 28px 15px #f8df5b33!important}
    /* Cursor glow only over the reef during dark fifth days. */
    .cr-lantern-light{position:absolute;inset:0;z-index:6;pointer-events:none;opacity:0;transition:opacity .15s;background:radial-gradient(circle 150px at var(--cr-lantern-x,50%) var(--cr-lantern-y,50%),rgba(255,236,163,.28) 0%,rgba(255,221,126,.12) 40%,transparent 100%);mix-blend-mode:screen}
    #clown-run-screen.cr-lantern-on .cr-lantern-light{opacity:1}
    #clown-run-screen.cr-lantern-on:has(#cr-inspect:not([hidden])) .cr-lantern-light{opacity:0}
    #clown-run-screen:has(.cr-inventory-modal:not([hidden])) .cr-lantern-light{opacity:0}
    #clown-run-screen .cr-clue.cr-clown-hat{background-size:cover!important}
    /* Native option borders are browser-dependent; the selected option is also outlined. */
    #clown-run-screen option.cr-exact-hint{background:#554414!important;color:#ffe35c!important;font-weight:900!important;box-shadow:inset 0 0 10px 3px #ffe348!important;border:2px solid #ffe348!important}
    #clown-run-screen select.cr-exact-selected{outline:3px solid #ffdf3c;box-shadow:0 0 14px 4px #ffdf3c99}
    #cr-trigger-shadow.cr-spear-target{pointer-events:auto!important;cursor:crosshair;user-select:none;touch-action:manipulation}
    .cr-reef-brighter #cr-world{filter:brightness(1.18)!important}
    .cr-battery-light #cr-flashlight{background:radial-gradient(circle 210px at var(--fx,50%) var(--fy,50%),transparent 0,rgba(0,0,0,.05) 130px,rgba(0,0,0,.94) 290px)!important}
    @media(max-width:560px){.cr-shop-grid{gap:5px}.cr-shop-card{padding:8px 4px;min-height:270px}.cr-shop-art{height:65px}.cr-shop-description{font-size:11px}.cr-shop-panel button{padding:7px}}

    /* Day 49 finale is a self-contained overlay; existing UI remains unchanged. */
    .cr-finale-scene{position:absolute;inset:0;z-index:9999;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center;pointer-events:auto;color:#b40016}
    .cr-finale-scene[hidden]{display:none!important}
    .cr-finale-pile{position:absolute;left:50%;top:52%;width:1px;height:1px;z-index:2}
    .cr-finale-loot{position:absolute;width:clamp(55px,11vw,115px);height:clamp(55px,11vw,115px);object-fit:contain;left:0;top:0;filter:drop-shadow(0 3px 8px #222);transition:transform .5s ease,opacity .5s ease}
    .cr-finale-fish{position:absolute;width:clamp(180px,32vw,440px);height:auto;left:0;top:48%;z-index:5;pointer-events:none;transform:translate(-120vw,-50%);will-change:transform}
    .cr-finale-words{position:absolute;top:18%;width:94%;text-align:center;font-size:clamp(28px,6vw,74px);font-weight:1000;color:#bd0015;text-shadow:0 0 22px #740000;opacity:0;transition:opacity .7s ease;z-index:8}
    .cr-finale-title{font-size:clamp(75px,17vw,230px);font-weight:1000;letter-spacing:.05em;top:35%}
    .cr-finale-ben{position:absolute;width:clamp(110px,24vw,280px);height:auto;bottom:-35%;left:50%;opacity:0;transform:translateX(-50%);z-index:5;will-change:transform}
    .cr-finale-home{position:absolute;bottom:12%;left:50%;transform:translateX(-50%);font:700 17px sans-serif;padding:12px 20px;border:1px solid #a61a26;background:#220508;color:#fff;border-radius:7px;cursor:pointer;z-index:10}
  `;document.head.appendChild(merchantStyles);
  function updateCoins(){coinHud.replaceChildren();const icon=document.createElement('img');icon.src='horrormusic/coin.png';icon.alt='';icon.onerror=()=>icon.remove();coinHud.append(icon,document.createTextNode(String(state.coins)));}
  function setGameHudVisible(visible){coinHud.classList.toggle('cr-hud-hidden',!visible);invButton.classList.toggle('cr-hud-hidden',!visible);}
  setGameHudVisible(false);
  function animateCoinChange(amount){
    if(!amount || coinHud.classList.contains('cr-hud-hidden'))return;
    const rect=coinHud.getBoundingClientRect();
    const count=Math.min(2,Math.abs(amount));
    for(let i=0;i<count;i++){
      const particle=document.createElement('img');particle.src='horrormusic/coin.png';
      particle.className='cr-coin-particle'+(amount<0?' cr-coin-loss':'');
      particle.style.left=(rect.left+rect.width/2-12)+'px';
      particle.style.top=(rect.top+rect.height/2-12)+'px';
      particle.style.setProperty('--coin-x', (i===0?-14:14)+'px');
      document.body.appendChild(particle);
      particle.addEventListener('animationend',()=>particle.remove(),{once:true});
      setTimeout(()=>particle.remove(),1100);
    }
  }
  function changeCoins(amount){const before=state.coins;state.coins=Math.max(0,state.coins+amount);updateCoins();animateCoinChange(state.coins-before);}
  const coinSpendSound=new Audio('horrormusic/coinspend.mp3');coinSpendSound.preload='auto';
  function playCoinSpend(volume = 1) {
    coinSpendSound.pause();
    coinSpendSound.currentTime = 0;
    coinSpendSound.volume = volume;
    coinSpendSound.play().catch(console.warn);
}
  let analyticsRunId=null, analyticsRunStarted=0, analyticsDayStarted=0, analyticsLastGuess=null;
  const analyticsRunEvent=(kind,data={})=>{if(analyticsRunId)window.clownAnalytics?.record("surviveal",kind,{...data,session:analyticsRunId,day:state.day,special:!!state.specialDay});};
  function analyticsFinishRun(outcome){if(!analyticsRunId)return;analyticsRunEvent("runEnd",{outcome,durationMs:Math.max(0,Date.now()-analyticsRunStarted)});analyticsRunId=null;}
  function applyDamage(amount, analyticsSource="Other damage"){
    if(state.specialDay)return 0;
    let damage=Math.max(0,Math.round(amount));
    if(hasItem('armour'))damage=Math.round(damage*.8);
    if(hasItem('converter') && damage>0){
      state.inventory=state.inventory.filter(x=>x!=='converter');
      heal(damage);refreshItemEffects();
      return 0;
    }
    let pearlBlocked = 0;
let pearlRemainder = state.exp.pearlRemainder;

if (hasItem('blackpearl') && damage > 0) {
    const absorption = damage * 0.10 + pearlRemainder;

    pearlBlocked = Math.floor(absorption + 0.0000001);
    pearlRemainder = Math.max(0, absorption - pearlBlocked);

    damage -= pearlBlocked;
}
    if(damage>0&&state.hp>0&&damage>=state.hp&&hasItem('defibrillator')){
      state.inventory=state.inventory.filter(id=>id!=='defibrillator');
      merchantItemNotice('Defibrillator saved you!');
      refreshItemEffects();
      return 0;
    }

    if (hasItem('blackpearl')) {
    state.exp.pearlAbsorbed += pearlBlocked;
    state.exp.pearlRemainder = pearlRemainder;
}
    const analyticsBefore=state.hp;
    state.hp=Math.max(0,state.hp-damage);
    if(analyticsBefore>state.hp)analyticsRunEvent("damage",{amount:analyticsBefore-state.hp,source:analyticsSource});
    setHp(state.hp);
    reviveFromHealth();
    return damage;
  }
  function animateHealing(amount){
    if(amount<=0||!state.running)return;
    const track=ui.fill.parentElement;
    if(!track)return;
    const rect=track.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const number=document.createElement('span');
    number.className='cr-heal-float';number.textContent=String(amount);
    number.style.left=(rect.left+rect.width/2)+'px';
    number.style.top=(rect.bottom+8)+'px';
    document.body.appendChild(number);
    number.addEventListener('animationend',()=>number.remove(),{once:true});
    setTimeout(()=>number.remove(),1500);
  }
  function heal(amount){
    if(state.specialDay)return;
    const before=state.hp;
    state.hp=Math.min(MAX_HP,state.hp+Math.max(0,Math.round(amount)));
    setHp(state.hp);
    animateHealing(state.hp-before);
    if(state.hp>before)analyticsRunEvent("heal",{amount:state.hp-before});
  }
  // Equipment pushes the triggerfish away each day for as long as it stays in inventory.
  // These bonuses stack, and discarding equipment removes the bonus immediately.
  function ownedDistanceBonus() {
    return (
        (hasItem('gloves') ? 10 : 0) +
        (hasItem('basket') ? 25 : 0) +
        (hasItem('beanie') ? 4 : 0) +
        (hasItem('puppet') ? 5 : 0) +
        (hasItem('csgloves') ? state.csGlovesDistance : 0) +
        (hasItem('cursed') ? 30 : 0) +
        (hasItem('balaclowna') ? 35 : 0) +
        (hasItem('glovehat') ? 45 : 0)
    );
}
  function syncOwnedDistanceBonus(){
    const newBonus=ownedDistanceBonus();
    const difference=newBonus-(state.heldDistanceBonus||0);
    state.heldDistanceBonus=newBonus;
    if(state.active && difference){
      state.distanceBonus+=difference;
      state.distance=Math.max(0,state.distance+difference);
      const distanceText = `${Math.ceil(state.distance)} m away`;

if (ui.distance.textContent !== distanceText) {
    ui.distance.textContent = distanceText;
}
    }
  }
  function itemDescription(item) {
    const desc = document.createElement('p');
    desc.className = 'cr-shop-desc';
    desc.textContent = item.desc || '';
    return desc;
}
  function itemArtwork(item) {
    const img = document.createElement('img');

    img.className = 'cr-shop-art';
    img.alt = `${item.name} artwork`;

    const extensions = ['png', 'jpg', 'jpeg'];
    const basePath = `horrormusic/items/${item.id}`;

    let index = 0;

    img.onerror = () => {
        console.warn('Image not found:', img.src);

        index++;

        if (index < extensions.length) {
            img.src = `${basePath}.${extensions[index]}`;
        } else {
            console.error('No image found for item:', item.id);
            img.onerror = null;
            img.removeAttribute('src');
            img.alt = 'Item image coming soon';
        }
    };

    img.onload = () => {
        console.log('Item image loaded:', img.src);
    };

    img.src = `${basePath}.${extensions[0]}`;

    return img;
}
  async function animatePurchasedItem(card,art){
    // The real card fades; a separate copy of the image stays opaque and flies away.
    const from=art.getBoundingClientRect();
    const target=invButton.getBoundingClientRect();
    const flying=art.cloneNode(true);
    flying.className='cr-item-flying';
    flying.style.left=from.left+'px';flying.style.top=from.top+'px';
    flying.style.width=from.width+'px';flying.style.height=from.height+'px';
    document.body.appendChild(flying);
    art.style.visibility='hidden';
    card.classList.add('cr-purchased');
    const dx=target.left+target.width/2-(from.left+from.width/2);
    const dy=target.top+target.height/2-(from.top+from.height/2);
    const controlX=dx*.58;
    const controlY=Math.min(dy,0)-100;
    const frames=[];
    for(let i=0;i<=10;i++){
      const t=i/10, one=1-t;
      const x=2*one*t*controlX+t*t*dx;
      const y=2*one*t*controlY+t*t*dy;
      frames.push({offset:t,transform:`translate(${x}px,${y}px) scale(${1-.65*t})`,opacity:t<.7?1:Math.max(0,1-(t-.7)/.3)});
    }
    try{
      if(typeof flying.animate==='function'){
        const animation=flying.animate(frames,{duration:850,easing:'cubic-bezier(.2,.65,.15,1)',fill:'forwards'});
        await animation.finished.catch(()=>{});
      } else await new Promise(resolve=>setTimeout(resolve,850));
    } finally {flying.remove();}
  }
  // The lantern glow is a separate layer, so inspected images stay unchanged.
  const lanternLight=document.createElement('div');
  lanternLight.className='cr-lantern-light';
  ui.screen.appendChild(lanternLight);
  ui.screen.addEventListener('pointermove',event=>{
    if(!state.active||!state.dark||!hasItem('lantern')||!ui.inspect.hidden)return;
    const rect=ui.screen.getBoundingClientRect();
    lanternLight.style.setProperty('--cr-lantern-x',`${(event.clientX-rect.left)/rect.width*100}%`);
    lanternLight.style.setProperty('--cr-lantern-y',`${(event.clientY-rect.top)/rect.height*100}%`);
  });
  function updateLantern(){
    ui.screen.classList.toggle('cr-lantern-on',!anemoneActive()&&state.active&&state.dark&&hasItem('lantern')&&ui.inspect.hidden&&inventoryModal.hidden);
  }
  // Silhouette clicks are counted only while it is genuinely visible.
  triggerShadow.addEventListener('pointerdown',event=>{
    if(event.button!==0||state.exp.busy||!state.active||!hasItem('spear')||!triggerShadow.classList.contains('cr-shadow-visible')||!ui.inspect.hidden||!inventoryModal.hidden)return;
    event.stopPropagation();event.preventDefault();
    const now=performance.now();
    if(now-state.spearLastClick>1800)state.spearClicks=0;
    state.spearLastClick=now;
    if(++state.spearClicks>=2){
      state.spearClicks=0;
      state.distanceBonus+=3;state.distance+=3;
      ui.distance.textContent=`${Math.ceil(state.distance)} m away`;
      // No further attacks on a silhouette once it is out of range.
      if(state.distance>=7)triggerShadow.classList.remove('cr-shadow-visible');
    }
  });
  function applyItem(item){
    switch(item.id){
      case 'bluefinbuffs':
    heal(700);
    break;

case 'candyclown': {
    const amount = Math.random() < 0.5 ? 90 : 210;

    heal(amount);
    break;
}

case 'counterfeitcoin':
    changeCoins(8);
    state.exp.counterfeit = true;
    break;

case 'hermitcrabshell':
    state.exp.hermitSlots++;
    break;
      case 'phytofeed':heal(150);break;
      case 'zoofeed':state.exp.feeds.push({left:4});break;
      case 'catchgame':state.exp.catchGame=true;break;
      case 'liquidpain':{
        state.exp.liquidPain=true;
        const lost=Math.max(0,state.hp-1);state.hp=1;setHp(state.hp);
        if(lost)analyticsRunEvent("damage",{amount:lost,source:"Liquid Pain"});
        break;
      }
      case 'blindfold':state.exp.blindVisits+=2;changeCoins(11);break;
      case 'dejaclown':state.exp.deja=true;break;
      case 'clownreviveal':state.exp.revive=true;break;
      case 'zipboots':state.exp.skipDays+=2;break;
      case 'clownfiles':prepareClownFiles();break;
      case 'clowninstinct': state.clownInstinct=true;restoreAnemone();break;
      case 'frensforlife': state.frensForLife=true;chooseFrenDiscount(item.id);break;
      case 'bloodorange': state.bloodOrange=true;heal(MAX_HP);break;

case 'anemonefood':state.anemoneFoodBought=true;state.anemoneExtraDuration+=randomInt(1,5)*1000;break;
case 'giftbasket':{
    const reward=randomInt(0,2);
    if(reward===0)restoreAnemone();
    else if(reward===1)heal(850);
    else if(state.day<49){state.giftDistanceBonus+=10;state.distanceBonus+=10;state.distance+=10;ui.distance.textContent=`${Math.ceil(state.distance)} m away`;}
    break;
}
case 'anemonebud':
    restoreAnemone();
    break;

case 'anemoneplankton':
    if (Math.random() < 0.5) {
        restoreAnemone();
    }
    break;

case 'anemoneenjoyer':
    state.anemoneExtraDuration += 3000;
    break;

case 'anemonesupport':
    state.anemoneHealAmount = 1000;
    break;

      // Gloves, Basket of Gloves and Black Beanie work while held,
      // including at the start of every subsequent day.
      case 'bandaid':heal(300);break;
      case 'plaster':heal(150);break;
      case 'seasalt':heal(150);break;
      case 'algae':heal(200);break;
      case 'pellets':heal(200);break;
      case 'pill':heal(MAX_HP);break;
      case 'food':if(Math.random()<0.5)heal(800);else applyDamage(400,"Food");break;
      case 'slot':state.extraSlots=Math.min(2,state.extraSlots+1);state.extraSlotsBought++;break;
      case 'beets':MAX_HP+=600;setHp(state.hp);break;
      case 'strawberry':heal(Math.round(MAX_HP*.5));break;
      case 'cookie':changeCoins(randomInt(0,5));break;
      case 'kash':changeCoins(randomInt(0,4));heal(randomInt(10,200));break;
      case 'beans':state.mungNextDay=true;break;
      case 'barrel':{
        const pool=barrelPool().filter(x=>!permanentMerchantItemBought(x.id));
        if(pool.length)acquireEquipment(pick(pool).id);
        break;
      }
    }
    refreshItemEffects();
  }
  function refreshItemEffects(){
    if (!hasItem('blackpearl')) {
    state.exp.pearlAbsorbed = 0;
    state.exp.pearlRemainder = 0;
}
    updateReturnButton();
    // Cursed Gloves' maximum-HP penalty lasts only while equipped.
    const penalty=hasItem('cursed')?2000:0;
    if(state.maxHpPenalty!==penalty){
      MAX_HP+=state.maxHpPenalty-penalty;
      state.maxHpPenalty=penalty;
      const analyticsBefore=state.hp;
      state.hp=Math.min(state.hp,MAX_HP);
      if(analyticsBefore>state.hp)analyticsRunEvent("damage",{amount:analyticsBefore-state.hp,source:"Maximum HP penalty"});
      setHp(state.hp);
    }
    syncOwnedDistanceBonus();
    ui.screen.classList.toggle('cr-reef-brighter',hasItem('goggles'));
    ui.screen.classList.toggle('cr-battery-light',hasItem('batteries'));
    ui.screen.classList.toggle('cr-monochrome',(state.day===49||(state.day%7===0&&!hasItem('reefheal')&&!hasItem('sketchygoggles'))));
    ui.screen.classList.toggle('cr-morpho',state.day%7===0&&state.day!==49&&!hasItem('reefheal')&&hasItem('sketchygoggles'));
    if(state.specialDay)ui.screen.classList.remove('cr-monochrome','cr-morpho');
    for(const clue of state.clues) if(clue.element)clue.element.classList.toggle('cr-clue-glow',hasItem('helmet'));
    triggerShadow.classList.toggle(
    'cr-spear-target',
    hasItem('spear') || hasItem('mantisshrimpbuddy')
);  
    updateLantern();
    refreshSpeciesHints();
    updateNewMerchantUI();
  }
  function refreshSpeciesHints(){
    const correct=state.species;
    if(!correct)return;
    const hints=new Map();
    const exactHints=new Set();
    const mark=(name,symbol)=>{if(name&&name!==undefined)hints.set(name,symbol);};
    if(hasItem('book')){
      answers().forEach(name=>mark(name,'★'));
      const others=available.map(x=>x.name).filter(x=>!answers().includes(x)).sort(()=>Math.random()-.5).slice(0,10-answers().length);
      others.forEach(name=>mark(name,'★'));
    }
    if(hasItem('clyde')){
      const others=available.map(x=>x.name).filter(x=>!answers().includes(x)&&!hints.has(x)).sort(()=>Math.random()-.5).slice(0,7);
      others.forEach(name=>mark(name,'✖'));
    }
    for(const correct of answers()){
    const lower=correct.toLowerCase();
    const exact=(condition)=>{if(condition){mark(correct,'★');exactHints.add(correct);}};
    exact(hasItem('saddle')&&['ephippium','polymnus','sebae','annamensis','laticlavius'].some(x=>lower.includes(x)));
    exact(hasItem('degree')&&['allardi','fuscocaudatus','chrysogaster','latifaciatus'].some(x=>lower.includes(x)));
    exact(hasItem('beanie')&&lower.includes('barberi'));
    exact(hasItem('ketchup')&&['barberi','frenatus','melanopus','ephippium','rubrocinctus'].some(x=>lower.includes(x)));
    exact(hasItem('skunkspray')&&['akallopisos','pacificus','perideraion','sandarancinos'].some(x=>lower.includes(x)));
    exact(hasItem('orb')&&['chrysopterus','maohiensis'].some(x=>lower.includes(x)));
    }
    for(const option of ui.guess.options){
      const symbol=hints.get(option.value);
      option.textContent=(symbol?symbol+' ':'')+option.value;
      option.style.color=symbol==='✖'?'#e64b4b':symbol?'#c79700':'';
      option.style.fontWeight=symbol?'bold':'';
      option.classList.toggle('cr-exact-hint',exactHints.has(option.value));
    }
    ui.guess.classList.toggle('cr-exact-selected',exactHints.has(ui.guess.value));
    if(hasItem('family')){
      const raw=clownfishGuide[correct]?.similarSpecies;
      const candidates=(Array.isArray(raw)?raw:typeof raw==='string'?raw.split(/[,;/\n]|\band\b/i):[])
        .map(x=>String(x).trim()).filter(Boolean);
      const allNames=available.map(x=>x.name).filter(Boolean);
      const hintName=Math.random()<0.20 ? pick(allNames) : pick([correct,...candidates]);
      familyHint.textContent='Family Tree: '+hintName;
    }
    updateFamilyHintVisibility();
  }
  function tradeChoices(id) {
    const original = ITEMS.find(item => item.id === id);

    if (!original || id === 'tradeagreement') {
        return [];
    }

    const remaining = state.inventory.filter(
        entry => entry !== id
    );

    return ITEMS.filter(item =>
        !item.immediate &&
        item.id !== id &&
        !hasItem(item.id) &&
        !permanentMerchantItemBought(item.id) &&
        item.cost >= original.cost &&
        inventoryFits([...remaining, item.id])
    );
}

function exchangeMerchantItem(id) {
    if (
        !state.shopOpen ||
        state.active ||
        shopPurchaseAnimating ||
        !hasItem('tradeagreement') ||
        !hasItem(id) ||
        state.exp.tradeUsed
    ) return;

    const choices = tradeChoices(id);

    if (!choices.length) return;

    const original = ITEMS.find(item => item.id === id);
    const replacement = pick(choices);

    state.exp.tradeUsed = true;

    state.inventory = state.inventory.filter(
        entry => entry !== id
    );

    refreshItemEffects();

    acquireEquipment(replacement.id);
    applyItem(replacement);

    playCoinSpend();

    renderInventory();
    renderShop();

    merchantItemNotice(
        `${original.name} traded for ${replacement.name}!`
    );
}
  function renderInventory(){
    inventoryModal.replaceChildren();
    const panel=document.createElement('div');panel.className='cr-shop-panel';
    const heading=document.createElement('h2');heading.textContent=`Your Inventory (${inventoryUsed()}/${inventoryCapacity()})`;panel.append(heading);
    if (state.exp.hermitSlots > 0) {
    const shellInfo = document.createElement('p');

    shellInfo.className = 'cr-shell-info';

    shellInfo.textContent =
        `🐚 ${state.exp.hermitSlots} restricted inventory ` +
        `slot${state.exp.hermitSlots === 1 ? '' : 's'} ` +
        `for items worth 3 coins or less.`;

    panel.append(shellInfo);
}
    const grid=document.createElement('div');grid.className='cr-inventory-grid';
    for(const id of state.inventory){
      const item=ITEMS.find(x=>x.id===id);
      if(!item)continue;
      const card=document.createElement('div');card.className='cr-shop-card cr-inventory-card';
      const name=document.createElement('strong');name.textContent=item.name;
      const discard=document.createElement('button');discard.type='button';discard.textContent='Discard Item';
      // Items cannot be discarded during active gameplay.
const canDiscard = !state.active;

discard.disabled = !canDiscard;

if (!canDiscard) {
    discard.textContent = 'Cannot Discard During Day';
    discard.style.opacity = '0.45';
    discard.style.cursor = 'not-allowed';
}
      discard.onclick=()=>{
    if (state.active) return;
        const refund = hasItem('pricetag')
    ? Math.max(0, item.cost - 1)
    : 0;

const pearlHealing = id === 'blackpearl'
    ? state.exp.pearlAbsorbed * 2
    : 0;

state.inventory = state.inventory.filter(x => x !== id);

if (pearlHealing > 0) {
    heal(pearlHealing);

    merchantItemNotice(
        `Black Pearl released ${pearlHealing} HP!`
    );
}
        if(refund)changeCoins(refund);
        refreshItemEffects();
        if(state.shopOpen && !shopPurchaseAnimating)renderShop();
        renderInventory();
      };
      if(id==='railgun')name.textContent+=' (2 slots)';
      if (id === 'blackpearl') {
    name.textContent +=
        ` · ${state.exp.pearlAbsorbed * 2} HP stored`;
}
      if(id==='turtleegg')name.textContent+=' · '+Math.max(0,12-state.exp.turtleAge)+' days left';
      if(id==='diveadvisor')name.textContent+=' · '+Math.max(0,7-state.exp.diveAge)+' days left';
      card.append(
    name,
    itemArtwork(item),
    itemDescription(item),
    discard
);

if (
    state.shopOpen &&
    hasItem('tradeagreement') &&
    id !== 'tradeagreement'
) {
    const trade = document.createElement('button');

    trade.type = 'button';
    trade.className = 'cr-trade-button';

    trade.textContent = state.exp.tradeUsed
        ? 'Trade already used'
        : 'Exchange Item';

    trade.disabled =
        state.exp.tradeUsed ||
        shopPurchaseAnimating ||
        tradeChoices(id).length === 0;

    trade.onclick = () => exchangeMerchantItem(id);

    card.append(trade);
}

grid.append(card);
    }
    if(!state.inventory.length){const p=document.createElement('p');p.textContent='Your inventory is empty.';grid.append(p);}
    panel.append(grid);
    const close=document.createElement('button');close.className='cr-shop-close';close.textContent='Close Inventory';
    close.onclick=()=>{
      inventoryModal.hidden=true;
      if(state.inventoryPaused && state.running && state.active){
        state.inventoryPaused=false;state.lastTick=0;state.raf=requestAnimationFrame(tick);
      } else state.inventoryPaused=false;
      updateNewMerchantUI();
    };
    panel.append(close);inventoryModal.append(panel);
  }
  invButton.addEventListener('click',()=>{
    // Visibility is the rule: result screen, merchant and active day are all allowed.
    if(!state.running||state.exp.busy||invButton.classList.contains('cr-hud-hidden')||inventoryModal.hidden===false)return;
    if(state.active && !state.inventoryPaused){state.inventoryPaused=true;cancelAnimationFrame(state.raf);}
    renderInventory();inventoryModal.hidden=false;updateNewMerchantUI();
  });



  function renderShop(){
    merchant.replaceChildren();const panel=document.createElement('div');panel.className='cr-shop-panel';
    const heading=document.createElement('h2');heading.textContent='THE MERCHANT';
    const wallet=document.createElement('p');wallet.textContent=`You have ${state.coins} Clown Coins · Inventory ${inventoryUsed()}/${inventoryCapacity()}`;
    const grid=document.createElement('div');grid.className='cr-shop-grid';
    for(const item of state.shopItems){
      const card=document.createElement('div');card.className='cr-shop-card';
      if(item.sold){
  card.classList.add('cr-sold-out');

  const soldText=document.createElement('span');
  soldText.className='cr-sold-out-text';
  soldText.textContent='Sold Out!';

  card.append(soldText);
  grid.append(card);
  continue;
}
      const name=document.createElement('strong');name.textContent=item.name;
      const desc = document.createElement('p');
desc.className = 'cr-shop-desc';
desc.textContent = item.desc || '';
      const cost=document.createElement('div');cost.className='cr-shop-cost';cost.textContent=`🪙 ${itemPrice(item)} Clown Coins`;
      if(state.frensForLife&&state.frenDiscountId===item.id){
        const discount=document.createElement('small');discount.className='cr-fren-discount';discount.textContent='Fren Discount';
        if(itemPrice(item)<normalItemPrice(item)){
          const previous=document.createElement('s');previous.textContent=normalItemPrice(item)+' coins';
          cost.prepend(previous,document.createTextNode(' '));
        }
        cost.append(discount);
      }
      const buy=document.createElement('button');buy.textContent='Buy';
      buy.disabled=permanentMerchantItemBought(item.id)||hasItem(item.id)||(item.id==='anemonefood'&&state.anemoneFoodBought)||state.coins<itemPrice(item)||((!item.immediate&&!fitsItem(item))||(item.id==='barrel'&&!barrelPool().some(x=>!permanentMerchantItemBought(x.id))))||(item.id==='slot'&&state.extraSlotsBought>=2);
      const art=itemArtwork(item);
      buy.onclick=async()=>{
        if(item.sold||permanentMerchantItemBought(item.id)||hasItem(item.id)||(item.id==='anemonefood'&&state.anemoneFoodBought)||shopPurchaseAnimating||!state.shopOpen||state.coins<itemPrice(item)||((!item.immediate&&!fitsItem(item))||(item.id==='barrel'&&!barrelPool().some(x=>!permanentMerchantItemBought(x.id))))||(item.id==='slot'&&state.extraSlotsBought>=2))return;
        shopPurchaseAnimating=true;
        buy.disabled=true;
        const price=itemPrice(item);
        changeCoins(-price);
        analyticsRunEvent("purchase",{item:item.name,price});
        playCoinSpend();
        if(!item.immediate)acquireEquipment(item.id);
        applyItem(item);
        if(state.hp<=0){endRun('health');return;}
        item.sold=true;
        try{await animatePurchasedItem(card,art);}
        finally{shopPurchaseAnimating=false;if(state.shopOpen)renderShop();}
      };
      card.append(name,art,desc,cost,buy);grid.append(card);
    }
    if(!state.shopItems.length){const p=document.createElement('p');p.textContent='Sold out!';grid.append(p);}
    const leave=document.createElement('button');leave.className='cr-shop-close';leave.textContent='Leave Merchant / Next Day';leave.onclick=()=>{
      if(shopPurchaseAnimating||merchant.classList.contains('cr-shop-exit'))return;
      leave.disabled=true;
      merchant.classList.remove('cr-shop-enter');
      merchant.classList.add('cr-shop-exit');
      setTimeout(()=>{
        merchant.hidden=true;
        merchant.classList.remove('cr-shop-exit');
        ui.screen.classList.remove('cr-shop-hud');
        state.shopOpen=false;
        afterMerchant();
      },290);
    };
    if(state.exp.catchGame){
      const refresh=document.createElement('button');refresh.className='cr-shop-close';
      refresh.textContent=state.exp.refreshed?'Shop already refreshed':'Refresh shop — 1 coin';
      refresh.disabled=state.exp.refreshed||state.coins<1;
      refresh.onclick=()=>{
        if(shopPurchaseAnimating||!state.shopOpen||state.exp.refreshed||state.coins<1)return;
        state.exp.refreshed=true;changeCoins(-1);playCoinSpend();rollExpansionShop();
      };
      panel.append(heading,wallet,grid,refresh,leave);
    }else panel.append(heading,wallet,grid,leave);
    merchant.append(panel);
    const merchantArt=document.createElement('img');merchantArt.className='cr-merchant-art';merchantArt.src='horrormusic/merchant.png';merchantArt.alt='';merchantArt.draggable=false;merchant.append(merchantArt);
  }
  function rollExpansionShop(){
    const eligible = ITEMS.filter(item => {
    if (hasItem(item.id)||permanentMerchantItemBought(item.id)) return false;
    if (item.id==='anemonefood'&&state.anemoneFoodBought) return false;

    if (item.id === 'slot' && state.extraSlotsBought >= 2)
        return false;

    if (
        item.id === 'barrel' &&
        !barrelPool().some(other=>!permanentMerchantItemBought(other.id))
    ) return false;

    // Anemone Bud only appears when restoration is needed.
    if (
        item.id === 'anemonebud' &&
        state.anemoneReturnsRemaining > 0
    ) return false;

    // Mccul-lockdown only appears when Return to Anemone exists.
    if (
        item.id === 'mccullockdown' &&
        state.anemoneReturnsRemaining < 1
    ) return false;

    return true;
});
    for(let i=eligible.length-1;i>0;i--){const j=randomInt(0,i);[eligible[i],eligible[j]]=[eligible[j],eligible[i]];}
    state.shopItems=eligible.slice(0,3).map(item=>({...item,sold:false}));chooseFrenDiscount();renderShop();
  }
  function openShop(){
    if(state.exp.blindVisits>0){
      state.exp.blindVisits--;state.nextMerchantDay=state.day+randomInt(2,3);
      merchantItemNotice('Blindfold: missed a merchant visit ('+state.exp.blindVisits+' left)');
      state.day++;startDay();return;
    }
    hideFamilyHint();
    state.shopOpen=true;shopPurchaseAnimating=false;inventoryModal.hidden=true;
    state.exp.tradeUsed = false;

if (state.exp.counterfeit && Math.random() < 0.25) {
    state.exp.counterfeit = false;

    changeCoins(-state.coins);

    merchantItemNotice(
        'COUNTERFEIT COINS DISCOVERED! All your coins have been confiscated.'
    );
}
    setGameHudVisible(true);
    ui.screen.classList.add('cr-shop-hud');
    playCoinSpend(0.5);
fadeEndOfDayMusic(0.035,900);
    state.exp.refreshed=false;rollExpansionShop();
    merchant.classList.remove('cr-shop-enter','cr-shop-exit');
    merchant.hidden=false;
    void merchant.offsetWidth;
    merchant.classList.add('cr-shop-enter');
    function afterShopEntrance(event){
      if(event.target!==merchant||event.animationName!=='cr-merchant-enter')return;
      merchant.removeEventListener('animationend',afterShopEntrance);
      if(!state.shopOpen||merchant.hidden)return;
      ui.result.hidden=true;
      ui.overlay.style.background='#000';
    }
    merchant.addEventListener('animationend',afterShopEntrance);
    state.nextMerchantDay=state.day+randomInt(2,3);
  }

  const rand = (min,max) => min + Math.random() * (max-min);
  const pick = list => list[Math.floor(Math.random()*list.length)];
  const play = (audio, restart=true) => {
    if (!audio) return;
    try { if (restart) audio.currentTime=0; const p=audio.play(); if(p && p.catch) p.catch(()=>{}); } catch (_) {}
  };
  const evilLaughSounds = [1,2,3].map(n => new Audio(SFX_DIR + `evillaugh${n}.mp3`));
  const catchupSound = new Audio(SFX_DIR + 'catchup.mp3');
  [...evilLaughSounds, catchupSound].forEach(a => a.preload='auto');
  function playEvilLaugh(){
    const chance=state.specialDay?1:({7:.7,14:.2,21:.15,35:.7,49:1}[state.day]||0);
    if(Math.random()<chance)play(pick(evilLaughSounds));
  }
  const nearDeathScene=document.createElement('div');
  nearDeathScene.className='cr-near-death-scene';nearDeathScene.hidden=true;
  nearDeathScene.innerHTML='<strong>You are Weak</strong><span>The Triggerfish has caught up to you</span>';
  ui.screen.append(nearDeathScene);
  const nearDeathLabel=document.createElement('strong');
  nearDeathLabel.className='cr-near-death-label';nearDeathLabel.textContent='You are near the verge of death';nearDeathLabel.hidden=true;
  ui.hp.closest('.cr-health').after(nearDeathLabel);
  const resultHeading=ui.result.querySelector('h2');
  const originalResultHeading=resultHeading.textContent;
  let specialGeneration=0;
  function specialAppearance(on){
    ui.screen.classList.toggle('cr-special-day',on);
    ui.day.hidden=on;ui.hp.closest('.cr-health').hidden=on;nearDeathLabel.hidden=!on;
    resultHeading.textContent=on?"You've survived without any health":originalResultHeading;
  }
  function resetSpecial(){
    ++specialGeneration;state.specialDay=false;state.specialUsedDay=null;
    nearDeathScene.hidden=true;nearDeathScene.classList.remove('cr-near-death-visible');specialAppearance(false);
  }
  async function startSpecialDay(){
    if(!state.running||state.specialDay||state.specialUsedDay===state.day)return;
    state.specialUsedDay=state.day;state.specialDay=true;
    analyticsRunEvent("specialStart");
    const generation=++specialGeneration;
    state.active=false;cancelAnimationFrame(state.raf);stopAnemoneRefuge(false);clearNewMerchantUI();
    stopAudio();hideFamilyHint();setGameHudVisible(false);
    ui.inspect.hidden=true;ui.guessPanel.hidden=true;inventoryModal.hidden=true;merchant.hidden=true;state.shopOpen=false;state.inventoryPaused=false;ui.screen.classList.remove('cr-shop-hud');shopPurchaseAnimating=false;
    await fadeToBlack();
    if(!state.running||generation!==specialGeneration)return;
    setOverlay(null);specialAppearance(true);
    nearDeathScene.hidden=false;play(catchupSound);
    await fadeFromBlack();
    if(!state.running||generation!==specialGeneration)return;
    nearDeathScene.classList.add('cr-near-death-visible');
    await wait(5000);
    if(!state.running||generation!==specialGeneration)return;
    await fadeToBlack();
    if(!state.running||generation!==specialGeneration)return;
    nearDeathScene.hidden=true;nearDeathScene.classList.remove('cr-near-death-visible');
    catchupSound.pause();catchupSound.currentTime=0;
    startDay();
  }
  function stopAudio() {
    stopCountdownSound();
    [...evilLaughSounds,catchupSound].forEach(a=>{a.pause();a.currentTime=0;});
    ui.screen.style.setProperty('--cr-danger', '0');
    ui.music.pause(); ui.music.currentTime=0;
    niceMusic.pause();niceMusic.currentTime=0;
    stopEndOfDayMusic();
    Object.values(sfx).forEach(a => { a.pause(); a.currentTime=0; });
  }
  function showOnly(screen) {
    document.querySelectorAll('body > section.game-container').forEach(el => { el.hidden = el !== screen; });
  }
  function setOverlay(which) {
    if(which) hideFamilyHint();
    if(typeof updateReturnButton==='function')setTimeout(updateReturnButton,0);
    ui.intro.hidden = which !== 'intro';
    ui.overlay.hidden = !which;
    ui.countdown.hidden = which !== 'countdown';
    ui.result.hidden = which !== 'result';
    ui.death.hidden = which !== 'death';
    if (which === 'death') {
    startGameEndMusic();
}
    if(which&&which!=='countdown')clearNewMerchantUI();
  }
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

let introGeneration = 0;

async function playSurvivealIntro(generation) {
  stopIntroMusic();
fadeIntroMusic(1.0, 1800);
  introMusic.currentTime = 0;
introMusic.volume = 0;
fadeIntroMusic(1.5, 1800);
    setOverlay('intro');

    const messages = [
        ['Search the Reef for Clowns', false],
        ['Survive for Seven Weeks', false],
        ["Don't let it catch you", true]
    ];

    for (const [message, danger] of messages) {
        if (!state.running || generation !== introGeneration) {
            return false;
        }

        ui.intro.textContent = message;
        ui.intro.classList.toggle('cr-intro-danger', danger);

        ui.intro.classList.remove('cr-intro-visible');
        void ui.intro.offsetWidth;
        ui.intro.classList.add('cr-intro-visible');

        await wait(2900);

        if (!state.running || generation !== introGeneration) {
            return false;
        }

        ui.intro.classList.remove('cr-intro-visible');
        await wait(850);
    }

    if (!state.running || generation !== introGeneration) {
        return false;
    }

    fadeIntroMusic(0, 1500);

fadeIntroMusic(0, 1200);

setOverlay(null);
return true;
}
async function fadeToBlack() {
    hideFamilyHint();
    ui.curtain.classList.add('cr-black');
    await wait(850);
}

async function fadeFromBlack() {
    ui.curtain.classList.remove('cr-black');
    await wait(850);
}
  function setHp(hp) {
    ui.hp.textContent = `${Math.max(0,Math.ceil(hp)).toLocaleString()} / ${MAX_HP.toLocaleString()} HP`;
    ui.fill.style.width = `${Math.max(0,hp)/MAX_HP*100}%`;
  }
  function allSpecies() {
    const groups = new Map();
    fish.forEach(entry => {
      if (!entry || !entry.species || !entry.image || !clownfishGuide[entry.species]) return;
      if (!groups.has(entry.species)) groups.set(entry.species, []);
      groups.get(entry.species).push(entry.image);
    });
    return [...groups].filter(([,imgs]) => imgs.length).map(([name,imgs])=>({name,imgs}));
  }
  const available = allSpecies();
  // Separate display history, so the existing survival counts and analytics are unchanged.
  let mapEncounters=[];
  function recordMapEncounter(guess){
    if(!state.species)return;
    const correct=isCorrect(guess);
    const answer=correct?guess:state.species;
    const second=state.exp.second;
    const actualLocation=answer===second?state.exp.secondLocation:state.encounterLocation;
    const image=state.clues.find(c=>c.species===answer)?.img||state.clues[0]?.img;
    mapEncounters.push({day:state.day,special:!!state.specialDay,answer,
      guess:guess===null||guess==='No guess'?null:guess,image,actualLocation,
      alternateAnswer:!correct&&second?second:null,
      alternateLocation:!correct&&second?state.exp.secondLocation:null,
      alternateImage:!correct&&second?state.clues.find(c=>c.species===second)?.img:null});
  }
  function renderRunMap() {
    try {
        window.clownSurvivealMap.render(
            $('cr-run-map'),
            mapEncounters,
            available
        );
    } catch (error) {
        console.error(
            'Failed to render Surviveal results map:',
            error
        );
    }
}
  function pickWeightedSpecies() {

    const clarkiiGroup = [
        'clarkii',
        'chrysargyrus',
        'japonicus',
        'milii',
        'snyderi'
    ];

    const lockdownGroup = [
        'mccullochi',
        'latezonatus'
    ];

    const clarkiiHeat = hasItem('clarkiiheat');
    const lockdown = hasItem('mccullockdown');

    // Probability weights.
    const clarkiiCount = available.filter(species =>
    clarkiiGroup.some(x =>
        species.name.toLowerCase().includes(x)
    )
).length;

const lockdownCount = available.filter(species =>
    lockdownGroup.some(x =>
        species.name.toLowerCase().includes(x)
    )
).length;

const remainingCount = available.length -
    (lockdown ? lockdownCount : clarkiiHeat ? clarkiiCount : 0);

const weights = available.map(species => {

    const name = species.name.toLowerCase();

    if (lockdown) {

        const isSpecial = lockdownGroup.some(x => name.includes(x));

        return isSpecial
            ? 0.20
            : (1 - 0.20 * lockdownCount) / remainingCount;
    }

    if (clarkiiHeat) {

        const isSpecial = clarkiiGroup.some(x => name.includes(x));

        return isSpecial
            ? 0.01
            : (1 - 0.01 * clarkiiCount) / remainingCount;
    }

    return 1 / available.length;
});

    const total = weights.reduce((sum, weight) => sum + weight, 0);

    let roll = Math.random() * total;

    for (let i = 0; i < available.length; i++) {

        roll -= weights[i];

        if (roll < 0) {
            return available[i];
        }
    }

    return available[available.length - 1];
}
  available.sort((a,b)=>a.name.localeCompare(b.name));
  available.forEach(({name}) => {
    const option=document.createElement('option'); option.value=name; option.textContent=name; ui.guess.appendChild(option);
  });
  function similarEnough(guess, answer) {
    if (guess === answer) return true;
    const a = clownfishGuide[answer]?.similarSpecies;
    const b = clownfishGuide[guess]?.similarSpecies;
    const matches = (field, name) => {
      if (Array.isArray(field)) return field.some(x => String(x).trim().toLowerCase()===name.toLowerCase());
      if (typeof field !== 'string') return false;
      return field.split(/[,;/\n]|\band\b/i).some(x => x.replace(/[^a-z0-9 -]/gi,'').trim().toLowerCase()===name.toLowerCase());
    };
    return matches(a,guess) || matches(b,answer);
  }
  let countdownFadeTimer = null;

function stopCountdownSound() {
    clearInterval(countdownFadeTimer);
    countdownFadeTimer = null;

    sfx.countdown.pause();
    sfx.countdown.currentTime = 0;
    sfx.countdown.volume = 1;
}

function playCountdownSound() {
    stopCountdownSound();

    const sound = sfx.countdown;
    play(sound);

    countdownFadeTimer = setInterval(() => {
        if (sound.ended || !state.running) {
            stopCountdownSound();
            return;
        }

        // Fade during the final second of the audio.
        if (Number.isFinite(sound.duration)) {
            const remaining = sound.duration - sound.currentTime;

            sound.volume = Math.max(
                0,
                Math.min(1, remaining / 1.0)
            );
        }
    }, 30);
}
  function countdown() {
    return new Promise(resolve => {
        setOverlay('countdown');
        playCountdownSound();
        openMotmotMap();
        if(state.exp.hatchToday){state.exp.hatchToday=false;hatchTurtle();}
        else showDeja();

        let i = 3;

        // Displays a number or DIVE! with a heavy impact animation
        function showCountdown(text) {
            ui.countdown.textContent = text;
            if (text === 'DIVE!') {
    closeMotmotMap(true);
    playEvilLaugh();
}

            // Red letters for DIVE!
            ui.countdown.classList.toggle(
                'cr-countdown-dive',
                text === 'DIVE!'
            );

            // Restart animation for each number
            ui.countdown.classList.remove('cr-countdown-impact');
            void ui.countdown.offsetWidth;
            ui.countdown.classList.add('cr-countdown-impact');
        }

        // Show 3 immediately
        showCountdown('3');

        const id = setInterval(() => {
            if (!state.running) {
                clearInterval(id);
                closeMotmotMap(false);
                resolve(false);
                return;
            }

            i--;

            if (i >= 0) {
                showCountdown(i > 0 ? String(i) : 'DIVE!');
            }

            if (i < 0) {
                clearInterval(id);
                ui.countdown.classList.remove(
                    'cr-countdown-impact',
                    'cr-countdown-dive'
                );
                closeMotmotMap(false);
                setOverlay(null);
                resolve(true);
            }
        }, 900);
    });
}
function configureMusic() {
    ui.music.pause();
    // Seventh-day soundtrack takes precedence on days divisible by both 5 and 7.
    ui.music.src = SFX_DIR + (state.day === 49 ? 'evendarker.mp3' : state.day % 7 === 0 ? 'darkerer.mp3' : state.dark ? 'evendarker.mp3' : 'dark.mp3');
    if (finalMusicGain) {
    finalMusicGain.gain.value = 1.2;
}
    ui.music.loop = true;
    ui.music.volume = 0;
    ui.music.currentTime = 0;
}
  function createClues(imgs,secondImgs=[]) {
    ui.markers.replaceChildren(); state.clues=[]; state.inspected.clear();
    const count=state.day===49?3:(5+Math.floor(Math.random()*3))*(hasItem('bait')?2:1);
    const netCenterX=rand(.22,.78),netCenterY=rand(.30,.78);
    for (let i=0;i<count*(secondImgs.length?2:1);i++) {
      const secondary=i>=count;
      const photos=secondary?secondImgs:imgs;
      const species=secondary?state.exp.second:state.species;
      const net=hasItem('fishnet');
      const x=net?Math.max(.08,Math.min(.92,netCenterX+rand(-.12,.12))):rand(.08,.92);
      const y=net?Math.max(.12,Math.min(.92,netCenterY+rand(-.10,.10))):(Math.random()<.88?rand(.53,.92):rand(.12,.46));
      const clue={x,y,img:pick(photos),photos,species,photoTimer:rand(2,7),turnTimer:0,vx:0,vy:0,cropX:rand(10,90),cropY:rand(10,90),index:i,flipped:Math.random()<.46,fullView:hasItem('hat')&&i%2===0};
      state.clues.push(clue);
      const button=document.createElement('button');
      button.type='button'; button.className='cr-clue'; button.style.left=`${x*100}%`; button.style.top=`${y*100}%`;
      button.style.backgroundImage=`url(${JSON.stringify(clue.img)})`;
      button.style.backgroundPosition=clue.fullView?'center':`${clue.cropX}% ${clue.cropY}%`;
      if(clue.fullView){button.style.backgroundSize='contain';button.style.backgroundRepeat='no-repeat';}
      if(clue.flipped)button.style.scale='-1 1';
      button.setAttribute('aria-label',`Inspect clue ${i+1}`);
      button.addEventListener('click',()=>inspectClue(clue));
      clue.element=button; ui.markers.appendChild(button);
    }
    refreshItemEffects();
    updatePan();
  }
  function updatePan() {
    // The world is 2x the viewport, so the cursor can scan a panorama in both axes.
    const zoom=hasItem('miniaturiser')?1.45:1;
    const offset=100-50/zoom;
    ui.world.style.transformOrigin='0 0';
    ui.world.style.transform=`scale(${zoom}) translate(${-state.viewX*offset}%, ${-state.viewY*offset}%)`;
    for (const clue of state.clues) {
      const centerX=state.viewX*offset/100+.25/zoom;
      const centerY=state.viewY*offset/100+.25/zoom;
      const close = zoom===1?Math.abs(clue.x-state.viewX)<.19&&Math.abs(clue.y-state.viewY)<.21:Math.abs(clue.x-centerX)<.23/zoom&&Math.abs(clue.y-centerY)<.24/zoom;
      clue.element.classList.toggle('cr-clue-visible',close);
      clue.element.tabIndex=close?0:-1;
      clue.element.setAttribute('aria-hidden',String(!close));
    }
  }
  function inspectClue(clue) {
    if (!state.active || state.exp.busy) return;
    const firstTime=!state.inspected.has(clue.index);
    state.inspected.add(clue.index);
    if(firstTime&&hasItem('treasure')&&Math.random()<0.3)changeCoins(1);
    ui.inspect.hidden=false;
    ui.inspectImage.style.backgroundImage=`url(${JSON.stringify(clue.img)})`;
    ui.inspectImage.style.backgroundPosition=clue.fullView?'center':`${clue.cropX}% ${clue.cropY}%`;
    ui.inspectImage.style.backgroundSize=clue.fullView?'contain':'';
    ui.inspectImage.style.backgroundRepeat=clue.fullView?'no-repeat':'';
    ui.inspectImage.style.scale=clue.flipped?'-1 1':'';
    updateLantern();updateNewMerchantUI();
    ui.flashlight.style.setProperty('--fx','50%'); ui.flashlight.style.setProperty('--fy','50%');
  }
  function useMantisShrimp(event) {
    if (
        !hasItem('mantisshrimpbuddy') ||
        !state.active ||
        state.exp.busy ||
        state.inventoryPaused ||
        anemoneActive()
    ) return false;

    const target = event.target;

    const inspecting =
        !ui.inspect.hidden &&
        ui.inspectImage.contains(target);

    const targetingFish =
        ui.inspect.hidden &&
        triggerShadow.contains(target) &&
        triggerShadow.classList.contains(
            'cr-shadow-visible'
        );

    if (!inspecting && !targetingFish) {
        return false;
    }

    // Reserve the right-click for the shrimp ability.
    if (state.exp.mantisCooldown > 0) {
        merchantItemNotice(
            `Mantis Shrimp ready in ` +
            `${Math.ceil(state.exp.mantisCooldown)}s`
        );

        return true;
    }

    if (targetingFish) {
        if (state.exp.mantisPunched) {
            merchantItemNotice(
                'Mantis Shrimp has already punched today!'
            );

            return true;
        }

        const knockback = randomInt(15, 20);

        state.distanceBonus += knockback;
        state.distance += knockback;

        state.exp.mantisPunched = true;
        state.exp.mantisCooldown = 6;

        ui.distance.textContent =
            `${Math.ceil(state.distance)} m away`;

        triggerShadow.classList.remove(
            'cr-shadow-visible'
        );

        clearTimeout(shadowHideTimer);

        ui.reef.animate([
            { transform: 'translateX(-5px)' },
            { transform: 'translateX(5px)' },
            { transform: 'translateX(-3px)' },
            { transform: 'translateX(0)' }
        ], {
            duration: 220
        });

        merchantItemNotice(
            `MANTIS PUNCH! +${knockback}m`
        );

        return true;
    }

    // Refocus the currently inspected photograph.
    const oldPosition =
        ui.inspectImage.style.backgroundPosition;

    const oldX = parseFloat(oldPosition) || 50;

    let newX = randomInt(10, 90);

    if (Math.abs(newX - oldX) < 25) {
        newX = oldX > 50 ? 15 : 85;
    }

    const newY = randomInt(10, 90);

    ui.inspectImage.style.backgroundSize = '250%';

    ui.inspectImage.style.backgroundPosition =
        `${newX}% ${newY}%`;

    ui.inspectImage.animate([
        { opacity: 0.35 },
        { opacity: 1 }
    ], {
        duration: 240
    });

    state.exp.mantisCooldown = 6;

    merchantItemNotice('Mantis Shrimp refocused the image!');

    return true;
}

  function updateTriggerShadow(now) {
  if (state.distance >= 7) {
    triggerShadow.classList.remove('cr-shadow-visible');
    return;
  }

  // Check every 1.5 seconds
  if (now - lastShadowTime < 1500) return;

  lastShadowTime = now;

  // 35% chance of appearing
  if (Math.random() > 0.65) return;

  // Random position inside the panorama
  triggerShadow.style.left = `${20 + Math.random() * 60}%`;
  triggerShadow.style.top = `${25 + Math.random() * 45}%`;

  // Random size
  triggerShadow.style.width = `${110 + Math.random() * 100}px`;

  triggerShadow.classList.add('cr-shadow-visible');

  clearTimeout(shadowHideTimer);

  shadowHideTimer = setTimeout(() => {
    triggerShadow.classList.remove('cr-shadow-visible');
  }, 7300);
}
  function tick(now) {
    if (!state.active) return;
    const frameInterval =
    1000 / (window.clownSettings?.fps || 60);

if (
    state.lastTick &&
    now < (state.nextFrameTime || 0) - 0.5
) {
    state.raf = requestAnimationFrame(tick);
    return;
}

if (
    !state.lastTick ||
    !state.nextFrameTime ||
    now - state.nextFrameTime > frameInterval
) {
    state.nextFrameTime = now;
}

state.nextFrameTime += frameInterval;
    if(anemoneActive()){
      // Freeze movement, footsteps, jumpscares, danger and acceleration for 7 seconds.
      state.lastTick=now;
      state.raf=requestAnimationFrame(tick);
      return;
    }
    if (!state.lastTick) state.lastTick=now;
    const deltaSeconds = Math.min((now-state.lastTick)/1000, 0.1);
    state.exp.mantisCooldown = Math.max(
    0,
    state.exp.mantisCooldown - deltaSeconds
);
    if (hasItem('suspiciousflippers') && !state.specialDay) {
    state.exp.flipperDrain += deltaSeconds;

    while (state.exp.flipperDrain >= 0.5) {
        state.exp.flipperDrain -= 0.5;

        applyDamage(1, 'Suspicious Flippers');

        if (state.hp <= 0) {
            recordMapEncounter(null);

            state.history.push({
                day: state.day,
                answer: state.species,
                guess: null,
                correct: false,
                clues: [...state.clues]
            });

            endRun('health');
            return;
        }
    }
} else {
    state.exp.flipperDrain = 0;
}
    if(hasItem('bloodlantern')&&!state.specialDay){
      state.bloodDrainSeconds+=deltaSeconds;
      while(state.bloodDrainSeconds>=0.18){
        state.bloodDrainSeconds-=0.18;
        applyDamage(1,'Blood Lantern');
        if(state.hp<=0){
          // An unfinished encounter still belongs on the results map.
          recordMapEncounter(null);
          state.history.push({day:state.day,answer:state.species,guess:null,correct:false,clues:[...state.clues]});
          endRun('health');
          return;
        }
      }
    } else state.bloodDrainSeconds=0;
    // Decoy distraction temporarily slows the triggerfish, then leaves it slower
    // for the remainder of this day. The sound plays once as it refocuses.
    if(state.decoyDistractedUntil && now>=state.decoyDistractedUntil){
      state.decoyDistractedUntil=0;
      state.inventory=state.inventory.filter(id=>id!=='decoy');
      refreshItemEffects();
      analyticsRunEvent("jumpscare");
      play(sfx.jump);
    }
    const decoySpeed=state.decoyDistractedUntil?0.15:state.decoySlowForDay?0.75:1;
    state.exp.guessSeconds+=deltaSeconds * (!hasItem('ring')&&now < state.speedBoostUntil ? 2 : 1) * (hasItem('bait')?1.1:1) * decoySpeed;
    updateExpansionClues(deltaSeconds);
    state.elapsed = Math.max(0,state.elapsed+deltaSeconds * (!hasItem('ring')&&now < state.speedBoostUntil ? 2 : 1) * (hasItem('bait')?1.1:1) * decoySpeed * expansionSpeed(deltaSeconds));
    state.lastTick=now;
    const rawProgress=state.elapsed/state.catchTime;
    const progress=Math.min(1,rawProgress);
    // Continue approaching even after the original catch time when items add distance.
    state.distance=Math.max(0,30*(1-Math.pow(progress,hasItem('ring')?1:1.12))-Math.max(0,rawProgress-1)*30+state.distanceBonus);
    // Watchman Goby rolls only once on crossing the 10m threshold.
    if(hasItem('watchmangoby')&&!state.gobyChecked&&state.distance<=10){
      state.gobyChecked=true;
      if(Math.random()<.5&&restoreAnemone())merchantItemNotice('Your Watchman Goby has restored Return to Anemone!');
    }
    // Clown Instinct invokes the same refuge path as the manual button.
    if(state.clownInstinct&&state.distance<=1&&state.anemoneReturnsRemaining>0&&!hasItem('mccullockdown')){
      updateReturnButton();
      if(!returnButton.hidden){
        returnButton.click();
        if(anemoneActive()){state.raf=requestAnimationFrame(tick);return;}
      }
    }
    // Check once each day when the triggerfish first reaches 7 metres.
    // An unsuccessful 60% roll cannot be retried every animation frame.
    if(hasItem('decoy')&&!state.decoyCheckedDay&&state.distance<=7){
      state.decoyCheckedDay=true;
      if(Math.random()<0.60){
        const push=randomInt(5,8);
        state.distanceBonus+=push;state.distance+=push;
        state.decoyDistractedUntil=now+2600;
        state.decoySlowForDay=true;
      }
    }
    ui.distance.textContent=`${Math.ceil(state.distance)} m away`;
    updateTriggerShadow(now);
    updateLantern();
    // A slow, ominous dark-red vignette builds from 11m to 1m.
    const danger = Math.max(0, Math.min(1, (11 - state.distance) / 10));
    ui.screen.style.setProperty('--cr-danger', danger.toFixed(3));
    // Subtle proximity shake; do not disturb merchant/results or text controls.
    if (danger > 0) {
    ui.world.style.setProperty(
        '--cr-shake-x',
        `${danger * (Math.random() - .5) * 3}px`
    );

    ui.world.style.setProperty(
        '--cr-shake-y',
        `${danger * (Math.random() - .5) * 3}px`
    );

    ui.world.style.translate =
        'var(--cr-shake-x) var(--cr-shake-y)';

} else if (ui.world.style.translate !== 'none') {
    ui.world.style.translate = 'none';
}
    // Step.mp3 first plays after moving 1m from today's starting distance,
    // then after each additional 3m (works with equipment bonuses above 30m).
    // Play at most one footstep in a frame, even if the fish moves several metres.
    const metresTravelled = Math.max(
      0,
      state.startDistance - state.distance
    );

    const stepsDue = metresTravelled >= 1
      ? 1 + Math.floor((metresTravelled - 1) / 3)
      : 0;

    if (stepsDue > state.stepIndex) {
        state.stepIndex = stepsDue;

        const sound = Math.random() < 0.5 
          ? sfx.step1
          : sfx.step2;

          sound.pause();
          sound.currentTime = 0;
          sound.volume = 1;

          console.log(
              'Playing footsteps:',
              sound.src,
              'Distance',
              state.distance
          );

          sound.play().catch(error => {
              console.error('Footstep playback failed:', error);
              
          })
    }
const desiredVolume = Math.min(
    1,
    (state.day % 7 !== 0 && !state.dark ? .38 : .30) +
    (state.day % 7 !== 0 && !state.dark ? .62 : .70) * Math.pow(progress, 1.45)
);

const fadeIn = Math.min(1, state.elapsed / 1.5);

const targetVolume = desiredVolume * fadeIn;

if (Math.abs(ui.music.volume - targetVolume) >= 0.005) {
    ui.music.volume = targetVolume;
}
    if (state.distance<=0) {
      analyticsRunEvent("encounter");
      if(state.specialDay){endRun('caught');return;}
      if(hasItem('hushmoney')&&!state.hushUsedToday&&state.coins>=10+5*state.hushUses){
        changeCoins(-(10+5*state.hushUses));state.hushUses++;state.hushUsedToday=true;
        state.distanceBonus+=30;state.distance=30;ui.distance.textContent='30 m away';
      }
      else if(hasItem('pepper')){
        const damage=800*Math.pow(2,state.pepperUses++);
        // Pepper Spray remains owned and escalates each time it activates.
        revealDay(null,damage);return;
      }
      if(hasItem('vest') && !state.vestUsedToday){
        state.vestUsedToday=true;
        // The vest sets the distance to 35 m, rather than adding 35 m.
        state.distanceBonus+=35-state.distance;
        state.distance=35;
        // Below 50 HP: no damage. Between 50 and 99: set to 50.
        // At 100 HP or above: set to 100.
        const analyticsBefore=state.hp;
        if(state.hp>=100)state.hp=100;
        else if(state.hp>=50)state.hp=50;
        if(analyticsBefore>state.hp)analyticsRunEvent("damage",{amount:analyticsBefore-state.hp,source:"Protective vest"});
        setHp(state.hp);
        ui.distance.textContent='35 m away';
      }
      else if(hasItem('anemone')){state.inventory=state.inventory.filter(x=>x!=='anemone');state.distanceBonus+=20;state.distance=20;refreshItemEffects();}
      else {endRun('caught');return;}
    }
    state.raf=requestAnimationFrame(tick);
  }

  // Final-day transition runs BEFORE startDay(): daily item effects cannot fire early.
  const finaleScene=document.createElement('div');
  finaleScene.className='cr-finale-scene';finaleScene.hidden=true;
  ui.screen.append(finaleScene);
  let finaleGeneration=0;
  const finaleAlive=g=>state.running&&g===finaleGeneration;
  const finalePause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function finaleText(message,extraClass=''){
    const el=document.createElement('div');el.className='cr-finale-words '+extraClass;
    el.textContent=message;finaleScene.append(el);return el;
  }
  function finaleImage(base,className){
    const img=document.createElement('img');img.className=className;
    let i=0;const exts=['png','jpg','jpeg','webp'];
    img.onerror=()=>{if(++i<exts.length)img.src=base+'.'+exts[i];else{img.onerror=null;img.style.visibility='hidden';}};
    img.src=base+'.'+exts[0];return img;
  }

const triggerfishStep1 = new Audio('horrormusic/step1.mp3');
const triggerfishStep2 = new Audio('horrormusic/step2.mp3');

function playTriggerfishStep(sound) {
    sound.currentTime = 0;
    sound.play().catch(console.warn);
}

  async function finalDayTheft(){
    const generation=++finaleGeneration;
    await fadeToBlack();if(!finaleAlive(generation))return;
    stopEndOfDayMusic();ui.music.pause();setOverlay(null);
    playForebodingMusic();
    setGameHudVisible(false);inventoryModal.hidden=true;
    finaleScene.replaceChildren();finaleScene.hidden=false;
    const pile=document.createElement('div');pile.className='cr-finale-pile';finaleScene.append(pile);
    const loot=state.inventory.filter(id=>id!=='sock').map((id,index)=>{
      const img=finaleImage('horrormusic/items/'+id,'cr-finale-loot');
      // Touching/overlapping pile, with deterministic left/right grouping.
      const offset=(index-(state.inventory.length-1)/2)*Math.min(28,140/Math.max(1,state.inventory.length));
      img.style.transform=`translate(calc(-50% + ${offset}px),calc(-50% + ${(index%3-1)*13}px)) rotate(${((index*37)%35)-17}deg)`;
      img.style.zIndex=String(index+1);pile.append(img);return img;
    });
    const fishImg=document.createElement('img');fishImg.className='cr-finale-fish';
    fishImg.src='bot-images/trigger.png';finaleScene.append(fishImg);
    await finalePause(650);if(!finaleAlive(generation))return;
    const firstCount=Math.ceil(loot.length/2);
    async function swoop(fromLeft,stolen){
      fishImg.style.transition='none';
      fishImg.style.transform=`translate(${fromLeft?'-120vw':'120vw'},-50%) scaleX(${fromLeft?1:-1})`;
      void fishImg.offsetWidth;
      fishImg.style.transition='transform 950ms cubic-bezier(.15,.55,.55,1)';
      fishImg.style.transform=`translate(${fromLeft?'120vw':'-120vw'},-50%) scaleX(${fromLeft?1:-1})`;
      // The fish crosses the pile around halfway through the pass.
      await finalePause(440);if(!finaleAlive(generation))return;
      stolen.forEach(img=>{
        const rect=img.getBoundingClientRect();
        const fishRect=fishImg.getBoundingClientRect();
        const dx=fishRect.left+fishRect.width/2-(rect.left+rect.width/2);
        const dy=fishRect.top+fishRect.height/2-(rect.top+rect.height/2);
        img.style.transition='transform 420ms ease-in,opacity 420ms ease-in';
        img.style.transform+=` translate(${dx}px,${dy}px) scale(.15)`;
        img.style.opacity='0';
      });
      await finalePause(530);
      stolen.forEach(img=>img.remove());
    }
    
playTriggerfishStep(triggerfishStep1);
await swoop(true,loot.slice(0,firstCount));
if(!finaleAlive(generation))return;

await finalePause(400);

playTriggerfishStep(triggerfishStep2);
await swoop(false,loot.slice(firstCount));
if(!finaleAlive(generation))return;

    // Inventory is actually stolen, not just visually hidden.
    state.inventory=state.inventory.filter(id=>id==='sock');refreshItemEffects();
    const stolenText=finaleText('The Triggerfish stole your Loot');
    await finalePause(150);stolenText.style.opacity='1';
    await finalePause(2100);stolenText.style.opacity='0';
    await finalePause(850);if(!finaleAlive(generation))return;
    finaleScene.replaceChildren();
    const title=finaleText('DAY 49','cr-finale-title');
    await finalePause(100);title.style.opacity='1';
    await finalePause(700);if(!finaleAlive(generation))return;
    await finalePause(3300);title.style.transition='opacity 1400ms ease';title.style.opacity='0';
    await finalePause(1500);if(!finaleAlive(generation))return;
    finaleScene.hidden=true;finaleScene.replaceChildren();
    // Only now is the final day incremented and its start-of-day logic executed.
state.day=49;
fadeOutForebodingMusic(1500);
await startDay();
  }
  async function finalDayEscape(){
    const generation=++finaleGeneration;
    await fadeToBlack();if(!finaleAlive(generation))return;
    stopEndOfDayMusic();ui.music.pause();setOverlay(null);setGameHudVisible(false);
    finaleScene.replaceChildren();finaleScene.hidden=false;
    const ben=document.createElement('img');ben.className='cr-finale-ben';
    ben.src='christmas/clown.png';finaleScene.append(ben);
    await finalePause(120);ben.style.opacity='1';
    ben.animate([
      {transform:'translate(-50%,0) rotate(-6deg)',bottom:'-35%',opacity:0},
      {transform:'translate(-25%,0) rotate(7deg)',bottom:'15%',opacity:1,offset:.35},
      {transform:'translate(-68%,0) rotate(-5deg)',bottom:'60%',opacity:1,offset:.7},
      {transform:'translate(-45%,0) rotate(4deg)',bottom:'115%',opacity:0}
    ],{duration:2800,fill:'forwards',easing:'ease-in-out'});
    await finalePause(2850);if(!finaleAlive(generation))return;
    const victory=finaleText('You Escaped');
    if(window.clownShop?.earn(200))analyticsRunEvent("escapeReward",{amount:200});
    analyticsFinishRun("escape");
    const health=finaleText(`with ${Math.ceil(state.hp)}HP left`);
    health.style.top='57%';health.style.fontSize='clamp(22px,3.5vw,42px)';
    await finalePause(100);victory.style.opacity='1';health.style.opacity='1';
    await finalePause(2600);if(!finaleAlive(generation))return;
    finaleScene.hidden=true;finaleScene.replaceChildren();
    state.running=false;
    ui.screen.classList.remove('cr-health-death');
    deathReason.hidden=true;
    $('cr-death-heading').textContent='You Escaped';
    $('cr-days-survived').textContent=String(state.day);
    ui.deathExit.textContent='Return to Home Screen';
    renderRunMap();
    setOverlay('death');
    await fadeFromBlack();
  }
  async function startDay() {
    stopAnemoneRefuge(false);returnButton.hidden=true;
    ui.overlay.style.background='';
    document.getElementById('cr-world')
  .classList.remove('cr-first-day-fade');
    ui.curtain.classList.remove('cr-black');
    if (!state.running || !available.length) return;
    if(!state.specialDay)analyticsRunEvent("dayReached");
    hideFamilyHint();
    fadeEndOfDayMusic(0, 900);
    state.active=false; cancelAnimationFrame(state.raf);
    clearNewMerchantUI();clearExpansionScene();beginExpansionDay();
    if(!state.running)return;
    state.exp.guessSeconds=0;
    state.bloodDrainSeconds=0;state.gobyChecked=false;state.flareActive=false;
    state.helperAnswers.clear();state.encounterLocation=null;
    // Hide the reef before the countdown
ui.world.classList.remove('cr-reef-visible');
    specialAppearance(!!state.specialDay);
    if(!state.specialDay){
    changeCoins(2+(hasItem('farmrelax')?1:0)+(hasItem('farm3')?2:0));
    state.kazooUsed=false;
    state.spearClicks=0;state.spearLastClick=0;
    state.vestUsedToday=false;state.hushUsedToday=false;
    if(hasItem('skunkspray')&&Math.random()<.75)applyDamage(20,"Skunk spray");
    if(state.hp<=0){endRun('health');return;}
    state.decoyCheckedDay=false;state.decoyDistractedUntil=0;state.decoySlowForDay=false;
    if(hasItem('csgloves') && state.coins>0){changeCoins(-1);state.csGlovesDistance++;}
    if(hasItem('vitamins'))heal(state.anemoneHealAmount);
    // V Oil: 92% heal, 8% restore.
if (hasItem('voil')) {

    if (Math.random() < 0.08) {

        // If restoration is unnecessary, heal instead.
        if (!restoreAnemone()) {
            heal(55);
        }

    } else {
        heal(55);
    }
}

// Phone a Fren: 13% daily restoration chance.
if (hasItem('phonefren') && Math.random() < 0.13) {
    restoreAnemone();
}
    }
    if(state.specialDay){state.decoyCheckedDay=false;state.decoyDistractedUntil=0;state.decoySlowForDay=false;state.kazooUsed=false;state.guessLockUntil=0;}
    if(!state.specialDay && state.hp<=0){endRun('health');return;}
    state.dark=state.specialDay||state.day%5===0||state.day===49;
    ui.screen.style.setProperty('--cr-danger', '0');
    ui.screen.classList.toggle(
    'cr-monochrome',
    (state.day === 49 || (state.day % 7 === 0 && !hasItem('reefheal')&&!hasItem('sketchygoggles')))
);
    ui.screen.classList.toggle('cr-morpho',state.day%7===0&&state.day!==49&&!hasItem('reefheal')&&hasItem('sketchygoggles'));
    if(state.day===49)state.giftDistanceBonus=0;
    const reefImage = pick(REEF_PANORAMAS);state.reefImage=reefImage;
ui.world.style.backgroundImage =
    `linear-gradient(180deg, rgba(2,14,25,.38), rgba(0,0,0,.58)), url("${reefImage}")`;
    // Day 19: ~14 footsteps over 5.6 seconds (one every 0.4 s).
    state.catchTime=60*Math.pow(0.15,(Math.min(state.day,30)-1)/29);
    // Late-game triggerfish speed.
// Each footstep represents approximately 3 metres.
// Days 44–48 become progressively faster.
// Day 49 has its own final speed.

if (state.day >= 44 && state.day <= 48) {
    const secondsPerStep = 0.71 - (state.day - 44) * 0.0275;
    state.catchTime = secondsPerStep * 10;
}

if (state.day === 49) {
    state.catchTime = 0.5 * 10;
}
    if(state.specialDay)state.catchTime=5/.95;
    state.elapsed=0; state.lastTick=0;
    state.heldDistanceBonus=ownedDistanceBonus();
    state.distanceBonus=state.pendingDistance+(state.mungNextDay?20:0)+state.heldDistanceBonus+state.giftDistanceBonus-(state.bloodOrange?8:0)
      +(state.exp.liquidPain?20:0)+(hasItem('timewarp')?(Math.random()<.5?10:-5):0);
    state.pendingDistance=0;state.mungNextDay=false;state.distance=30+state.distanceBonus;state.startDistance=state.distance;state.stepIndex=0;
    state.viewX=.5; state.viewY=.5; state.guessLockUntil=0; state.speedBoostUntil=0;
    ui.day.textContent=`DAY ${state.day}`; ui.distance.textContent=`${Math.ceil(state.distance)} m away`;
    ui.screen.classList.toggle('cr-extra-dark',state.dark);
    ui.notice.hidden=false;
    ui.inspect.hidden=true; ui.guessPanel.hidden=false; ui.feedback.hidden=true;
    ui.submit.disabled=false;
    const scheduled=!state.specialDay&&state.exp.future.get(state.day);
    const selected=available.find(x=>x.name===scheduled)||pickWeightedSpecies();
    if(!state.specialDay)state.exp.future.delete(state.day);
    state.species=selected.name;
    const other=hasItem('diveadvisor')?pick(available.filter(x=>x.name!==selected.name)):null;
    state.exp.second=other?.name||'';
    state.exp.dejaToday=answers().some(name=>state.exp.seen.has(name));
    answers().forEach(name=>state.exp.seen.add(name));
    state.encounterLocation=window.clownSurvivealMap?.sampleLocation(state.species)||null;
    state.exp.secondLocation=other?window.clownSurvivealMap?.sampleLocation(other.name)||null:null;
    createClues(selected.imgs,other?.imgs||[]);
    ui.guess.value=available[0].name;
    refreshItemEffects();
    if(state.specialDay)ui.screen.classList.remove('cr-monochrome','cr-morpho');
    configureMusic();
if (!await countdown()) return;
if(hasItem('sock')&&(state.day===49||state.specialDay)){await sockEscape();return;}
setGameHudVisible(true);
if (state.day === 1) {
  const world = document.getElementById('cr-world');

  world.classList.remove('cr-first-day-fade');
  void world.offsetWidth;
  world.classList.add('cr-first-day-fade');
}
if (!state.running) return;

// Fade the reef into view after DIVE!
requestAnimationFrame(() => {
    ui.world.classList.add('cr-reef-visible');
});

state.active = true;
updateNewMerchantUI();
analyticsDayStarted=performance.now();analyticsLastGuess=null;
updateReturnButton();updateLantern();
// Reveal Family Tree only once the reef is fully in view.
familyHintTimer=setTimeout(()=>{
  familyHintReady=true;
  updateFamilyHintVisibility();
},state.day===1?2100:200);

ui.music.currentTime = 0;
ui.music.volume = 0;

// Resume the audio context used by gameplay music.
if (finalMusicContext && finalMusicContext.state === 'suspended') {
    try {
        await finalMusicContext.resume();
    } catch (error) {
        console.error('Could not resume music context:', error);
    }
}

// Play the gameplay soundtrack.
ui.music.play().catch(error => {
    console.error('Gameplay music failed to play:', error);
});

state.raf = requestAnimationFrame(tick);
  }
  function correctDamage(seconds) {
    if (seconds<3) return 1;
    return Math.round(1+99*Math.min(1,(seconds-3)/27));
  }
  function similarDamage(seconds, inspected) {
    const base=100+1400*Math.min(1,Math.max(0,(seconds-3)/27));
    const multiplier=1+Math.min(6,Math.max(0,inspected-1))*.35;
    return Math.round(base*multiplier);
  }
  async function revealDay(guess, forcedDamage=null, sockSaved=false) {
    stopAnemoneRefuge(false);returnButton.hidden=true;
    if (!state.active) return;

    state.active = false;
    clearNewMerchantUI();
    updateLantern();
    // A successful decoy has been used even if the day ends during distraction.
    if(state.decoyDistractedUntil){
      state.decoyDistractedUntil=0;
      state.inventory=state.inventory.filter(id=>id!=='decoy');
      refreshItemEffects();
    }
    hideFamilyHint();
    cancelAnimationFrame(state.raf);

    ui.inspect.hidden = true;
    ui.guessPanel.hidden = true;

    // The accepted-guess sound already plays in submitGuess().
    // Don't play the locked sound over it.
    const wasCorrect=isCorrect(guess);
    const acceptedAnswer=matchAnswer(guess);
    const gameSeconds=state.exp.guessSeconds;
    let damage=forcedDamage!==null?forcedDamage:(wasCorrect?correctDamage(gameSeconds)*3:similarDamage(gameSeconds,state.inspected.size));
    const before=state.hp;
    const special=!!state.specialDay;
    if (
    hasItem('inkinsurance') &&
    !wasCorrect &&
    guess !== null &&
    !special &&
    !sockSaved
) {
    state.exp.inkPending = true;
}
    // The orb doubles damage from incorrect guesses at its two remembered species.
    if(guess!==null&&!wasCorrect&&hasItem('orb')&&['chrysopterus','maohiensis'].some(x=>acceptedAnswer.toLowerCase().includes(x)))damage*=2;
    if(guess!==null&&!wasCorrect&&hasItem('cuttlefish'))damage*=1.5;
    damage=applyDamage(damage,forcedDamage!==null?"Pepper spray":wasCorrect?"Correct guess":"Incorrect guess");
    const actualHealthLost=Math.max(0,before-state.hp);
    if (wasCorrect && state.hp > 0 && !special) {
    if (hasItem('cuttlefish')) heal(200);

    if (hasItem('sourliquorice')) heal(125);

    if (
        hasItem('clowningaround') &&
        state.distance <= 5
    ) {
        heal(500);
    }
}
    completeExpansionDay();
    // End-of-day passive effects apply once per completed day.
    if(!special){
    if(hasItem('detector')&&Math.random()<.5)changeCoins(1);
    if(state.hp>0&&hasItem('mints')&&Math.random()<.5)heal(65);
    }
    if(special){state.hp=2000;MAX_HP=Math.max(MAX_HP,2000);setHp(state.hp);analyticsRunEvent("heal",{amount:Math.max(0,2000-before)});analyticsRunEvent("specialSurvived");}
    else if(state.hp>0)analyticsRunEvent("daySurvived");
    if(!sockSaved)recordMapEncounter(guess);
    if(!special)state.history.push({day:state.day,answer:wasCorrect?guess:state.species,alternateAnswer:state.exp.second,guess,correct:wasCorrect,healthLost:actualHealthLost,clues:[...state.clues]});
    if(hasItem('diveadvisor')&&state.exp.diveAge>=7)removeExpansionItem('diveadvisor');
    ui.music.pause();
    ui.music.currentTime = 0;
    ui.music.volume = 0;
    ui.screen.style.setProperty('--cr-danger', '0');
    stopEndOfDayMusic();
    // Begin playback, then fade only once the browser has started the track.
    // Do not block the results-screen transition on audio loading.
    const endOfDayAttempt = endOfDayMusic.play();
    if (endOfDayAttempt && typeof endOfDayAttempt.then === 'function') {
        endOfDayAttempt.then(() => {
            if (state.running && !state.active && !endOfDayMusic.paused) {
                fadeEndOfDayMusic(0.5, 1500);
            }
        }).catch(error => console.warn('End-of-day audio failed:', error));
    } else {
        fadeEndOfDayMusic(0.5, 1500);
    }
    const answerText=$('cr-result-answer');
    answerText.textContent=sockSaved?'Sock returned!':state.exp.second&&!wasCorrect?`It was both ${state.species} and ${state.exp.second}.`:`It was ${wasCorrect?guess:state.species}.`;
    let otherLabel=$('cr-result-other');
    if(!otherLabel){otherLabel=document.createElement('p');otherLabel.id='cr-result-other';answerText.after(otherLabel);}
    otherLabel.hidden=!state.exp.second||!wasCorrect||sockSaved;
    otherLabel.textContent=otherLabel.hidden?'':`The other species was ${answers().find(name=>name!==guess)}.`;
    let originalLabel = $('cr-result-original');

if (!originalLabel) {
    originalLabel = document.createElement('p');

    originalLabel.id = 'cr-result-original';

    otherLabel.after(originalLabel);
}

originalLabel.hidden =
    !state.exp.originalSpecies.length ||
    sockSaved;

originalLabel.textContent = originalLabel.hidden
    ? ''
    : `Before Blowfish Blowout, it was ` +
      `${state.exp.originalSpecies.join(' and ')}.`;
    $('cr-result-guess').textContent=sockSaved?'The day was skipped.':guess===null?'Pepper Spray saved you from the triggerfish.':`Your guess: ${guess}`;
    $('cr-damage').textContent=special?'+2000HP':`−${damage.toLocaleString()} HP`;
    ui.next.hidden = state.hp <= 0;
    ui.next.disabled = state.hp <= 0;
    if(special){ui.next.textContent=state.day===49?'Escape the Reef':'Continue to Next Day';}
    else if(state.day===49){
      ui.next.textContent='Escape the Reef';
    }else if(state.day===48){
      ui.next.innerHTML='Go to <span style="color:#b90012;font-weight:900;text-shadow:0 0 8px #770000">Day 49</span>';
    }else{
      ui.next.textContent='Continue to Next Day';
    }
    await fadeToBlack();

if (!state.running) return;

setOverlay('result');
if(special){ui.screen.classList.add('cr-special-result');}
setHp(before);

await fadeFromBlack();

if (!state.running) return;
    const resultFill=$('cr-result-health-fill');
    resultFill.style.transition='none'; resultFill.style.width=`${before/MAX_HP*100}%`;
    void resultFill.offsetWidth; resultFill.style.transition='width 1.3s ease';
    setTimeout(()=>{
      if (!state.running) return;
      if (damage > 0) {
    
    play(sfx.loss);
}
      requestAnimationFrame(()=>{setHp(state.hp);resultFill.style.width=`${state.hp/MAX_HP*100}%`;});
      if (state.hp<=0) setTimeout(()=>{if(state.running)endRun('health');},1800);
    },1300);
  }
  function feedback(message) {
    ui.feedback.textContent=message; ui.feedback.hidden=false;
    ui.feedback.classList.remove('cr-feedback-flash'); void ui.feedback.offsetWidth;
    ui.feedback.classList.add('cr-feedback-flash');
    setTimeout(()=>{ui.feedback.hidden=true;},1700);
  }
  function submitGuess() {
    if (!state.active || state.exp.busy || state.inventoryPaused || Date.now()<state.guessLockUntil) return;

    const guess=ui.guess.value;
    // Suppress accidental same-answer double submissions within 250ms in analytics only.
    const analyticsNow=performance.now();
    if(guess&&(!analyticsLastGuess||analyticsLastGuess.guess!==guess||analyticsNow-analyticsLastGuess.at>=250)){
      window.clownAnalytics?.guess("surviveal",matchAnswer(guess),guess,analyticsNow-analyticsDayStarted,analyticsRunId);
      analyticsLastGuess={guess,at:analyticsNow};
    }

    if ((state.specialDay && !isCorrect(guess)) || !answers().some(answer=>similarEnough(guess,answer))) {
        const safe=anemoneActive();
        const lockout=safe?2000:(hasItem('shield')?0:6000);
        state.guessLockUntil=Date.now()+lockout;
        if(lockout)ui.submit.disabled=true;
        if(!safe&&!hasItem('shield')){analyticsRunEvent("jumpscare");play(sfx.awful);}
        if(hasItem('kazoo')&&!state.kazooUsed){
          state.kazooUsed=true;state.distanceBonus+=20;state.distance+=20;
          ui.distance.textContent=`${Math.ceil(state.distance)} m away`;
        }
        if(!safe&&!hasItem('ring'))state.speedBoostUntil = performance.now() + 3000;
        feedback(safe?'Try Again':'AWFUL GUESS');
        ui.feedback.classList.toggle('cr-anemone-feedback',safe);
        if(lockout)setTimeout(()=>{ui.submit.disabled=false;},lockout);
        return;
    }

    if(hasItem('razor') && state.distance<=3)changeCoins(3);
// Play the accepted-guess sound from the beginning
playHorrorGuessed();

revealDay(guess);
}
const endOfDayMusic = new Audio('horrormusic/evendarker.mp3');
endOfDayMusic.preload = 'auto';
endOfDayMusic.load();
endOfDayMusic.loop = true;
endOfDayMusic.volume = 0;

let endOfDayFade = null;

function stopEndOfDayMusic() {
    cancelAnimationFrame(endOfDayFade);
    endOfDayFade = null;
    endOfDayMusic.pause();
    endOfDayMusic.currentTime = 0;
    endOfDayMusic.volume = 0;
}

function fadeEndOfDayMusic(targetVolume, duration = 1200) {
    cancelAnimationFrame(endOfDayFade);

    const startingVolume = endOfDayMusic.volume;
    const started = performance.now();

    function update(now) {
        const progress = Math.min(1, (now - started) / duration);

        endOfDayMusic.volume =
            startingVolume + (targetVolume - startingVolume) * progress;

        if (progress < 1) {
            endOfDayFade = requestAnimationFrame(update);
        } else if (targetVolume === 0) {
            endOfDayMusic.pause();
            endOfDayMusic.currentTime = 0;
        }
    }

    endOfDayFade = requestAnimationFrame(update);
}

  let deathTransitionTimer = null;
  let deathRevealTimer = null;
  function cancelDeathTransition() {
    clearTimeout(deathTransitionTimer);
    clearTimeout(deathRevealTimer);
    ui.jumpscare.hidden = true;
    ui.jumpscare.classList.remove('cr-blackout');
  }
  function endRun(reason) {
    clearExpansionScene();
    stopForebodingMusic();
    stopAnemoneRefuge(false);returnButton.hidden=true;
    hideFamilyHint();
    triggerShadow.classList.remove('cr-shadow-visible');
clearTimeout(shadowHideTimer);
    if (!state.running) return;
    clearNewMerchantUI();
    if(reason==='health'&&!state.specialDay&&state.specialUsedDay!==state.day){startSpecialDay();return;}
    if(reason==='caught'){
      recordMapEncounter(null);
      analyticsRunEvent("jumpscare");
    }
    analyticsFinishRun(reason);
    if(state.specialDay){specialAppearance(false);state.specialDay=false;evilLaughSounds.forEach(a=>{a.pause();a.currentTime=0;});}
    state.active = false;
cancelAnimationFrame(state.raf);
cancelDeathTransition();

const diedFromHealth = reason === 'health';

// Apply the special death-screen appearance only for HP deaths.
ui.screen.classList.toggle('cr-health-death', diedFromHealth);

deathReason.hidden = !diedFromHealth;

// Stop all gameplay audio when HP reaches zero.
if (diedFromHealth) {
    stopAudio();
    stopIntroMusic();
    fadeMusicbox(0, 500);

    ui.inspect.hidden = true;
    ui.guessPanel.hidden = true;

    inventoryModal.hidden = true;
    merchant.hidden = true;
}
    if (reason === 'caught') {
    state.history.push({
        day: state.day,
        answer: state.species,
        guess: 'No guess',
        clues: [...state.clues]
    });

    
setOverlay(null);

// Hide the species guessing panel during the jumpscare
ui.guessPanel.hidden = true;

ui.jumpscare.hidden = false;


    // Stop competing sounds BEFORE starting the jumpscare.
    ui.music.pause();
    niceMusic.pause();
    sfx.step1.pause();
    sfx.step2.pause();

    // Play the catch jumpscare.
    console.log('TRIGGERFISH CAUGHT PLAYER — starting jumpscare');

const catchSound = new Audio(
    'horrormusic/triggerjumpscare.mp3'
);

const jumpscareMultiplier =
    window.clownSettings?.lowerJumpscare ? 0.7 : 1;

catchSound.volume = jumpscareMultiplier;

jumpGain.gain.value = 1.4 * jumpscareMultiplier;

catchSound.play()
    .then(() => {
        console.log('Catch jumpscare playback started');
    })
    .catch(error => {
        console.error('Catch jumpscare playback failed:', error);
    });

    // Resume the amplifier if you added one previously.
    if (typeof jumpAudioContext !== 'undefined') {
        jumpAudioContext.resume().catch(console.warn);
    }

    sfx.jump.play().catch(error => {
        console.error('Triggerfish catch jumpscare failed:', error);
    });
}
    state.running=false;
setGameHudVisible(false);
ui.screen.classList.remove('cr-shop-hud');
inventoryModal.hidden=true;
stopEndOfDayMusic();
ui.music.pause();
    $('cr-death-heading').textContent=reason==='caught'?'YOU WERE CAUGHT':'YOU DIED';
    $('cr-days-survived').textContent=String(state.history.filter(x=>x.guess!=='No guess').length-(reason==='health'?1:0));
    
    
    
    
    renderRunMap();
    if (reason === 'caught') {
      // Show the jumpscare first, then a completely black screen for three seconds.
      deathTransitionTimer = setTimeout(() => {
        ui.jumpscare.classList.add('cr-blackout');
        deathRevealTimer = setTimeout(() => {
  setOverlay('death');
  ui.death.classList.remove('cr-death-fade');
  void ui.death.offsetWidth;
  ui.death.classList.add('cr-death-fade');

  ui.jumpscare.hidden = true;
  ui.jumpscare.classList.remove('cr-blackout');
          
        }, 3000);
      }, 850);
    } else {
    // Health death: stop the game and fade into darkness.
    fadeToBlack().then(async () => {
        if (state.running) return;

        setOverlay('death');

        // Restart the text animations.
        ui.death.classList.remove('cr-death-fade');
        void ui.death.offsetWidth;

        // Start the looping music box.
        

        await fadeFromBlack();
    });
}
  }
  
  function startRun() {
    clearExpansionScene();state.exp=newExpansionState();
    mapEncounters=[];
    clearNewMerchantUI();
    window.clownSurvivealMap.clear($('cr-run-map'));
    ui.deathExit.textContent='Back to Home';
    resetSpecial();ui.screen.classList.remove('cr-special-result');
    ++finaleGeneration;finaleScene.hidden=true;finaleScene.replaceChildren();finaleScene.style.opacity='1';
    if (typeof jumpAudioContext !== 'undefined') {
    jumpAudioContext.resume().catch(console.warn);
}
    jumpAudioContext.resume().catch(console.warn);
    finalMusicContext?.resume().catch(console.warn);
    stopAnemoneRefuge(false);state.anemoneReturnsRemaining=1;state.anemoneExtraDuration = 0;
state.anemoneHealAmount = 50;returnButton.hidden=true;
    ui.screen.classList.remove('cr-health-death');
deathReason.hidden = true;
    hideFamilyHint();
    document.body.classList.add('christmas-surviveal');
    fadeMusicbox(0, 1200);
    cancelAnimationFrame(introMusicFadeId);
introMusic.pause();
introMusic.currentTime = 0;
introMusic.volume = 0;
    cancelDeathTransition();
    if (!available.length) { alert('No matching clownfish species were found in the game database.'); return; }
    analyticsFinishRun("abandon"); analyticsRunId=window.clownAnalytics?.session(); analyticsRunStarted=Date.now();
    window.clownSurvivealAudioOnly = true;
    window.clownRunNormalMusic?.fadeOut();
    MAX_HP=BASE_MAX_HP;stopAudio(); state.running=true; state.active=false; state.day=1; state.hp=MAX_HP; state.history=[]; //can change state.day=1 to any day to playtest
    analyticsRunEvent("runStart");
    state.clownInstinct=false;state.frensForLife=false;state.bloodOrange=false;state.frenDiscountId=null;state.bloodDrainSeconds=0;state.gobyChecked=false;state.flareActive=false;state.reefImage=null;state.encounterLocation=null;state.helperAnswers.clear();
    state.coins=1;state.inventory=[];state.owned=new Set();state.anemoneFoodBought=false;state.hushUses=0;state.hushUsedToday=false;state.giftDistanceBonus=0;state.anemoneExtraDuration=0;state.nextMerchantDay=randomInt(2,3);

    state.spearClicks=0;state.spearLastClick=0;
    state.extraSlots=0;state.extraSlotsBought=0;state.pepperUses=0;state.kazooUsed=false;state.vestUsedToday=false;state.decoyCheckedDay=false;state.decoyDistractedUntil=0;state.decoySlowForDay=false;state.csGlovesDistance=15;state.maxHpPenalty=0;state.pendingDistance=0;state.distanceBonus=0;state.heldDistanceBonus=0;state.mungNextDay=false;state.shopOpen=false;state.inventoryPaused=false;
    shopPurchaseAnimating=false;merchant.hidden=true;merchant.classList.remove('cr-shop-enter','cr-shop-exit');ui.screen.classList.remove('cr-shop-hud');inventoryModal.hidden=true;familyHint.hidden=true;setGameHudVisible(false);updateCoins();refreshItemEffects();
    setHp(state.hp); showOnly(ui.screen); document.body.classList.add('clown-run-active');
    const generation = ++introGeneration;

playSurvivealIntro(generation).then(completed => {
    if (completed && state.running) {
        startDay();
    }
});
  }
  function exitRun() {
    clearExpansionScene();
    clearNewMerchantUI();state.flareActive=false;ui.screen.classList.remove('cr-full-reef-light');
    window.clownSurvivealMap.clear($('cr-run-map'));
    analyticsFinishRun("abandon");
    resetSpecial();ui.screen.classList.remove('cr-special-result');
    stopForebodingMusic();
    ++finaleGeneration;finaleScene.hidden=true;finaleScene.replaceChildren();finaleScene.style.opacity='1';
    stopAnemoneRefuge(false);returnButton.hidden=true;
    hideFamilyHint();
    document.body.classList.remove('christmas-surviveal');
    stopIntroMusic();
    cancelAnimationFrame(introMusicFadeId);
introMusic.pause();
introMusic.currentTime = 0;
introMusic.volume = 0;
    ++introGeneration;
    fadeMusicbox(0, 800);
    cancelDeathTransition();
    state.running=false; state.active=false; cancelAnimationFrame(state.raf);
    merchant.hidden=true;merchant.classList.remove('cr-shop-enter','cr-shop-exit');ui.screen.classList.remove('cr-shop-hud');inventoryModal.hidden=true;familyHint.hidden=true;setGameHudVisible(false);state.shopOpen=false;state.inventoryPaused=false;
    stopAudio(); ui.inspect.hidden=true; updateLantern(); setOverlay(null);
    document.body.classList.remove('clown-run-active'); showOnly(ui.home);
    window.clownSurvivealAudioOnly = false;
    window.clownRunNormalMusic?.restore();
  }
  ui.button.addEventListener('click',startRun);
  ui.exit.addEventListener('click',exitRun); ui.deathExit.addEventListener('click',exitRun);
  ui.restart.addEventListener('click',startRun);
  ui.next.addEventListener('click',()=>{
    if(!state.running||state.hp<=0)return;
    if(state.specialDay){state.specialDay=false;specialAppearance(false);ui.screen.classList.remove('cr-special-result');}
    if(state.day===49){finalDayEscape();return;}
    if(state.day===48){finalDayTheft();return;}
    if(state.day>=state.nextMerchantDay)openShop();
    else{state.day++;startDay();}
  });
  ui.submit.addEventListener('click',submitGuess);
  ui.guess.addEventListener('change', () => {

    ui.guess.classList.toggle(
        'cr-exact-selected',
        ui.guess.selectedOptions[0]?.classList.contains(
            'cr-exact-hint'
        ) || false
    );

    showHelperAssessment();

});

ui.guess.addEventListener('blur', () => {
    showHelperAssessment();
});
  // Space and right-click lock in the species currently selected in the always-visible dropdown.
  document.addEventListener('keydown', event => {
    if (!state.running || !state.active || event.code !== 'Space' || event.repeat) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)||target.closest('.cr-helper-choice,.cr-item-tools'))) return;
    event.preventDefault();
    submitGuess();
  });
  document.addEventListener('contextmenu', event => {
    if (!state.running || !state.active || !ui.screen.contains(event.target)) return;
    // Keep native controls usable; right-clicking the reef or other game area submits.
    if (event.target instanceof HTMLElement && event.target.closest('select, input, textarea, .cr-helper-choice, .cr-item-tools')) return;
    event.preventDefault();

if (useMantisShrimp(event)) return;

if (
    ui.reef.contains(event.target) &&
    railClick(event)
) return;

submitGuess();
  });
  ui.inspectBack.addEventListener('click',()=>{ui.inspect.hidden=true;updateNewMerchantUI();});
  ui.reef.addEventListener('pointermove',event=>{
    if (!state.active || state.exp.busy || !ui.inspect.hidden) return;
    const r=ui.reef.getBoundingClientRect();
    state.viewX=Math.max(0,Math.min(1,(event.clientX-r.left)/r.width));
    state.viewY=Math.max(0,Math.min(1,(event.clientY-r.top)/r.height));
    updatePan();
    if(state.exp.crabHeld)expansionPointer(event);
  });
  ui.inspect.addEventListener('pointermove', event => {
    const r = ui.inspectImage.getBoundingClientRect();

    let x = (event.clientX - r.left) / r.width * 100;
    let y = (event.clientY - r.top) / r.height * 100;

    // Compensate for the horizontally flipped inspection image.
    if (ui.inspectImage.style.scale === '-1 1') {
        x = 100 - x;
    }

    ui.flashlight.style.setProperty('--fx', `${x}%`);
    ui.flashlight.style.setProperty('--fy', `${y}%`);
});
  // Touch users can drag to pan; desktop users can move their pointer.
  ui.reef.addEventListener('touchmove',event=>{
    if (!state.active || state.exp.busy || !ui.inspect.hidden || !event.touches[0]) return;
    const r=ui.reef.getBoundingClientRect(), t=event.touches[0];
    state.viewX=Math.max(0,Math.min(1,(t.clientX-r.left)/r.width));
    state.viewY=Math.max(0,Math.min(1,(t.clientY-r.top)/r.height));
    updatePan();
  },{passive:true});
})();
