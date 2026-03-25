import { GoogleGenerativeAI } from "@google/generative-ai";
import 'dotenv/config';

const genAI = new GoogleGenerativeAI(process.env.VITE_GEMINI_API_KEY);

const modelsToTest = [
    'gemini-2.0-flash-exp',
    'gemini-2.0-flash',
    'gemini-2.5-pro-preview-03-25',
    'gemini-2.5-flash-preview-04-17',
];

for (const m of modelsToTest) {
    try {
        const model = genAI.getGenerativeModel({ model: m });
        const chat = model.startChat();
        const r = await chat.sendMessage("hola");
        console.log(`✅ ${m}: ${r.response.text().substring(0, 60)}`);
    } catch(e) {
        console.error(`❌ ${m}: ${e.message.substring(0, 80)}`);
    }
}
