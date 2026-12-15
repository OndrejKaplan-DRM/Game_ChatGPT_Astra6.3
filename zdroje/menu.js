const $ = (id) => document.getElementById(id);
let settings = {
    quality: 'auto',
    sfx: true,
    music: true,
    motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    volume: true,
    sens: 1,
    fps: true,
  },
  records = [null, null, null];
try {
  let stored = JSON.parse(localStorage.getItem('vz-sky-1'));
  if (stored) {
    Object.assign(settings, stored.settings);
    records = stored.records;
  }
} catch {}
function save() {
  try {
    localStorage.setItem('vz-sky-1', JSON.stringify({ settings, records }));
  } catch {}
}
function svg(paths, view = '0 0 16 16') {
  return (
    '<svg class="ico" aria-hidden="true" viewBox="' +
    view +
    '" fill="currentColor" xmlns="http://www.w3.org/2000/svg">' +
    paths +
    '</svg>'
  );
}
let icons = {
  play: '<path d="M3 1h3v1h2v1h2v1h2v2h2v4h-2v2h-2v1H8v1H6v1H3z"/>',
  next: '<path d="M4 2h3v2h2v2h2v4H9v2H7v2H4v-3h2V9h2V7H6V5H4z"/>',
  cube: '<path fill="#94f4e3" d="M1 4L8 1l7 3-7 3z"/><path fill="#4abebf" d="M1 5l6.5 3v7L1 12z"/><path fill="#248998" d="M8.5 8L15 5v7l-6.5 3z"/><path fill="#d0fff2" d="M1 5l6.5 3v1L1 6z"/><path fill="#6eddd6" d="M8.5 8L15 5v1L8.5 9z"/>',
  book: '<path fill="#b8774b" d="M0 4h16v10H9v1H7v-1H0z"/><path fill="#dca373" d="M1 2h4v1h2v1h2V3h2V2h4v10h-4v1H5v-1H1Z"/><path fill="#ffe5ab" d="M1 2h4v1h2v9H5v-1H1zm8 1h2V2h4v9h-4v1H9z"/><path fill="#fff5c8" d="M1 2h4v1H1zm10 0h4v1h-4z"/><path fill="#e47755" d="M11 2h2v5h-1V6h-1z"/>',
  gear: '<path fill="#cdc9ed" fill-rule="evenodd" d="M6 0h4v2h2V1h2v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v2H6v-2H4v1H2v-1H1v-2h1v-2H0V6h2V4H1V2h1V1h2v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5z"/><path fill="#8786b8" d="M6 14h4v2H6zM0 9h2v1H0zm14 0h2v1h-2zM6 4h4v1H6z"/>',
  audio:
    '<path d="M1 6h3V5h1V4h1V3h1V2h1v12H7v-1H6v-1H5v-1H4v-1H1zm9-1h1v1h1v4h-1v1h-1zm2-3h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1V4h-1z"/>',
  mute: '<path d="M1 6h3V5h1V4h1V3h1V2h1v12H7v-1H6v-1H5v-1H4v-1H1zm9 0V5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z"/>',
  screen: '<path d="M1 1h5v2H3v3H1zm9 0h5v5h-2V3h-3zM1 10h2v3h3v2H1zm12 0h2v5h-5v-2h3z"/>',
  test: '<path d="M1 7h3v2H1zm5-4h3v2H6zM4 5h2v2H4zM0 9h2v4H0zm14 0h2v4h-2zm-2-2h2v2h-2zm-2-3h2v2h-2zM6 11h1V9h2V8h2v2h-1v2H9v1H6z"/>',
  close: '<path d="M3 2L8 7l5-5 1 1-5 5 5 5-1 1-5-5-5 5-1-1 5-5-5-5Z"/>',
  pause: '<path d="M3 2h4v12H3zm6 0h4v12H9z"/>',
  core: '<path fill="#ffb632" d="M8 0l6 8-6 8-6-8z"/><path fill="#ff701d" d="M8 16l6-8H8z"/><path fill="#fff2a1" d="M8 0v8H2z"/><path fill="#fffbe0" d="M8 4l3 4-3 4-3-4z"/>',
  echo: '<path fill="#d1acff" d="M7 1h5v1h2v2h1v2h1v5h-1v2h-2v1h-3v1H5v-2H3v-2H2V9h3v1h1v2h5v-1h2V6h-1V5h-1V4H7v2h2v2H1V1h2v2h2V2h2z"/>',
  dash: '<path fill="#84efeb" d="M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v3h-3V8h-2V6H6v2H4v2H1zm2 6h2v-2h2V9h2v2h2v2h2v3h-3v-2H6v2H3z"/>',
  pulse:
    '<path fill="#ffbd50" d="M7 0h2v4h2v2h1V5h3v2h-2v2h-2v2h1v3h-2v-2H8v4H6v-4H4v1H1v-2h2V9H0V7h5V5H3V2h2v2h2z"/><path fill="#fff1bc" d="M7 5h2v2h2v2H9v2H7V9H5V7h2z"/>',
  restart:
    '<path d="M6 1h6v1h2v2h1v3h-2V5h-2V4H6v1H5v2h3v2H1V2h2v2h1V3h2zm7 8h2v3h-2v2h-2v1H5v-1H3v-2H2v-1h4v1h5v-1h2z"/>',
};
function icon(k) {
  return k ? svg(icons[k]) : '';
}
function logo() {
  const chars = {
    V: 'M0 0H3V7H4V9H5V7H6V0H9V8H8V10H7V12H2V10H1V8H0Z',
    O: 'M1 0H8V1H9V11H8V12H1V11H0V1H1ZM3 3V9H6V3Z',
    X: 'M0 0H3V3H4V4H5V3H6V0H9V4H8V5H7V7H8V8H9V12H6V9H5V8H4V9H3V12H0V8H1V7H2V5H1V4H0Z',
    E: 'M0 0H8V3H3V4.7H7V7.3H3V9H8V12H0Z',
    L: 'M0 0H3V9H7V12H0Z',
    I: 'M0 0H3.5V12H0Z',
    Z: 'M0 0H9V4H8V5H7V6H6V7H5V8H4V9H9V12H0V8H1V7H2V6H3V5H4V4H5V3H0Z',
    R: 'M0 0H8V1H9V7H7V8H8V9H9V12H6V10H5V9H4V8H3V12H0ZM3 3V5.5H6V3Z',
  };
  let x = 0,
    body = '';
  for (let c of 'VOXELIZER') {
    body += '<path transform="translate(' + x + ' 0)" d="' + chars[c] + '"/>';
    x += ({ E: 8, L: 7, I: 3.5 }[c] || 9) + 1.2;
  }
  let def =
    '<defs><g id="letters" fill-rule="evenodd">' +
    body +
    '</g><linearGradient id="stone" x2="0" y2="1"><stop stop-color="#fffce1"/><stop offset=".48" stop-color="#ffeeb2"/><stop offset=".49" stop-color="#ffdf91"/><stop offset="1" stop-color="#ffb944"/></linearGradient></defs>';
  let fill = (y, color, s = 0) =>
    '<use href="#letters" transform="translate(0 ' +
    y +
    ')" fill="' +
    color +
    '" stroke="' +
    color +
    '" stroke-width="' +
    s +
    '"/>';
  $('brand').innerHTML =
    '<svg viewBox="-1.7 -1.6 ' +
    (x + 2.2) +
    ' 17.5" xmlns="http://www.w3.org/2000/svg">' +
    def +
    fill(2.4, '#140c2a', 2.4) +
    fill(0.5, '#140c2a', 2.4) +
    fill(2.34, '#893337', 0.5) +
    fill(1.7, '#c95328', 0.27) +
    fill(1.08, '#f87c24', 0.07) +
    fill(0, '#fffada', 0.22) +
    fill(0.42, 'url(#stone)') +
    '<path d="M-.7 1.5H1V-.25H2V1.5H3.3V2H2V3.5H1V2H-.7ZM60.3 7H62V5H62.6V7H64V7.5H62.6V9.2H62V7.5H60.3Z" fill="#ffffec"/></svg>';
}
let paused = false,
  current = '',
  ready = false,
  worldReady = 0,
  menuReady = 0,
  navReady = 0,
  firstLaunch = 0,
  initTime = 0,
  launchTime = 0,
  pending = null;
