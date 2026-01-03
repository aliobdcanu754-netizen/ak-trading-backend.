const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3005;

// Middleware (Fixes CORS issues)
app.use(cors({
    origin: '*', // Allows Vercel to connect
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 🔌 DATABASE CONNECTION (TiDB Cloud)
const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    port: process.env.DB_PORT || 4000,
    ssl: {
        rejectUnauthorized: true // Required for TiDB
    },
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test Connection Log
db.getConnection((err, connection) => {
    if (err) {
        console.error("❌ Database Connection Failed:", err.message);
    } else {
        console.log("✅ Connected to TiDB Cloud!");
        connection.release();
    }
});

// --- API ROUTES ---

// 1. REGISTER
app.post('/api/register', (req, res) => {
    const { username, email, password } = req.body;
    console.log("Register Request:", req.body); // Log input for debugging

    // Check if fields are empty
    if (!email || !password) {
        return res.status(400).send({ message: "Email and Password are required" });
    }

    const sql = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";
    
    db.query(sql, [username, email, password], (err, result) => {
        if (err) {
            console.error("SQL Error:", err);
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).send({ message: "Email already exists" });
            }
            return res.status(500).send({ message: "Database Error" });
        }
        res.send({ message: "Registration Successful" });
    });
});

// 2. LOGIN
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    const sql = "SELECT * FROM users WHERE email = ? AND password = ?";
    
    db.query(sql, [email, password], (err, result) => {
        if (err) return res.status(500).send(err);
        
        if (result.length > 0) {
            res.send({ 
                message: "Login Successful", 
                user: result[0].username, // Send back the username
                token: "fake-jwt-token" 
            });
        } else {
            res.status(401).send({ message: "Wrong email or password" });
        }
    });
});

// 3. SUBMIT REPORT (Fixes the About Page)
app.post('/api/report', (req, res) => {
    const { username, message } = req.body;
    console.log("Report Request:", req.body);

    const sql = "INSERT INTO reports (username, message) VALUES (?, ?)";
    
    db.query(sql, [username || 'Guest', message], (err, result) => {
        if (err) {
            console.error("Report SQL Error:", err);
            return res.status(500).send({ message: "Failed to save report" });
        }
        res.send({ message: "Report received" });
    });
});

// Root Route
app.get('/', (req, res) => {
    res.send("✅ AK Trading Backend is Live!");
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
