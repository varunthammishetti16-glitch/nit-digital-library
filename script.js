
const LibraryService = (() => {
    
    const _catalog = [
        { id: "NITW-CS-101", title: "Data Structures and Algorithms", author: "CLRS", available: 2, borrowCount: 150, category: "CSE", img: "https://covers.openlibrary.org/b/id/8231996-L.jpg", pdf: "data_structures.pdf" },
        { id: "NITW-OS-202", title: "Operating System Concepts", author: "Galvin", available: 1, borrowCount: 85, category: "Systems", img: "https://covers.openlibrary.org/b/id/8099256-L.jpg", pdf: "beee.pdf" },
        { id: "NITW-CN-303", title: "Computer Networks", author: "Kurose", available: 0, borrowCount: 120, category: "Networking", img: "https://covers.openlibrary.org/b/id/7222246-L.jpg", pdf: "eee.pdf" },
        { id: "NITW-DB-404", title: "Database System Concepts", author: "Silberschatz", available: 3, borrowCount: 95, category: "CSE", img: "https://covers.openlibrary.org/b/id/8235116-L.jpg", pdf: "dbms.pdf" },
        { id: "NITW-AI-505", title: "Artificial Intelligence", author: "Russell", available: 5, borrowCount: 60, category: "AI", img: "https://covers.openlibrary.org/b/id/8228691-L.jpg", pdf: "ai.pdf" }
    ];

    return {
        getCatalog: () => _catalog,
        getById: (id) => _catalog.find(b => b.id === id),
        getPopular: () => [..._catalog].sort((a, b) => b.borrowCount - a.borrowCount),
        search: (q) => _catalog.filter(b => 
            b.title.toLowerCase().includes(q.toLowerCase()) || 
            b.author.toLowerCase().includes(q.toLowerCase())
        ),
        // Returns amount in ₹ (10 per day overdue)
        calculateFine: (dueDate) => {
            const diff = new Date() - new Date(dueDate);
            const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
            return days > 0 ? days * 10 : 0; 
        }
    };
})();