const panel = $('panel'),
  audioUI = () => {
    audio.settings(settings.sfx && settings.volume, settings.music && settings.volume);
    $('sound').innerHTML = icon(settings.volume && (settings.sfx || settings.music) ? 'audio' : 'mute');
    $('sound').setAttribute('aria-pressed', String(settings.volume));
  };
function press() {
  audio.init();
  audio.play('ui', 0.55);
}
function toggleSound() {
  settings.volume = !settings.volume || (!settings.sfx && !settings.music);
  if (settings.volume && !settings.sfx && !settings.music) settings.sfx = settings.music = true;
  audioUI();
  press();
  save();
}
function button(label, ic, act, prime = false, arrow = false) {
  let el = document.createElement('button');
  el.className = 'btn' + (prime ? ' start' : '');
  el.innerHTML =
    icon(ic) +
    '<span>' +
    label +
    '</span>' +
    (arrow ? '<span class="next">' + icon('next') + '</span>' : '');
  el.onclick = () => {
    press();
    act();
  };
  return el;
}
function hidePanel() {
  $('overlay').hidden = true;
  current = '';
  panel.replaceChildren();
}
function dismiss() {
  if (!current) return;
  if (current === 'loading') {
    pending = null;
    home();
    return;
  }
  if (current === 'pause') resume();
  else if (paused) pauseMenu();
  else home();
}
function modal(name, title, content = '', wide = false, close = true) {
  current = name;
  panel.classList.toggle('wide', wide);
  panel.innerHTML =
    (close
      ? '<button class="square close" id="close" aria-label="Zavřít">' + icon('close') + '</button>'
      : '') +
    '<h2 id="modalName">' +
    title +
    '</h2>' +
    content +
    '<div class="bottom" id="bottom"></div>';
  if (close) $('close').onclick = dismiss;
  $('overlay').hidden = false;
  panel.scrollTop = 0;
  panel.focus();
}
function add(...args) {
  $('bottom').append(button(...args));
}
function row(a, b) {
  return '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>';
}
function options() {
  modal(
    'settings',
    'Nastavení',
    '<label class="row">Grafika<select id="quality"><option value="auto">T460 · automaticky</option><option value="lite">Úsporná · 640 px</option><option value="high">Detailní · 1440 px</option></select></label>' +
      '<label class="row">Citlivost myši <small id="sensValue"></small><input type="range" min="0.3" max="2.5" step="0.1" id="sens"></label>' +
      [
        ['motion', 'Otřesy kamery'],
        ['fps', 'Počítadlo FPS'],
        ['sfx', 'Zvukové efekty'],
        ['music', 'Hudba'],
      ]
        .map(
          ([key, title]) =>
            '<div class="row">' + title + '<button class="mini" id="' + key + '"></button></div>',
        )
        .join('') +
      '<p class="fine">Profil T460 upravuje vnitřní rozlišení podle rychlosti vykreslování. F3 zobrazí podrobnosti o výkonu.</p>',
  );
  $('quality').value = settings.quality;
  $('quality').onchange = (e) => {
    settings.quality = e.target.value;
    resize(true);
    save();
  };
  $('sens').value = settings.sens;
  $('sensValue').textContent = round(settings.sens * 100) + ' %';
  $('sens').oninput = (e) => {
    settings.sens = +e.target.value;
    $('sensValue').textContent = round(settings.sens * 100) + ' %';
    save();
  };
  for (let k of ['motion', 'fps', 'sfx', 'music']) {
    let refresh = () => {
      $(k).dataset.v = settings[k];
      $(k).setAttribute('aria-pressed', String(settings[k]));
      $(k).textContent = settings[k] ? 'Zapnuto' : 'Vypnuto';
    };
    refresh();
    $(k).onclick = () => {
      settings[k] = !settings[k];
      if ((k === 'sfx' || k === 'music') && settings[k]) settings.volume = true;
      refresh();
      audioUI();
      press();
      save();
    };
  }
  add('Hotovo', null, dismiss, true);
}
function help() {
  modal(
    'help',
    'Jak hrát',
    '<p>Rozbij všechna <strong>zlatá jádra</strong> dřív, než vyprší čas. Zasáhni i menší oranžové krystaly. Spustí řetězovou reakci, dobijí vzlet a přidají sekundu.</p>' +
      [
        ['Pohyb a běh', 'W A S D · Shift'],
        ['Rozhlížení', 'Myš / šipky'],
        ['Puls do 36 bloků', 'Levé tlačítko / F'],
        ['Skok', 'Mezerník'],
        ['Vzlet vpřed', 'Pravé tlačítko / Q'],
        ['Ozvěna', 'E'],
        ['Pauza', 'Esc / P'],
      ]
        .map(([a, b]) => row(a, '<kbd>' + b + '</kbd>'))
        .join('') +
      '<p><strong>Puls</strong> proráží i skálu. Číslo pod značkou cíle udává vzdálenost v blocích. <strong>Ozvěna</strong> tě vrátí až o čtyři sekundy zpět a obnoví rozbitý terén. Body zůstanou. Je-li nabitá, zachrání tě i při pádu.</p><p class="fine">Ve volné hře stavíš klávesou B a létáš po stisku V. Mezerníkem stoupáš a klávesou C klesáš. Na dotykové obrazovce se rozhlížíš tažením vpravo.</p>',
    true,
  );
  add('Zpět', null, dismiss, true);
}
function choose(sandbox) {
  let title = sandbox ? 'Volná hra' : 'Výprava';
  modal(
    'levels',
    title,
    sandbox
      ? '<p>Bez časového limitu. <strong>B</strong> staví bloky, <strong>V</strong> zapíná létání. Klávesou <strong>R</strong> obnovíš ostrov.</p>'
      : '<p>Zasáhni zlatá jádra a překonej svůj nejlepší čas.</p>',
  );
  levels.forEach((v, i) =>
    add(
      '0' + (i + 1) + ' · ' + v.name + (sandbox || !records[i] ? '' : '  ·  ' + fmt(records[i], 1) + ' s'),
      sandbox ? 'cube' : 'core',
      () => launch(i, sandbox),
      i === 0,
    ),
  );
}
function playMenu() {
  if (records.some(Boolean)) choose(false);
  else launch(0, false);
}
function pauseMenu() {
  modal(
    'pause',
    'Pozastaveno',
    '<p>' + levels[lvl].name + '  ·  ' + (free ? 'Volná hra' : 'Výprava') + '</p>',
  );
  add('Pokračovat', 'play', resume, true);
  add('Začít znovu', 'restart', retry);
  add('Jak hrát', 'book', help);
  add('Nastavení', 'gear', options);
  add('Hlavní nabídka', null, home);
}
function finish(won) {
  state = 'end';
  paused = false;
  release();
  audio.mood(0, false);
  audio.play(won ? 'win' : 'lose');
  let elapsed = clearTime,
    medal = [18, 25, 32][lvl],
    best = records[lvl],
    reward = round(timeLeft) * 15;
  if (won) {
    score += reward;
    records[lvl] = min(best || Infinity, elapsed);
    save();
  }
  let title = !won ? 'Čas vypršel' : lvl === 2 ? 'Nebesa zachráněna' : 'Ostrov zachráněn';
  let line = !won
    ? 'Zkus vzlet přes údolí a miř na oranžové krystaly.'
    : (elapsed <= medal ? 'Zlatá' : elapsed <= medal * 1.6 ? 'Stříbrná' : 'Bronzová') +
      ' medaile' +
      (!best || elapsed < best ? '  ·  Osobní rekord' : '');
  modal(
    'end',
    title,
    '<p><strong>' +
      levels[lvl].name +
      '</strong>  ·  ' +
      line +
      '</p>' +
      row('Rozbitá jádra', progress + ' / ' + levels[lvl].centers.length) +
      row('Nejdelší řetěz', bestCombo + '×') +
      row('Odstraněné voxely', removed.toLocaleString('cs-CZ')) +
      (won
        ? row('Čas / hranice pro zlato', fmt(elapsed, 1) + ' s / ' + medal + ' s') +
          row('Časový bonus', '+' + reward)
        : '') +
      row('Celkové skóre', score.toLocaleString('cs-CZ')),
    '',
    false,
  );
  if (won && lvl < 2) add('Další ostrov', 'play', () => launch(lvl + 1, false, true), true);
  add('Zkusit znovu', 'restart', retry, !won || lvl === 2);
  add('Hlavní nabídka', null, home);
}
function retry() {
  score = prevScore;
  launch(lvl, free, true);
}
function initHome() {
  logo();
  audioUI();
  $('screen').innerHTML = icon('screen');
  $('sound').onclick = toggleSound;
  $('screen').onclick = async () => {
    press();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      modal('full', 'Celá obrazovka', '<p>Prohlížeč tuto akci nepovolil. Zkus klávesu F11.</p>');
      add('Zpět', null, dismiss, true);
    }
  };
  $('test').innerHTML = icon('test') + ' Test výkonu';
  $('test').onclick = () => {
    press();
    runTest();
  };
  $('mainNav').append(
    button('Hrát výpravu', 'play', playMenu, true, true),
    button('Volná hra', 'cube', () => choose(true)),
    button('Jak hrát', 'book', help),
    button('Nastavení', 'gear', options),
  );
  for (let j = 0; j < 28; j++) {
    let i = document.createElement('i');
    i.style.cssText =
      'left:' +
      rand() * 100 +
      '%;top:' +
      (rand() * 89 + 16) +
      '%;animation-delay:-' +
      rand() * 8 +
      's;animation-duration:' +
      (5 + rand() * 5) +
      's';
    $('stars').append(i);
  }
  $('gemIcon').innerHTML = icon('core');
  $('pausebtn').innerHTML = icon('pause');
  $('pausebtn').onclick = pauseGame;
  $('stars').hidden = !settings.motion;
}
