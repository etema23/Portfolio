/* ===== Book of the month + Letterbook =====
   To add a book, put it at the top of BOOKS: the first one is shown as the current book of the month. */
(() => {
    const BOOKS = [
        ['The Mountain Is You', 'Brianna Wiest', '2026-04', 'Mountainisyou.png'],
        ['The Fatal Witness', 'Robert Bryndza', '2026-02', 'FatalWit.jpg'],
        ['The Silent Patient', 'Alex Michaelides', '2026-01', 'SilentPatient.jpg'],
        ['The Let Them Theory', 'Mel Robbins', '2025-12', 'LetThem.jpg'],
        ['The Midnight Library', 'Matt Haig', '2025-10', 'MidnightLib.jpg'],
        ['Cold Blood', 'Robert Bryndza', '2025-09', 'ColdBlood.jpg'],
        ["Don't Believe Everything You Think", 'Joseph Nguyen', '2025-08', 'DB.jpg'],
        ['The Great Gatsby', 'F. Scott Fitzgerald', '2025-07', 'GreatGatsby.jpg'],
        ['People We Meet on Vacation', 'Emily Henry', '2025-06', 'PeopleWeMeet.jpg'],
        ['A Thousand Splendid Suns', 'Khaled Hosseini', '2025-05', 'SplendidSuns.jpg'],
        ['Where the Crawdads Sing', 'Delia Owens', '2025-03', 'Crawdads.jpg'],
        ['The Seven Husbands of Evelyn Hugo', 'Taylor Jenkins Reid', '2025-01', '7husbands.jpg']
    ].map(([title, author, month, file]) => ({ title, author, month, cover: 'Photos/' + file }));

    const KEY = 'erta-letterbook-diary';
    const $ = id => document.getElementById(id);
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
    const monthName = m => new Date(m + '-15T12:00').toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
    const same = (a, b) => a.title === b.title && a.author === b.author;
    const cover = b => b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : `<span class="lb-blank">${esc(b.title)}</span>`;
    const stars = r => r ? `<span class="lb-shown" style="--p:${r * 20}" role="img" aria-label="${r} out of 5">★★★★★</span>` : '';

    let diary = [];
    try { diary = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* storage blocked: the diary lasts for this visit */ }
    let shown = BOOKS[0], found = [], editing = null, rating = null, request;

    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(diary)); } catch { /* see above */ }
        drawDiary();
        drawFeatured();
    }

    /* Featured book and shelf */
    function drawFeatured() {
        const mine = diary.find(d => same(d, shown));
        $('book-cover').src = shown.cover;
        $('book-cover').alt = `Cover of ${shown.title}`;
        $('book-month').textContent = monthName(shown.month);
        $('book-title').textContent = shown.title;
        $('book-author').textContent = `by ${shown.author}`;
        $('book-rate').textContent = mine ? 'Edit your rating' : "I've read this too";
        $('book-yours').innerHTML = mine ? `${stars(mine.rating)} In your diary` : '';
        document.querySelectorAll('#lb-shelf button').forEach((b, i) => b.setAttribute('aria-pressed', String(BOOKS[i] === shown)));
    }
    $('lb-shelf').innerHTML = BOOKS.map((b, i) => `<button type="button" class="lb-book" data-i="${i}" aria-label="${esc(b.title)}, ${monthName(b.month)}">${cover(b)}<span>${monthName(b.month)}</span></button>`).join('');
    $('lb-shelf').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b) { shown = BOOKS[b.dataset.i]; drawFeatured(); }
    });
    $('book-rate').addEventListener('click', () => openLog(diary.find(d => same(d, shown)) || { title: shown.title, author: shown.author, cover: shown.cover }));

    /* Visitor's diary */
    function drawDiary() {
        const list = [...diary].sort((a, b) => b.date.localeCompare(a.date));
        const rated = diary.filter(d => d.rating);
        $('lb-count').textContent = !diary.length ? 'Nothing here yet. Search for a book you have read, or rate one from my shelf.'
            : `${diary.length} book${diary.length > 1 ? 's' : ''}` + (rated.length ? `, ${(rated.reduce((s, d) => s + d.rating, 0) / rated.length).toFixed(1)} stars on average` : '') + '. Saved in this browser only.';
        $('lb-diary').innerHTML = list.map(d => `<button type="button" class="lb-book" data-id="${esc(d.id)}">${cover(d)}<strong>${esc(d.title)}</strong>${stars(d.rating)}${d.review ? `<em>${esc(d.review)}</em>` : ''}</button>`).join('');
    }
    $('lb-diary').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b) openLog(diary.find(d => d.id === b.dataset.id));
    });

    /* Search Open Library */
    $('lb-search').addEventListener('submit', async e => {
        e.preventDefault();
        const q = $('lb-q').value.trim();
        if (!q) return;
        request?.abort();
        const mine = request = new AbortController();
        const slow = setTimeout(() => mine.abort(), 15000);
        $('lb-status').textContent = 'Searching...';
        $('lb-results').innerHTML = '';
        try {
            const res = await fetch('https://openlibrary.org/search.json?' + new URLSearchParams({ q, limit: 12, fields: 'title,author_name,cover_i' }), { signal: mine.signal });
            if (!res.ok) throw new Error(res.status);
            found = (await res.json()).docs.map(d => ({ title: d.title, author: d.author_name?.slice(0, 2).join(', ') || 'Unknown author', cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${+d.cover_i}-M.jpg` : '' }));
            $('lb-status').textContent = found.length ? 'Tap a book to add it to your diary.' : `Nothing found for "${q}". Check the spelling or try the author.`;
            $('lb-results').innerHTML = found.map((b, i) => `<button type="button" class="lb-book" data-i="${i}">${cover(b)}<strong>${esc(b.title)}</strong><span>${esc(b.author)}</span></button>`).join('');
        } catch {
            if (mine === request) $('lb-status').textContent = 'Open Library is not answering right now. Try again in a minute.';
        } finally { clearTimeout(slow); }
    });
    $('lb-results').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b) openLog(diary.find(d => same(d, found[b.dataset.i])) || { ...found[b.dataset.i] });
    });

    /* Rate and review */
    const dialog = $('lb-dialog'), form = $('lb-form');
    $('lb-stars').innerHTML = [.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map(v => `<label><input type="radio" name="rating" value="${v}" aria-label="${v} star${v === 1 ? '' : 's'}"><span>★</span></label>`).join('');
    function setRating(r) {
        rating = r;
        $('lb-stars').querySelectorAll('label').forEach(l => {
            const input = l.querySelector('input');
            l.classList.toggle('on', r >= +input.value);
            input.checked = +input.value === r;
        });
    }
    function openLog(book) {
        editing = book;
        $('lb-title').textContent = book.title;
        $('lb-author').textContent = book.author;
        form.date.max = today();
        form.date.value = book.date || today();
        form.review.value = book.review || '';
        $('lb-delete').hidden = !book.id;
        setRating(book.rating || null);
        dialog.showModal();
    }
    $('lb-stars').addEventListener('change', e => setRating(+e.target.value));
    $('lb-clear').addEventListener('click', () => setRating(null));
    $('lb-cancel').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    $('lb-delete').addEventListener('click', () => { diary = diary.filter(d => d.id !== editing.id); dialog.close(); save(); });
    form.addEventListener('submit', e => {
        e.preventDefault();
        const entry = { ...editing, id: editing.id || 'b' + Date.now(), date: form.date.value, review: form.review.value.trim(), rating };
        diary = [...diary.filter(d => d.id !== entry.id), entry];
        dialog.close();
        save();
    });

    drawDiary();
    drawFeatured();
})();
