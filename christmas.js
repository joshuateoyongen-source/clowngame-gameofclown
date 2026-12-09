(() => {
  'use strict';

  const container = document.createElement('div');
  container.id = 'christmas-snow';
  document.body.appendChild(container);

  const NORMAL_INTERVAL = 1000;
  const GAME_INTERVAL = NORMAL_INTERVAL * 5;


  function isSurviveal() {
  return document.body.classList.contains('christmas-surviveal');
}

  function isGameActive() {
  return (
    document.body.classList.contains('cr-active') ||
    document.body.classList.contains('christmas-gameplay')
  );
}

  function spawnFlake() {
    if (document.body.classList.contains("battery-saver")) {
    return;
}
    const flake = document.createElement('img');

    flake.className = 'christmas-flake';

    flake.src = Math.random() < 0.8
      ? 'christmas/snowflake.png'
      : 'christmas/clown.png';

    const size = 20 + Math.random() * 30;
    const duration = 9 + Math.random() * 7;

    flake.style.left = `${Math.random() * 100}%`;
    flake.style.setProperty('--flake-size', `${size}px`);
    flake.style.setProperty('--fall-time', `${duration}s`);

    container.appendChild(flake);

    flake.addEventListener('animationend', () => {
      flake.remove();
    }, { once: true });
  }

  function updateSnow() {
    if (document.body.classList.contains("battery-saver")) {
    setTimeout(updateSnow, 1000);
    return;
}
    if (document.hidden || isSurviveal()) {
        setTimeout(updateSnow, 1000);
        return;
    }

    const caseScreen =
        document.getElementById("clown-case-screen");

    if (caseScreen && !caseScreen.hidden) {
        setTimeout(updateSnow, 1000);
        return;
    }

    spawnFlake();

    setTimeout(
        updateSnow,
        isGameActive() ? GAME_INTERVAL : NORMAL_INTERVAL
    );
}

  // Populate the screen gradually at startup.
  setTimeout(updateSnow, NORMAL_INTERVAL);
})();