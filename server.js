require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mqtt = require('mqtt');
const { Pool } = require('pg');
const path = require('path');

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*"
    }
});


// ==============================
// PostgreSQL
// ==============================

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});


// ==============================
// MQTT Connection
// ==============================

const mqttClient = mqtt.connect({
    host: process.env.MQTT_HOST,
    port: process.env.MQTT_PORT
});


mqttClient.on('connect', () => {

    console.log("MQTT Connected");

    mqttClient.subscribe(process.env.MQTT_TOPIC, (err) => {

        if (!err) {

            console.log("Subscribed:", process.env.MQTT_TOPIC);
        }
    });
});


// ==============================
// MQTT Message Handler
// ==============================

mqttClient.on('message', async (topic, message) => {

    try {

        const data = JSON.parse(message.toString());

        console.log("MQTT Message:", data);


        // ==========================================
        // EVENT TYPE : cycle_complete
        // ==========================================

        if (data.event_type === 'cycle_complete') {

            await pool.query(
                `
                INSERT INTO cycle_complete
                (
                    event_type,
                    machine_id,
                    timestamp,
                    cycle_time_seconds,
                    parts_count
                )
                VALUES ($1, $2, $3, $4, $5)
                `,
                [
                    data.event_type,
                    data.machine_id,
                    data.timestamp,
                    data.cycle_time_seconds,
                    data.parts_count
                ]
            );

            console.log("Inserted into cycle_complete");
        }


        // ==========================================
        // EVENT TYPE : operator_login
        // ==========================================

        else if (data.event_type === 'operator_login') {

            await pool.query(
                `
                INSERT INTO operator_login
                (
                    event_type,
                    machine_id,
                    timestamp,
                    operator_id,
                    program_id
                )
                VALUES ($1, $2, $3, $4, $5)
                `,
                [
                    data.event_type,
                    data.machine_id,
                    data.timestamp,
                    data.operator_id,
                    data.program_id
                ]
            );

            console.log("Inserted into operator_login");
        }


        // ==========================================
        // UNKNOWN EVENT TYPE
        // ==========================================

        else {

            console.log("Unknown event type:", data.event_type);
        }


        // ==========================================
        // Realtime WebSocket Broadcast
        // ==========================================

        io.emit('new_message', data);

    } catch (err) {

        console.log(err);
    }
});


// ==============================
// API Routes
// ==============================

app.get('/cycle-complete', async (req, res) => {

    const result = await pool.query(`
        SELECT *
        FROM cycle_complete
        ORDER BY created_at DESC
        LIMIT 50
    `);

    res.json(result.rows);
});


app.get('/operator-login', async (req, res) => {

    const result = await pool.query(`
        SELECT *
        FROM operator_login
        ORDER BY created_at DESC
        LIMIT 50
    `);

    res.json(result.rows);
});


// ==============================
// Frontend
// ==============================

app.use(express.static(path.join(__dirname, 'public')));


// ==============================
// WebSocket
// ==============================

io.on('connection', () => {

    console.log("Frontend Connected");
});


// ==============================
// Start Server
// ==============================

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {

    console.log(`Server Running on ${PORT}`);
});