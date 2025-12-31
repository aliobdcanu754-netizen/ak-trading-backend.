const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3005;

// Middleware
app.use(cors()); // Allow React to connect
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Database Connection
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', // Leave empty for XAMPP
    database: 'ak_trading_db'
});

// --- API ROUTES ---

// 1. REGISTER
app.post('/api/register', (req, res) => {
    const { username, email, password } = req.body;
    const sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
    
    db.query(sql, [username, email, password], (err, result) => {
        if (err) {
            console.log(err);
            return res.status(500).send({ message: "User already exists or DB error" });
        }
        res.send({ message: "Registration Successful" });
    });
});

// 2. LOGIN
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    // Note: In a real app, use bcrypt to hash passwords!
    const sql = "SELECT * FROM users WHERE username = ? AND password = ?";
    
    db.query(sql, [username, password], (err, result) => {
        if (err) return res.status(500).send(err);
        
        if (result.length > 0) {
            res.send({ message: "Login Successful", user: result[0] });
        } else {
            res.status(401).send({ message: "Wrong username or password" });
        }
    });
});

// 3. SUBMIT REPORT (From About Page)
app.post('/api/report', (req, res) => {
    const { username, message } = req.body;
    const sql = "INSERT INTO reports (username, message) VALUES (?, ?)";
    
    db.query(sql, [username || 'Anonymous', message], (err, result) => {
        if (err) return res.status(500).send(err);
        res.send({ message: "Report received" });
    });
});
// Test Route
app.get('/', (req, res) => {
    res.send("✅ Backend Server is Running! Go to http://localhost:3000 to see the website.");
});
// Start Server
app.listen(PORT, () => {
    console.log(`Backend Server running on http://localhost:${PORT}`);

});
