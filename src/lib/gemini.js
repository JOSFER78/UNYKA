import { GoogleGenerativeAI } from '@google/generative-ai';
import { supabase } from './supabase';

const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
export const ai = geminiApiKey ? new GoogleGenerativeAI(geminiApiKey) : null;

// Extractor helper: Replaces local Python scraper 
// Direct fetching of HTML in browser usually hits CORS. We fall back to AI browsing.
export async function scrapeWebsite(url) {
  try {
    const response = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
    const data = await response.json();
    if (data && data.contents) {
        // Very rough text extraction
        const el = document.createElement('html');
        el.innerHTML = data.contents;
        return el.innerText.replace(/\s+/g, ' ').trim().substring(0, 15000);
    }
  } catch(e) {
    console.warn("Scraper fallback failed:", e);
  }
  return "Could not load website directly.";
}

// Format Agent context text from Supabase bucket
export async function getAgentContextText(agentId) {
  let contextText = '';
  // Load general context
  const { data: generalFiles } = await supabase.storage.from('context_files').list('general');
  if (generalFiles) {
     for (const f of generalFiles) {
         if (f.name.endsWith('.md') || f.name.endsWith('.txt') || f.name.endsWith('.csv')) {
             const { data } = await supabase.storage.from('context_files').download(`general/${f.name}`);
             if (data) contextText += `\n\n--- Archivo General: ${f.name} ---\n` + await data.text();
         }
     }
  }
  // Load agent context
  if (agentId) {
     const { data: agentFiles } = await supabase.storage.from('context_files').list(agentId);
     if (agentFiles) {
         for (const f of agentFiles) {
             if (f.name.endsWith('.md') || f.name.endsWith('.txt') || f.name.endsWith('.csv')) {
                 const { data } = await supabase.storage.from('context_files').download(`${agentId}/${f.name}`);
                 if (data) contextText += `\n\n--- Archivo de Agente: ${f.name} ---\n` + await data.text();
             }
         }
     }
  }
  return contextText;
}

// Gemini chat handler
export async function createAgentChatSession(modelName, systemInstruction) {
    if (!ai) throw new Error("GEMINI_API_KEY is not configured.");
    const model = ai.getGenerativeModel({
        model: modelName,
        systemInstruction,
        tools: [
            { functionDeclarations: [
                { name: "leer_archivo", description: "Lee el contenido de un archivo de contexto o de output", parameters: { type: "object", properties: { filePath: { type: "string", description: "Relative path starting with context/ or output/" } }, required: ["filePath"] } },
                { name: "guardar_archivo", description: "Guarda un archivo de texto en el sistema", parameters: { type: "object", properties: { filepath: { type: "string" }, baseDomain: { type: "string" }, rawContent: { type: "string" } }, required: ["filepath", "rawContent"] } },
                { name: "actualizar_pagina", description: "Actualiza el html de la pagina interactiva en tiempo real", parameters: { type: "object", properties: { htmlContent: { type: "string", description: "The full raw HTML to display" } }, required: ["htmlContent"] } }
            ] }
        ]
    });
    return model.startChat();
}
