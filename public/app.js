const socket = io();

const messagesDiv = document.getElementById('messages');


// =====================================
// WebSocket Connected
// =====================================

socket.on('connect', () => {

    console.log('Connected to WebSocket');
});


// =====================================
// Receive Realtime MQTT Messages
// =====================================

socket.on('new_message', (data) => {

    console.log('Realtime Data:', data);

    addMessage(data);
});


// =====================================
// UI
// =====================================

function addMessage(data) {

    const div = document.createElement('div');

    div.className = 'card';

    div.innerHTML = `
        <h3>${data.event_type}</h3>

        <p><b>Machine ID:</b> ${data.machine_id}</p>

        <pre>${JSON.stringify(data, null, 2)}</pre>
    `;

    messagesDiv.prepend(div);
}