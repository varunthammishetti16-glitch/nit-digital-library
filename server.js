const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/login', (req, res) => {
    const { reg_number, password } = req.body;

    db.query(
        "SELECT * FROM students WHERE email=? AND password=?",
        [reg_number, password],
        (err, result) => {
            if (result.length > 0) {
                res.json({ 
                    success: true,
                    token: "123",
                    user: result[0]
                });
            } else {
                res.json({ success: false });
            }
        }
    );
});
// BOOKS
app.get('/books/search', (req, res) => {
    const q = req.query.q;
    db.query("SELECT * FROM books WHERE title LIKE ?", [`%${q}%`],
        (err, result) => res.json({ data: result })
    );
});

app.get('/books/popular', (req, res) => {
    db.query("SELECT * FROM books", (err, result) => {
        res.json({ data: result });
    });
});

app.get('/issued-books', (req, res) => {
    db.query("SELECT * FROM books", (err, result) => {
        res.json({ data: result });
    });
});

app.get('/fines', (req, res) => {
    res.json({ data: [] });
});

app.get('/overdue', (req, res) => {
    res.json({ data: [] });
});

app.listen(5000, () => console.log("🚀 Server running on 5000"));