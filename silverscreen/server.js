const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ---------- TEST ENDPOINT ----------
app.get('/api/test', (req, res) => {
  res.json({ message: 'SilverScreen server is running! 🎬' });
});

// ---------- LOCAL MOVIE SEARCH (from JSON file) ----------
app.get('/api/movies/search', (req, res) => {
  try {
    const { q } = req.query;
    const moviesPath = path.join(__dirname, 'public', 'movies.json');
    
    // Check if movies.json exists
    if (!fs.existsSync(moviesPath)) {
      return res.status(500).json({ 
        error: 'movies.json file not found in public folder' 
      });
    }
    
    const moviesData = fs.readFileSync(moviesPath, 'utf8');
    const allMovies = JSON.parse(moviesData);
    
    // If no search query, return all movies (limited to 20)
    if (!q || q.trim() === '') {
      return res.json({
        Search: allMovies.slice(0, 20),
        totalResults: allMovies.length,
        Response: 'True'
      });
    }
    
    // Filter movies by title (case insensitive)
    const searchTerm = q.trim().toLowerCase();
    const results = allMovies.filter(movie => 
      movie.Title.toLowerCase().includes(searchTerm)
    );
    
    res.json({
      Search: results,
      totalResults: results.length,
      Response: 'True'
    });
  } catch (error) {
    console.error('❌ Error reading movies.json:', error.message);
    res.status(500).json({ 
      error: 'Failed to load movie data. Check that movies.json is valid JSON.' 
    });
  }
});

// ---------- GET SINGLE MOVIE DETAILS ----------
app.get('/api/movies/:id', (req, res) => {
  try {
    const { id } = req.params;
    const moviesPath = path.join(__dirname, 'public', 'movies.json');
    const moviesData = fs.readFileSync(moviesPath, 'utf8');
    const allMovies = JSON.parse(moviesData);
    
    const movie = allMovies.find(m => m.imdbID === id);
    
    if (!movie) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    
    // Add some extra details for a full movie page (mock data)
    const fullMovie = {
      ...movie,
      Director: 'Studio Ghibli',
      Plot: 'A beautiful animated film from Studio Ghibli.',
      imdbRating: '8.5'
    };
    
    res.json(fullMovie);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch movie details' });
  }
});

// ---------- WATCHLIST (In-Memory Storage) ----------
let watchlist = [];

app.get('/api/watchlist', (req, res) => {
  res.json(watchlist);
});

app.post('/api/watchlist', (req, res) => {
  const { imdbID, title, poster, year } = req.body;
  
  if (!imdbID || !title) {
    return res.status(400).json({ error: 'imdbID and title are required' });
  }
  
  // Check for duplicates
  if (watchlist.find(item => item.imdbID === imdbID)) {
    return res.status(409).json({ error: 'Movie already in watchlist' });
  }
  
  const newEntry = {
    imdbID,
    title,
    poster,
    year,
    addedAt: new Date().toISOString()
  };
  
  watchlist.push(newEntry);
  res.status(201).json(newEntry);
});

app.delete('/api/watchlist/:imdbID', (req, res) => {
  const { imdbID } = req.params;
  const initialLength = watchlist.length;
  
  watchlist = watchlist.filter(item => item.imdbID !== imdbID);
  
  if (watchlist.length === initialLength) {
    return res.status(404).json({ error: 'Movie not in watchlist' });
  }
  
  res.json({ message: 'Removed from watchlist' });
});

// ---------- START SERVER ----------
app.listen(PORT, () => {
  console.log(`🚀 SilverScreen running on http://localhost:${PORT}`);
  console.log(`📁 Serving movies from: public/movies.json`);
});