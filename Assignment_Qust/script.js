// app-books.js — lightweight Book Manager (localStorage)
(() => {
  const LS_KEY = 'mbm_books_storage_v2';

  // Sample data used when storage is empty
  const SAMPLE_BOOKS = [
    makeBook('Eloquent JavaScript', 'Marijn Haverbeke', 'Technical',
      'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=800&q=60'),
    makeBook('The Little Prince', 'Antoine de Saint-Exupéry', 'Fiction',
      'https://images.unsplash.com/photo-1496104679561-38b2b8f2c2d6?w=800&q=60'),
    makeBook('Funny Stories', 'A. Comedian', 'Comedy',
      'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800&q=60')
  ];

  // Utility — create a book object
  function makeBook(title, author, category, image) {
    return {
      uid: generateUid(),
      title: String(title || '').trim(),
      author: String(author || '').trim(),
      category: String(category || 'General'),
      image: image || ''
    };
  }

  // Lightweight unique id
  function generateUid() {
    return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // --- Storage helpers ---
  function loadBooks() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return SAMPLE_BOOKS.map(b => ({ ...b }));
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : SAMPLE_BOOKS.map(b => ({ ...b }));
    } catch (err) {
      console.warn('loadBooks error', err);
      return SAMPLE_BOOKS.map(b => ({ ...b }));
    }
  }

  function saveBooks(list) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list));
    } catch (err) {
      console.error('saveBooks failed', err);
    }
  }

  function removeAllBooks() {
    if (!confirm('Are you sure you want to remove all books?')) return;
    localStorage.removeItem(LS_KEY);
    refreshUI();
  }

  // --- CRUD operations ---
  function insertBook(book) {
    const current = loadBooks();
    current.unshift(book); // add newest at top
    saveBooks(current);
    refreshUI();
  }

  function removeBookByUid(uid) {
    const current = loadBooks().filter(b => b.uid !== uid);
    saveBooks(current);
    refreshUI();
  }

  // --- DOM rendering ---
  function buildCard(book, options = {}) {
    const { showActions = false } = options;
    const art = document.createElement('article');
    art.className = 'book-card';

    const img = document.createElement('img');
    img.alt = `${book.title} cover`;
    img.src = book.image || placeholderFor(book.category);
    art.appendChild(img);

    const meta = document.createElement('div');
    meta.className = 'meta';

    const title = document.createElement('h3');
    title.className = 'h-title';
    title.textContent = book.title;
    meta.appendChild(title);

    const author = document.createElement('p');
    author.className = 'h-author';
    author.textContent = `by ${book.author}`;
    meta.appendChild(author);

    const pill = document.createElement('span');
    pill.className = 'tag';
    pill.textContent = book.category;
    meta.appendChild(pill);

    if (showActions) {
      const row = document.createElement('div');
      row.style.marginTop = '10px';
      row.style.display = 'flex';
      row.style.gap = '8px';

      const delBtn = document.createElement('button');
      delBtn.className = 'btn danger';
      delBtn.type = 'button';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        if (!confirm(`Delete "${book.title}"?`)) return;
        removeBookByUid(book.uid);
      });

      row.appendChild(delBtn);
      meta.appendChild(row);
    }

    art.appendChild(meta);
    return art;
  }

  function placeholderFor(category) {
    const mapping = {
      Fiction: 'books',
      Comedy: 'smile',
      Technical: 'code'
    };
    const q = mapping[category] || 'book';
    // different query string formatting than original
    return `https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&q=60&auto=format&fit=crop&crop=entropy&sat=-20&query=${encodeURIComponent(q)}`;
  }

  // Render for public index page
  function renderPublic() {
    const grid = document.getElementById('booksGrid');
    if (!grid) return;

    const all = loadBooks();
    const filterEl = document.getElementById('filterCategory');
    const sortEl = document.getElementById('sortTitle');
    const searchEl = document.getElementById('searchBox');

    const filterVal = (filterEl && filterEl.value) || 'All';
    const sortVal = (sortEl && sortEl.value) || 'none';
    const searchVal = (searchEl && searchEl.value || '').toLowerCase().trim();

    let list = all.slice();

    if (filterVal !== 'All') {
      list = list.filter(b => b.category === filterVal);
    }
    if (searchVal) {
      list = list.filter(b => b.title.toLowerCase().includes(searchVal) || b.author.toLowerCase().includes(searchVal));
    }
    if (sortVal === 'asc') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortVal === 'desc') {
      list.sort((a, b) => b.title.localeCompare(a.title));
    }

    grid.innerHTML = '';
    if (list.length === 0) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'No books to show.';
      grid.appendChild(p);
      return;
    }

    list.forEach(book => grid.appendChild(buildCard(book, { showActions: false })));
  }

  // Render for admin page
  function renderAdmin() {
    const grid = document.getElementById('adminBooksGrid');
    if (!grid) return;
    const books = loadBooks();
    grid.innerHTML = '';
    if (books.length === 0) {
      grid.innerHTML = '<p class="muted">No books stored.</p>';
      return;
    }
    books.forEach(book => grid.appendChild(buildCard(book, { showActions: true })));
  }

  // Refresh depending on which page is active
  function refreshUI() {
    const page = window.AppState && window.AppState.page ? window.AppState.page : 'index';
    if (page === 'admin') renderAdmin();
    else renderPublic();
  }

  // --- Event wiring for admin form ---
  function setupAdminForm() {
    const form = document.getElementById('addBookForm');
    if (!form) return;

    const titleEl = document.getElementById('title');
    const authorEl = document.getElementById('author');
    const categoryEl = document.getElementById('category');
    const imageEl = document.getElementById('imageUrl');
    const msg = document.getElementById('formMessage');
    const clearBtn = document.getElementById('clearAll');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!titleEl.value.trim() || !authorEl.value.trim() || !categoryEl.value) {
        if (msg) msg.textContent = 'Please fill Title, Author and Category.';
        return;
      }
      const b = makeBook(titleEl.value, authorEl.value, categoryEl.value, imageEl.value);
      insertBook(b);
      form.reset();
      if (msg) {
        msg.textContent = `Added: "${b.title}"`;
        setTimeout(() => msg.textContent = '', 2200);
      }
    });

    if (clearBtn) clearBtn.addEventListener('click', removeAllBooks);
  }

  // --- Index controls (filter/sort/search) ---
  function setupPublicControls() {
    const filterEl = document.getElementById('filterCategory');
    const sortEl = document.getElementById('sortTitle');
    const searchEl = document.getElementById('searchBox');

    if (filterEl) filterEl.addEventListener('change', renderPublic);
    if (sortEl) sortEl.addEventListener('change', renderPublic);
    if (searchEl) searchEl.addEventListener('input', debounce(renderPublic, 220));
  }

  // Simple debounce utility
  function debounce(fn, delay = 200) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // --- Initialization exposed to window ---
  window.startBookApp = function startBookApp() {
    // Populate default data only if nothing exists
    if (!localStorage.getItem(LS_KEY)) {
      saveBooks(SAMPLE_BOOKS.map(b => ({ ...b })));
    }

    // Wire controls based on page type
    const page = window.AppState && window.AppState.page ? window.AppState.page : 'index';
    if (page === 'admin') {
      setupAdminForm();
      renderAdmin();
    } else {
      setupPublicControls();
      renderPublic();
    }

    // Expose removal for manual debugging if needed
    window.removeBookByUid = removeBookByUid;
  };

  // Auto-start when DOM is ready (optional)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.startBookApp());
  } else {
    window.startBookApp();
  }
})();
