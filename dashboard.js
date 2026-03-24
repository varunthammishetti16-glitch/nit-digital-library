
const App = {
    state: {
        user: JSON.parse(localStorage.getItem('lib_user')) || { name: "NITW Student", dept: "CSE", sem: "4" },
        issued: JSON.parse(localStorage.getItem('lib_issued')) || [],
        bookmarks: JSON.parse(localStorage.getItem('lib_bookmarks')) || [],
        notes: JSON.parse(localStorage.getItem('lib_notes')) || [],
        requests: JSON.parse(localStorage.getItem('lib_requests')) || [],
        damage: JSON.parse(localStorage.getItem('lib_damage')) || [],
        reserves: JSON.parse(localStorage.getItem('lib_reserves')) || [],
        ratings: JSON.parse(localStorage.getItem('lib_ratings')) || []
    },

    init() {
        this.loadSection('overview');
        this.render_search_books(); 
        this.updateGlobalUI();
        this.checkAlerts();
    },
    sync(key) {
        localStorage.setItem(`lib_${key}`, JSON.stringify(this.state[key]));
        this.updateGlobalUI();
        this.checkAlerts();
    },

    loadSection(id) {
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        
        const target = document.getElementById(id);
        if (target) target.classList.add('active');
        
        document.getElementById('page-title').innerText = id.replace(/-/g, ' ').toUpperCase();
        
        const renderFunc = `render_${id.replace(/-/g, '_')}`;
        if (this[renderFunc]) this[renderFunc]();
    },

    updateGlobalUI() {
        document.getElementById('user-name').innerText = `Welcome, ${this.state.user.name}`;
        if(document.getElementById('stat-issued')) {
            document.getElementById('stat-issued').innerText = this.state.issued.length;
            const totalFine = this.state.issued.reduce((sum, b) => sum + LibraryService.calculateFine(b.dueDate), 0);
            document.getElementById('stat-fines').innerText = `₹${totalFine}`;
        }
    },

    checkAlerts() {
        const dueSoonCount = this.state.issued.filter(b => {
            const days = Math.ceil((new Date(b.dueDate) - new Date()) / 86400000);
            return days <= 2 && days >= 0;
        }).length;

        const bell = document.getElementById("notification-count");
        if(bell) {
            bell.style.display = dueSoonCount > 0 ? "inline" : "none";
            bell.innerText = dueSoonCount;
        }
    },

    // notes 
    render_notes() {
        const list = document.getElementById('notes-list');
        const notesHtml = this.state.notes.map(n => `
            <div class="info-card note-item ${n.pinned ? 'pinned' : ''}">
                <div class="note-header">
                    <span class="badge">${n.category || 'General'}</span>
                    <small>${new Date(n.date).toLocaleString()}</small>
                </div>
                <p>${n.text}</p>
                <div class="note-actions">
                    <button class="btn-icon" onclick="App.togglePinNote('${n.id}')">${n.pinned ? '📍 Unpin' : '📌 Pin'}</button>
                    <button class="btn-icon btn-danger" onclick="App.deleteNote('${n.id}')">🗑️ Delete</button>
                </div>
            </div>
        `).join('') || "<p class='empty-msg'>No notes yet. Start writing below!</p>";

        list.innerHTML = `
            <div class="note-creator">
                <textarea id="note-text" placeholder="Write your thoughts..."></textarea>
                <div class="note-controls">
                    <select id="note-category">
                        <option value="Study"> Study</option>
                        <option value="Reminder"> Reminder</option>
                        <option value="Research"> Research</option>
                    </select>
                    <button class="btn-primary" onclick="App.addNote()">Save Note</button>
                </div>
            </div>
            <div class="notes-grid">${notesHtml}</div>
        `;
    },

    addNote() {
        const text = document.getElementById('note-text').value;
        const category = document.getElementById('note-category').value;
        if(!text.trim()) return;

        const newNote = {
            id: Date.now().toString(),
            text: text,
            category: category,
            date: new Date().toISOString(),
            pinned: false
        };

        this.state.notes.unshift(newNote);
        this.sync('notes');
        this.render_notes();
    },

    deleteNote(id) {
        this.state.notes = this.state.notes.filter(n => n.id !== id);
        this.sync('notes');
        this.render_notes();
    },

    togglePinNote(id) {
        const note = this.state.notes.find(n => n.id === id);
        if(note) {
            note.pinned = !note.pinned;
            this.state.notes.sort((a, b) => b.pinned - a.pinned);
            this.sync('notes');
            this.render_notes();
        }
    },

    // rating
    render_ratings() {
        const list = document.getElementById('ratings-list');
        const catalog = LibraryService.getCatalog();

        const reviewHtml = this.state.ratings.map(r => `
            <div class="info-card review-item">
                <div class="review-header">
                    <b>${r.bookTitle}</b>
                    <span class="stars">${'⭐'.repeat(r.stars)}</span>
                </div>
                <p>"${r.comment}"</p>
                <small>— Reviewed on ${new Date(r.date).toLocaleDateString()}</small>
            </div>
        `).join('') || "<p>No reviews yet.</p>";

        list.innerHTML = `
            <div class="rating-form info-card">
                <h4>Share your Review</h4>
                <select id="rate-book-id">
                    ${catalog.map(b => `<option value="${b.title}">${b.title}</option>`).join('')}
                </select>
                <div class="star-input">
                    <input type="number" id="rate-score" min="1" max="5" value="5"> Stars (1-5)
                </div>
                <textarea id="rate-comment" placeholder="What did you think?"></textarea>
                <button class="btn-primary" onclick="App.addRating()">Post Review</button>
            </div>
            <div class="reviews-container">${reviewHtml}</div>
        `;
    },

    addRating() {
        const bookElem = document.getElementById('rate-book-id');
        const scoreElem = document.getElementById('rate-score');
        const commentElem = document.getElementById('rate-comment');

        if(!commentElem.value.trim()) return alert("Please add a comment!");

        const newRating = {
            id: Date.now(),
            bookTitle: bookElem.value,
            stars: parseInt(scoreElem.value),
            comment: commentElem.value,
            date: new Date().toISOString()
        };

        this.state.ratings.unshift(newRating);
        this.sync('ratings');
        this.render_ratings();
    },


   // ---  OVERVIEW (With Popular Books) ---
    render_overview() {
        const activity = document.getElementById('recent-activity');
        const popularContainer = document.getElementById('popular-books-list');
        
        // 1. Update Stats Cards
        const overdue = this.state.issued.filter(b => LibraryService.calculateFine(b.dueDate) > 0).length;
        activity.innerHTML = `
            <div class="info-card"> Notes: <b>${this.state.notes.length}</b></div>
            <div class="info-card warning"> Overdue: <b>${overdue}</b></div>
            <div class="info-card"> Bookmarks: <b>${this.state.bookmarks.length}</b></div>
        `;

       
        const popularBooks = LibraryService.getPopular().slice(0, 3);
        if (popularContainer) {
            popularContainer.innerHTML = popularBooks.map(b => `
                <div class="book-card mini">
                    <img src="${b.img}" alt="${b.title}">
                    <div class="book-info">
                        <h6>${b.title}</h6>
                        <small> ${b.borrowCount} Borrows</small>
                        <button class="btn-sm" onclick="App.handleIssue('${b.id}')">Issue</button>
                    </div>
                </div>
            `).join('');
        }
    },

    // --- BOOKMARKS SECTION ---
    render_bookmarks() {
        const container = document.getElementById('bookmarks-list');
      
        const bookmarkedData = LibraryService.getCatalog().filter(b => 
            this.state.bookmarks.includes(b.id)
        );

        if (bookmarkedData.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No bookmarks yet. Browse books to save your favorites!</p>
                    <button onclick="App.loadSection('search-books')">Browse Catalog</button>
                </div>`;
            return;
        }

        container.innerHTML = bookmarkedData.map(b => `
            <div class="book-card">
                <img src="${b.img}" alt="${b.title}">
                <div class="book-info">
                    <h5>${b.title}</h5>
                    <p>${b.author}</p>
                    <div class="card-actions">
                        <button class="btn-sm" onclick="App.handleIssue('${b.id}')">Issue Now</button>
                        <button class="btn-sm btn-danger" onclick="App.toggleBookmark('${b.id}')">Remove</button>
                    </div>
                </div>
            </div>
        `).join('');
    },

    render_search_books(data = LibraryService.getCatalog()) {
        const container = document.getElementById('books');
        container.innerHTML = data.map(b => `
            <div class="book-card">
                <img src="${b.img}">
                <div class="book-info">
                    <h5>${b.title}</h5>
                    <button class="btn-sm" onclick="App.handleIssue('${b.id}')">Issue</button>
                    <button class="btn-sm" onclick="App.toggleBookmark('${b.id}')">
                        ${this.state.bookmarks.includes(b.id) ? ' Saved' : ' Bookmark'}
                    </button>
                </div>
            </div>
        `).join('') || "No books found.";
    },

    render_issued_books() {
        const container = document.getElementById('issued-books-list');
        container.innerHTML = this.state.issued.map(b => `
            <div class="info-card">
                <h4>${b.title}</h4>
                <p>Due: <b>${new Date(b.dueDate).toLocaleDateString()}</b></p>
                <button onclick="App.openPDF('${b.pdf}')">Read Online</button>
                <button class="btn-danger" onclick="App.handleReturn('${b.id}')">Return</button>
            </div>
        `).join('') || "No books issued.";
    },

    render_book_conditions() {
        const list = document.getElementById('book-conditions-list');
        let html = `<h3>Report Issues</h3><div class="issue-grid">`;
        this.state.issued.forEach(b => {
            html += `<button onclick="App.openDamageModal('${b.id}', '${b.title}')">Report: ${b.title}</button>`;
        });
        html += `</div><hr><h3>Report History</h3>`;
        html += this.state.damage.map(d => `<div class="info-card warning"><b>${d.book}</b>: ${d.severity}</div>`).join('') || "<p>No reports.</p>";
        list.innerHTML = html;
    },

    // --- ACTIONS ---
    handleIssue(id) {
        const book = LibraryService.getById(id);
        if(this.state.issued.some(b => b.id === id)) return alert("Already issued!");
        const newIssue = { ...book, issueDate: new Date().toISOString(), dueDate: new Date(Date.now() + 7 * 86400000).toISOString() };
        this.state.issued.push(newIssue);
        this.sync('issued');
        alert("Book Issued!");
    },

    handleReturn(id) {
        this.state.issued = this.state.issued.filter(b => b.id !== id);
        this.sync('issued');
        this.render_issued_books();
    },

    toggleBookmark(id) {
        const idx = this.state.bookmarks.indexOf(id);
        idx > -1 ? this.state.bookmarks.splice(idx, 1) : this.state.bookmarks.push(id);
        this.sync('bookmarks');
        this.render_search_books();
    },

    openPDF(link) {
        window.open(`http://127.0.0.1:5000/books/${link}`, "_blank");
    },

    openDamageModal(id, title) {
        const modal = document.getElementById("conditionReportModal");
        if(modal) {
            modal.style.display = "block";
            document.getElementById("report-book-id").value = title;
        }
    },

    submitConditionReport(e) {
        if(e) e.preventDefault();
        const data = {
            book: document.getElementById("report-book-id").value,
            severity: document.getElementById("report-severity").value,
            description: document.getElementById("report-description")?.value || "N/A"
        };
        this.state.damage.push(data);
        this.sync('damage');
        document.getElementById("conditionReportModal").style.display = "none";
        this.render_book_conditions();
    }
};


window.loadSection = (id) => App.loadSection(id);
window.searchBook = (q) => App.render_search_books(LibraryService.search(q));
window.submitConditionReport = (e) => App.submitConditionReport(e);

document.addEventListener('DOMContentLoaded', () => App.init());