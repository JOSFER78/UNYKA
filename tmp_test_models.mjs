import { GoogleGenerativeAI } from "@google/generative-ai";
import 'dotenv/config';

const genAI = new GoogleGenerativeAI(process.env.VITE_GEMINI_API_KEY);

async function testModel(modelName) {
    try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent("Hola");
        console.log(`✅ ${modelName}: SUCCESS - ${result.response.text()}`);
    } catch (e) {
        console.log(`❌ ${modelName}: ERROR - ${e.message}`);
    }
}

async function run() {
    await testModel("gemini-3.1-flash-image-preview");
    await testModel("nano-banana-pro-preview");
    await testModel("gemini-3.1-pro-preview");
    await testModel("gemini-2.0-flash-exp");
    await testModel("gemini-2.5-pro");
}

run();
