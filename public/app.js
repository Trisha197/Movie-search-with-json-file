// ---------- DOM REFS ----------
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const movieGrid = document.getElementById('movieGrid');
const watchlistItems = document.getElementById('watchlistItems');
const themeToggle = document.getElementById('themeToggle');

// ---------- STATE ----------
let currentMovies = [];
let watchlist = [];

// ---------- THEME TOGGLE ----------
function loadTheme() {
  const saved = localStorage.getItem('ghibli-theme');
  if (saved === 'dark') {
    document.body.classList.remove('light-mode');
  } else {
    document.body.classList.add('light-mode');
  }
}

function toggleTheme() {
  document.body.classList.toggle('light-mode');
  const isLight = document.body.classList.contains('light-mode');
  localStorage.setItem('ghibli-theme', isLight ? 'light' : 'dark');
}

themeToggle.addEventListener('click', toggleTheme);
loadTheme();

// ---------- SEARCH MOVIES (using local JSON) ----------
async function searchMovies(query) {
  if (!query || query.trim() === '') {
    movieGrid.innerHTML = `<p class="placeholder">Search for a movie to get started</p>`;
    return;
  }

  movieGrid.innerHTML = `<p class="placeholder">Searching...</p>`;

  try {
    const encodedQuery = encodeURIComponent(query.trim());
    const res = await fetch(`/api/movies/search?q=${encodedQuery}`);
    
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Search failed');
    }
    
    const data = await res.json();
    currentMovies = data.Search || [];
    
    if (currentMovies.length === 0) {
      movieGrid.innerHTML = `<p class="placeholder">No movies found for "${query}"</p>`;
      return;
    }
    
    renderMovies(currentMovies);
  } catch (error) {
    console.error('Search error:', error);
    movieGrid.innerHTML = `<p class="placeholder" style="color:var(--accent-red);">Error: ${error.message}</p>`;
  }
}

// ---------- FETCH WATCHLIST ----------
async function fetchWatchlist() {
  try {
    const res = await fetch('/api/watchlist');
    if (!res.ok) throw new Error('Failed to fetch watchlist');
    watchlist = await res.json();
    renderWatchlist();
  } catch (error) {
    console.error('Watchlist fetch error:', error);
  }
}

// ---------- ADD TO WATCHLIST ----------
async function addToWatchlist(imdbID, title, poster, year) {
  const card = document.querySelector(`.movie-card[data-id="${imdbID}"]`);
  const btn = card?.querySelector('.add-btn');
  
  if (btn) {
    btn.textContent = 'Adding...';
    btn.disabled = true;
  }

  try {
    const res = await fetch('/api/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imdbID, title, poster, year }),
    });
    
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to add');
    }
    
    const added = await res.json();
    watchlist.push(added);
    renderWatchlist();
    
    if (btn) {
      btn.textContent = 'Added';
      btn.classList.add('added');
      btn.disabled = true;
    }
  } catch (error) {
    alert(error.message);
    if (btn) {
      btn.textContent = '+ Watchlist';
      btn.disabled = false;
    }
  }
}

// ---------- REMOVE FROM WATCHLIST ----------
async function removeFromWatchlist(imdbID) {
  try {
    const res = await fetch(`/api/watchlist/${imdbID}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Remove failed');
    
    watchlist = watchlist.filter(item => item.imdbID !== imdbID);
    renderWatchlist();

    const card = document.querySelector(`.movie-card[data-id="${imdbID}"]`);
    const btn = card?.querySelector('.add-btn');
    if (btn) {
      btn.textContent = '+ Watchlist';
      btn.classList.remove('added');
      btn.disabled = false;
    }
  } catch (error) {
    alert(error.message);
  }
}

// ---------- RENDER MOVIES ----------
function renderMovies(movies) {
  if (!movies || movies.length === 0) {
    movieGrid.innerHTML = `<p class="placeholder">No movies found</p>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  
  movies.forEach(movie => {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.dataset.id = movie.imdbID;

    const poster = movie.Poster && movie.Poster !== 'N/A' 
      ? movie.Poster 
      : 'https://via.placeholder.com/300x450/2d201a/b8a699?text=No+Poster';

    card.innerHTML = `
      <img src="${poster}" alt="${movie.Title}" loading="lazy" />
      <div class="info">
        <h3>${movie.Title}</h3>
        <span class="year">${movie.Year || 'N/A'}</span>
        <button class="add-btn" data-id="${movie.imdbID}">
          ${watchlist.some(w => w.imdbID === movie.imdbID) ? 'Added' : '+ Watchlist'}
        </button>
      </div>
    `;

    const btn = card.querySelector('.add-btn');
    if (btn.textContent === 'Added') {
      btn.classList.add('added');
      btn.disabled = true;
    } else {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        addToWatchlist(movie.imdbID, movie.Title, poster, movie.Year);
      });
    }

    fragment.appendChild(card);
  });

  movieGrid.innerHTML = '';
  movieGrid.appendChild(fragment);
}

// ---------- RENDER WATCHLIST ----------
function renderWatchlist() {
  if (!watchlist || watchlist.length === 0) {
    watchlistItems.innerHTML = `<li class="empty-msg">No movies saved yet</li>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  
  watchlist.forEach(item => {
    const li = document.createElement('li');
    const poster = item.poster && item.poster !== 'N/A' 
      ? item.poster 
      : 'https://via.placeholder.com/40x56/2d201a/b8a699?text=No+poster';
    
    li.innerHTML = `
      <img src="${poster}" alt="${item.title}" />
      <span class="wl-title">${item.title}</span>
      <button class="wl-remove" data-id="${item.imdbID}">✕</button>
    `;
    
    const removeBtn = li.querySelector('.wl-remove');
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeFromWatchlist(item.imdbID);
    });
    
    fragment.appendChild(li);
  });

  watchlistItems.innerHTML = '';
  watchlistItems.appendChild(fragment);
}

// ---------- EVENT LISTENERS ----------
searchBtn.addEventListener('click', () => searchMovies(searchInput.value));
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchMovies(searchInput.value);
});

// ---------- INIT ----------
fetchWatchlist();

// Display a welcome message with some movies
searchMovies('');