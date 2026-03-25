import * as apiClient from './src/lib/apiClient.js';
import 'dotenv/config';

async function testArquitectoChat() {
    try {
        console.log("Starting chat payload test...");
        
        const history = [{ role: 'user', content: 'hola, dame un plano' }];
        const systemPrompt = `Eres el Arquitecto IA Senior de UNYKA HOMES...`;

        const data = await apiClient.sendChat(
            'arquitecto', 
             null, // projectId
            'hola', // message
            history, 
            'nanobanan-2', // model
            systemPrompt,
            null // imageBase64
        );
        
        console.log("SUCCESS:", data);
    } catch(e) {
        console.error("ERROR CAUGHT:", e);
    }
}

testArquitectoChat();
