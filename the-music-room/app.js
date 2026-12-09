const videos = [
  { id: 'fJ9rUzIMcZQ', title: 'Bohemian Rhapsody', artist: 'Queen', genre: 'Rock' },
  { id: 'otCpCn0l4Wo', title: "U Can't Touch This", artist: 'MC Hammer', genre: 'Hip-Hop' },
  { id: '8AHCfZTRGiI', title: 'Hurt', artist: 'Johnny Cash', genre: 'Country' },
  { id: 'kJQP7kiw5Fk', title: 'Despacito', artist: 'Luis Fonsi feat. Daddy Yankee', genre: 'Latin' },
  { id: 'tT9Eh8wNMkw', title: 'Take Five', artist: 'The Dave Brubeck Quartet', genre: 'Jazz' },
  { id: 'DOQ-IV9K9xA', title: 'The Four Seasons: Winter', artist: 'Antonio Vivaldi / Voices of Music', genre: 'Classical' },
  { id: 'K0HSD_i2DvA', title: 'Around the World', artist: 'Daft Punk', genre: 'Electronic' },
  { id: 'Urdlvw0SSEc', title: "Fallin'", artist: 'Alicia Keys', genre: 'R&B' }
];

const byId = id => document.getElementById(id);
const catalog = new Map(videos.map(video => [video.id, video]));
const favoriteKey = 'sonora-youtube-favorites';
const state = { view: 'all', genre: '', query: '', selected: null, favorites: readFavorites() };
const search = byId('searchInput');
const songList = byId('songList');
const drawer = byId('drawer');
const player = byId('youtubePlayer');
const menu = byId('menuButton');
const status = byId('youtubeStatus');
const genreButtons = document.querySelectorAll('[data-genre]');
const navButtons = document.querySelectorAll('[data-view]');

function readFavorites() {
  try {
    const entries = JSON.parse(localStorage.getItem(favoriteKey) || '[]');
    return new Map(Array.isArray(entries) ? entries.filter(entry => entry && typeof entry.id === 'string').map(entry => [entry.id, entry]) : []);
  } catch {
    return new Map();
  }
}

function searchable(text) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

function escapeHTML(text) {
  return text.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function render() {
  const terms = searchable(state.query.trim()).split(/\s+/);
  const matches = videos.filter(video =>
    (state.view !== 'favorites' || state.favorites.has(video.id)) &&
    (!state.genre || video.genre === state.genre) &&
    terms.every(term => searchable(video.title + ' ' + video.artist + ' ' + video.genre).includes(term))
  );
  byId('listHeading').firstChild.textContent = state.view === 'favorites' ? 'Favorites ' : (state.genre || 'Music videos') + ' ';
  byId('songCount').textContent = String(matches.length).padStart(2, '0');
  byId('sidebarCount').textContent = String(videos.length).padStart(2, '0');
  byId('listSubtitle').textContent = state.view === 'favorites' ? 'Music videos saved in this browser.' : 'Browse the curated library.';
  genreButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.genre === state.genre)));
  navButtons.forEach(button => {
    const active = button.dataset.view === state.view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  songList.innerHTML = matches.map(video => {
    const saved = state.favorites.has(video.id);
    return `<div class="song-row youtube-row${state.selected === video.id ? ' selected' : ''}">
      <button class="song-open" data-open="${video.id}" aria-label="Open ${escapeHTML(video.title)}">
        <img class="youtube-thumb" src="https://i.ytimg.com/vi/${video.id}/mqdefault.jpg" alt="">
        <span class="song-info"><strong>${escapeHTML(video.title)}</strong><small>${escapeHTML(video.artist)}</small></span>
      </button>
      <span class="song-mood">${escapeHTML(video.genre)}</span>
      <span class="song-end"><button class="row-favorite${saved ? ' liked' : ''}" data-favorite="${video.id}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from favorites' : 'Save to favorites'}: ${escapeHTML(video.title)}"><svg class="icon" aria-hidden="true"><use href="#i-heart"/></svg></button></span>
    </div>`;
  }).join('') || '<p class="empty-state">No matching music videos in this library.</p>';

  const saved = state.favorites.has(state.selected);
  const favorite = byId('youtubeLike');
  favorite.setAttribute('aria-pressed', String(saved));
  favorite.classList.toggle('liked', saved);
  favorite.querySelector('span').textContent = saved ? 'Saved to favorites' : 'Add to favorites';
}

function updateBackdrop() {
  const mobileDrawer = matchMedia('(max-width: 1020px)').matches && !drawer.hidden;
  byId('mobileBackdrop').hidden = !(document.body.classList.contains('sidebar-open') || mobileDrawer);
}

function setMenu(open) {
  document.body.classList.toggle('sidebar-open', open);
  menu.setAttribute('aria-expanded', String(open));
  updateBackdrop();
}

function openVideo(video) {
  state.selected = video.id;
  byId('youtubeTitle').textContent = video.title;
  byId('youtubeArtist').textContent = video.artist;
  player.title = 'YouTube player: ' + video.title;
  player.src = 'https://www.youtube-nocookie.com/embed/' + video.id + '?rel=0';
  byId('youtubeWatch').href = 'https://www.youtube.com/watch?v=' + video.id;
  byId('youtubeDrawer').hidden = false;
  drawer.hidden = false;
  byId('layout').classList.add('has-drawer');
  setMenu(false);
  render();
  byId('closeDrawer').focus();
}

function closeVideo() {
  const previous = state.selected;
  state.selected = null;
  player.removeAttribute('src');
  drawer.hidden = true;
  byId('layout').classList.remove('has-drawer');
  updateBackdrop();
  render();
  (songList.querySelector('[data-open="' + previous + '"]') || search).focus({ preventScroll: true });
}

function toggleFavorite(id) {
  const video = catalog.get(id);
  if (!video) return;
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.set(id, video);
  try {
    localStorage.setItem(favoriteKey, JSON.stringify([...state.favorites.values()]));
  } catch {
    status.textContent = 'Favorites could not be saved on this browser.';
  }
  render();
}

function browse(view, genre = '') {
  state.view = view;
  state.genre = genre;
  state.query = '';
  search.value = '';
  status.textContent = '';
  setMenu(false);
  render();
}

search.addEventListener('input', () => {
  state.query = search.value;
  status.textContent = '';
  render();
});
byId('youtubeSearchForm').addEventListener('submit', event => {
  event.preventDefault();
  state.query = search.value;
  render();
  byId('listHeading').focus();
});
for (const button of navButtons) button.addEventListener('click', () => browse(button.dataset.view));
for (const button of genreButtons) button.addEventListener('click', () => {
  browse('all', button.dataset.genre);
  byId('listHeading').focus();
});
songList.addEventListener('click', event => {
  const favorite = event.target.closest('[data-favorite]');
  const open = event.target.closest('[data-open]');
  if (favorite) {
    toggleFavorite(favorite.dataset.favorite);
    (songList.querySelector('[data-favorite="' + favorite.dataset.favorite + '"]') || search).focus({ preventScroll: true });
  }
  if (open) openVideo(catalog.get(open.dataset.open));
});
byId('youtubeLike').addEventListener('click', () => toggleFavorite(state.selected));
byId('closeDrawer').addEventListener('click', closeVideo);
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
byId('mobileBackdrop').addEventListener('click', () => {
  if (menu.getAttribute('aria-expanded') === 'true') setMenu(false);
  else if (!drawer.hidden) closeVideo();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    } else if (!drawer.hidden) closeVideo();
  }
  if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    search.focus();
  }
});
window.addEventListener('resize', updateBackdrop);
render();
