const http = require('http');

async function testFetch() {
    console.log("Sending prompt to localhost:3005/api/chat...");
    const start = Date.now();
    try {
        const body = JSON.stringify({ 
          message: "Hola, quiero un plano de un contenedor 40 HC", 
          agentId: "arquitecto", 
          model: "nanobanan-2", 
          projectId: null, 
          history: [{role: 'user', content: 'hola que tal'}], 
          systemPrompt: "Eres un arquitecto especialista experto.",
          imageBase64: null
        });

        const req = http.request('http://localhost:3005/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body)
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                console.log(`Response (${Date.now() - start}ms): STATUS ${res.statusCode}`);
                console.log("Body:", data.substring(0, 500));
            });
        });

        req.on('error', (e) => {
            console.error(`Request error after ${Date.now() - start}ms:`, e.message);
        });

        req.write(body);
        req.end();
        console.log("Request dispatched.");
    } catch(e) {
        console.error("Error setting up fetch:");
        console.error(e);
    }
}

testFetch();
