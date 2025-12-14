const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Database Setup/api/read
const dbPath = path.resolve(__dirname, 'natheer.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        db.run(`CREATE TABLE IF NOT EXISTS location_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            device_id TEXT,
            temperature REAL,
            humidity REAL,
            gas_level REAL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Create table for cylinder readings (System 2)
        db.run(`CREATE TABLE IF NOT EXISTS cylinder_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            device_id TEXT,
            gas_level REAL,
            battery_level REAL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
    }
});

// Routes

// 1. Receive data from ESP32 (System 1)
app.post('/api/readings', (req, res) => {
    const temperature = req.body.temperature;
    const humidity = req.body.humidity;
    const gas_level = req.body.gas;


    if (temperature === undefined || humidity === undefined || gas_level === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const sql = `INSERT INTO location_readings (temperature, humidity, gas_level) VALUES (?, ?, ?)`;
    const params = [temperature, humidity, gas_level];

    db.run(sql, params, function (err) {
        if (err) {
            console.error('Error inserting reading', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({
            message: 'Reading added successfully',
            data: { id: this.lastID, ...req.body }
        });
    });
});

// 2. Get latest reading for Frontend (System 1)
app.get('/api/readings/latest', (req, res) => {
    const sql = `SELECT * FROM location_readings ORDER BY timestamp DESC LIMIT 1`;

    db.get(sql, [], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            // Return default/empty if no data yet
            return res.json({
                temperature: 0,
                humidity: 0,
                gas_level: 0,
                timestamp: null
            });
        }
        console.log(row);
        res.json(row);
    });
});

// 3. Receive data for Kitchen Cylinder (System 2)
app.post('/api/cylinder/readings', (req, res) => {
    const { gas_level, battery_level } = req.body;
    console.log("Received Cylinder POST. Body:", JSON.stringify(req.body));

    if (gas_level === undefined || battery_level === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const sql = `INSERT INTO cylinder_readings (gas_level, battery_level) VALUES (?, ?)`;
    const params = [gas_level, battery_level];

    db.run(sql, params, function (err) {
        if (err) {
            console.error('Error inserting cylinder reading', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({
            message: 'Cylinder reading added successfully',
            data: { id: this.lastID, ...req.body }
        });
    });
});

// 4. Get latest Kitchen Cylinder reading (System 2)
app.get('/api/cylinder/readings/latest', (req, res) => {
    const sql = `SELECT * FROM cylinder_readings ORDER BY timestamp DESC LIMIT 1`;

    db.get(sql, [], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!row) {
            return res.json({
                gas_level: 0,
                battery_level: 0,
                timestamp: null
            });
        }
        res.json(row);
    });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`To connect from ESP32 or Mobile, ensure they are on the same WiFi.`);
    // attempt to print local IP
    require('dns').lookup(require('os').hostname(), function (err, add, fam) {
        console.log('Local IP Address: ' + add);
    });
});
