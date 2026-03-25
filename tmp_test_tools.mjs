import { GoogleGenerativeAI } from "@google/generative-ai";
import 'dotenv/config';

const genAI = new GoogleGenerativeAI(process.env.VITE_GEMINI_API_KEY);

async function testTools() {
    try {
        const model = genAI.getGenerativeModel({
            model: "gemini-3.1-flash-image-preview",
            tools: [
                { functionDeclarations: [
                    { name: "test_tool", description: "Test", parameters: { type: "object", properties: { a: { type: "string" } }, required: ["a"] } }
                ]}
            ]
        });
        const session = model.startChat();
        const res = await session.sendMessage("Hola");
        console.log("SUCCESS");
    } catch(e) {
        console.error("ERROR:", e);
    }
}

testTools();
