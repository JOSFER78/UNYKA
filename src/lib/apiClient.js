import { supabase, supabaseAdmin } from './supabase';
import { ai, createAgentChatSession, getAgentContextText, scrapeWebsite } from './gemini';

// --- AUTH ---
export const login = async (email, password) => {
    const { data: { session, user }, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return { token: session.access_token, user };
};

export const signup = async (email, password) => {
    const { data: { user }, error } = await supabase.auth.signUp({ email, password });
    if (error) throw new Error(error.message);
    const { data: { session } } = await supabase.auth.signInWithPassword({ email, password });
    return { token: session?.access_token, user };
};

// --- PROJECTS ---
export const getProjects = async () => {
    const { data, error } = await supabase.from('admin_projects').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return { projects: data || [] };
};

export const createProject = async (projectObj) => {
    const { data: { user } } = await supabase.auth.getUser();
    projectObj.user_id = user.id;
    const { data, error } = await supabase.from('admin_projects').insert(projectObj).select().single();
    if (error) throw new Error(error.message);
    return { project: data };
};

// --- FILES (Supabase Storage context_files bucket) ---
const prefixContext = (agentId) => agentId ? `${agentId}/` : 'general/';

export const getFiles = async (agentId = null) => {
    const prefix = prefixContext(agentId);
    const { data, error } = await supabaseAdmin.storage.from('context_files').list(agentId || 'general');
    if (error) return { files: [] };
    const files = data.filter(f => f.name !== '.emptyFolderPlaceholder').map(f => {
        const filePath = `${prefix}${f.name}`;
        const { data: publicUrlData } = supabase.storage.from('context_files').getPublicUrl(filePath);
        return {
            name: f.name,
            path: filePath,
            sizeBytes: f.metadata?.size || 0,
            url: publicUrlData.publicUrl,
            type: f.name.split('.').pop()
        };
    });
    return { files };
};

export const getFileContent = async (filePath) => {
    const { data, error } = await supabaseAdmin.storage.from('context_files').download(filePath);
    if (error) throw new Error(error.message);
    return await data.text();
};

export const saveFile = async (filePath, content, isAgentFile = false) => {
    const { error } = await supabaseAdmin.storage.from('context_files').upload(filePath, content, { upsert: true });
    if (error) throw new Error(error.message);
    return { success: true };
};

export const deleteFile = async (filePath, isAgentFile = false) => {
    const { error } = await supabaseAdmin.storage.from('context_files').remove([filePath]);
    if (error) throw new Error(error.message);
    return { success: true };
};

export const renameFile = async (oldPath, newPath) => {
    const { error } = await supabaseAdmin.storage.from('context_files').move(oldPath, newPath);
    if (error) throw new Error(error.message);
    return { success: true };
};

export const uploadFiles = async (formData, agentId = null) => {
    const files = formData.getAll('files');
    const folder = prefixContext(agentId);
    for (let f of files) {
       const { error } = await supabaseAdmin.storage.from('context_files').upload(`${folder}${f.name}`, f, { upsert: true });
       if (error) {
           console.error("Supabase upload error:", error);
           throw new Error(`Error uploading ${f.name}: ${error.message}`);
       }
    }
    return { success: true };
};

// --- AI CHAT & DOCS ---
export const getAgentDoc = async (agentId, projectId) => {
    if (projectId) {
        const { data, error } = await supabase.from('admin_agent_docs')
            .select('html_content').eq('project_id', projectId).eq('agent_id', agentId)
            .order('updated_at', { ascending: false }).limit(1).single();
        if (data?.html_content) return { html: data.html_content };
    }
    // Fallback: Check storage
    const { data: dbData } = await supabase.storage.from('agent_files').download(`${agentId}_latest.html`);
    if (dbData) {
        return { html: await dbData.text() };
    }
    return { html: null };
};

export const getChatHistory = async (agentId, projectId) => {
    if (!projectId) return { messages: [] };
    const { data } = await supabase.from('admin_chat_messages')
        .select('role, content').eq('project_id', projectId).eq('agent_id', agentId)
        .order('created_at', { ascending: true });
    return { messages: data || [] };
};

export const sendChat = async (agentId, projectId, message, history = [], model = 'gemini-1.5-pro', customContext = null, imageBase64 = null) => {
    if (!ai) throw new Error("Falta GEMINI_API_KEY");
    
    // Si no hay contexto personalizado, usar el de Marketing
    const contextText = await getAgentContextText(agentId);
    const systemPrompt = customContext || `Eres un asistente especialista crítico, proactivo y sumamente analítico.
Tu tarea es DEBATIR y ANALIZAR a fondo los documentos con el usuario. 
BASE DE CONOCIMIENTO (Contexto Físico):
${contextText.substring(0, 15000)}

INSTRUCCIONES CLAVE:
1. Pregunta, cuestiona y asegúrate de lo que el usuario quiere antes de hacer grandes cambios. Aporta perspectivas críticas.
2. Si el usuario te pide un entregable final visual (tablas, comparativas, paneles de costes), usa la herramienta "actualizar_pagina" para crear o modificar tu panel interactivo con HTML5 puro (divs, estilos modernos).
3. Si la decisión involucra a otros agentes, redacta un prompt muy elaborado con las conclusiones para que el usuario pueda enviárselo al responsable.
4. Responde SIEMPRE en Español de forma ejecutiva.`;

    if (projectId) {
        await supabase.from('admin_chat_messages').insert({ role: 'user', content: message, agent_id: agentId, project_id: projectId });
    }
    
    const modelMap = {
        'nanobanan-2': 'gemini-3.1-flash-image-preview',
        'nanobanan-2-pro': 'gemini-3-pro-image-preview',
        'gemini-1.5-pro': 'gemini-2.5-pro',
        'gemini-1.5-flash': 'gemini-2.0-flash',
        'gemini-3.1-pro': 'gemini-2.5-pro',
        'gemini-3.1-pro-preview': 'gemini-2.5-pro',
        'gemini-2.0-flash': 'gemini-2.0-flash',
        'pro-thinking': 'gemini-2.5-pro'
    };
    const validModel = modelMap[model] || model || 'gemini-2.5-pro';
    console.log("Using model:", validModel);
    const session = await createAgentChatSession(validModel, systemPrompt);
    
    // Formatear prompt con historial e imagen
    let historyText = "";
    if (history && history.length > 0) {
        historyText = "Historial:\n" + history.map(m => `${m.role}: ${m.content}`).join('\n') + "\n\n";
    } else if (projectId) {
        const prev = await getChatHistory(agentId, projectId);
        historyText = "Historial:\n" + prev.messages.map(m => `${m.role}: ${m.content}`).join('\n') + "\n\n";
    }

    const fullMessage = `${historyText}User: ${message}`;
    
    let aiResponse;
    if (imageBase64) {
        // Soporte simplificado para imágenes en sendMessage si es necesario (asumiendo que es base64 data url)
        const part = { inlineData: { data: imageBase64.split(',')[1], mimeType: "image/png" } };
        aiResponse = await session.sendMessage([fullMessage, part]);
    } else {
        aiResponse = await session.sendMessage(fullMessage);
    }
    const calls = typeof aiResponse.response.functionCalls === 'function' ? aiResponse.response.functionCalls() : aiResponse.response.functionCalls;
    const callResult = calls && calls.length > 0 ? calls[0] : null;
    
    let reply = aiResponse.response.text();
    let pageUpdated = false;
    let updatedHtml = null;
    
    if (callResult && callResult.name === 'actualizar_pagina') {
        updatedHtml = callResult.args.htmlContent;
        pageUpdated = true;
        reply = "He actualizado mi panel visual con la información solicitada.";
        
        if (projectId) {
            await supabase.from('admin_agent_docs').upsert({
                project_id: projectId, agent_id: agentId, html_content: updatedHtml
            });
        }
        await supabase.storage.from('agent_files').upload(`${agentId}_latest.html`, updatedHtml, { upsert: true });
    }
    
    if (projectId) {
        await supabase.from('admin_chat_messages').insert({ role: 'assistant', content: reply, agent_id: agentId, project_id: projectId });
    }
    
    return { reply, pageUpdated, updatedHtml };
};
export const getBlueprint = async () => { return { content: null }; };
export const getAgentStatus = async () => { return { status: [] }; };
export const ceoOrchestrate = async (projectId) => {
    // Basic implementation since previous didn't work without server 
    // This could just fetch all context and ask Gemini to orchestrate.
    const contextText = await getAgentContextText('ceo');
    const response = await sendChat('ceo', projectId, "Evalúa el estado actual a partir del contexto general y propón un plan para cada departamento. Haz un informe HTML visual.", null, 'gemini-1.5-pro');
    return { directive: response.reply, websiteDataScraped: false };
};

export const ceoExport = async (projectId, agentIds) => {
    // Fetch documents for the selected agents in this project
    const { data: docs } = await supabase.from('admin_agent_docs')
        .select('agent_id, html_content')
        .eq('project_id', projectId)
        .in('agent_id', agentIds || []);
        
    if (!docs || docs.length === 0) return { error: "No hay reportes generados aún." };
    
    let combinedHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Reporte Global</title>
<style>body{font-family:sans-serif;margin:40px;background:#f9f9f9;} .agent-section{background:#fff;padding:20px;border-radius:8px;margin-bottom:20px;box-shadow:0 2px 5px rgba(0,0,0,0.1);}</style>
</head><body>
<h1>Reporte Consolidado CEO</h1>`;

    docs.forEach(doc => {
       combinedHtml += `<div class="agent-section"><h2>Agente: ${doc.agent_id}</h2>${doc.html_content}</div>`;
    });
    combinedHtml += `</body></html>`;
    return { html: combinedHtml };
};

export const getDesigns = async (projectId) => {
    // We list from storage designs/
    const { data, error } = await supabaseAdmin.storage.from('agent_files').list('designs');
    if (error) return { designs: [] };
    const designs = await Promise.all(data.map(async f => {
        // Skip placeholders
        if (f.name === '.emptyFolderPlaceholder') return null;

        const { data: content } = await supabaseAdmin.storage.from('agent_files').download(`designs/${f.name}`);
        const text = await content.text();
        
        let selId = undefined;
        let finalName = f.name.replace('.md', '');
        
        // Parse selId from filename if it exists
        if (f.name.includes('__U__')) {
            const parts = finalName.split('__U__');
            selId = parts[0];
            finalName = parts[1];
        }

        return { id: f.name, name: finalName, selId, content: text, created_at: f.created_at };
    }));
    return { designs: designs.filter(Boolean) || [] };
};

export const saveDesign = async (design) => {
    const { name, content, selId } = design;
    
    let fileName = name;
    if (selId && selId !== 'general') {
        fileName = `${selId}__U__${name}`;
    }
    
    const { error } = await supabaseAdmin.storage.from('agent_files').upload(`designs/${fileName}.md`, content, { upsert: true });
    if (error) throw new Error(error.message);
    return { success: true };
};

export const deleteDesign = async (idOrName) => {
    // Since id is now f.name, it already includes the .md and __U__ prefix
    const fileName = idOrName.endsWith('.md') ? idOrName : `${idOrName}.md`;
    const { error } = await supabaseAdmin.storage.from('agent_files').remove([`designs/${fileName}`]);
    if (error) throw new Error(error.message);
    return { success: true };
};

// --- CAD SESSION PERSISTENCE ---
export const saveCadSession = async (sessionData) => {
    const id = `cad-${Date.now()}`;
    const payload = JSON.stringify({ ...sessionData, id, savedAt: new Date().toISOString() });
    const { error } = await supabaseAdmin.storage.from('agent_files').upload(`cad-sessions/${id}.json`, payload, { upsert: true, contentType: 'application/json' });
    if (error) throw new Error(error.message);
    return { id, success: true };
};

export const getCadSessions = async () => {
    const { data, error } = await supabaseAdmin.storage.from('agent_files').list('cad-sessions');
    if (error || !data) return [];
    const sessions = await Promise.all(data.filter(f => f.name.endsWith('.json')).map(async f => {
        try {
            const { data: blob } = await supabaseAdmin.storage.from('agent_files').download(`cad-sessions/${f.name}`);
            const text = await blob.text();
            const parsed = JSON.parse(text);
            return { id: parsed.id, title: parsed.title, model: parsed.model, mode: parsed.mode, msgCount: parsed.msgs?.length || 0, savedAt: parsed.savedAt, fileName: f.name };
        } catch { return null; }
    }));
    return sessions.filter(Boolean);
};

export const loadCadSession = async (fileName) => {
    const { data, error } = await supabaseAdmin.storage.from('agent_files').download(`cad-sessions/${fileName}`);
    if (error) throw new Error(error.message);
    const text = await data.text();
    return JSON.parse(text);
};

export const deleteCadSession = async (fileName) => {
    const { error } = await supabaseAdmin.storage.from('agent_files').remove([`cad-sessions/${fileName}`]);
    if (error) throw new Error(error.message);
    return { success: true };
};

// --- DESIGN CONVERSATIONS (Gemini-style persistence) ---
export const getConversations = async () => {
    const { data, error } = await supabaseAdmin.from('design_conversations')
        .select('*, design_messages(count)')
        .order('updated_at', { ascending: false })
        .limit(50);
    if (error) throw new Error(error.message);
    return data || [];
};

export const createConversation = async ({ title, mode, modelId, modelName }) => {
    const { data, error } = await supabaseAdmin.from('design_conversations')
        .insert({ title: title || 'Nueva conversación', mode: mode || 'arq', model_id: modelId, model_name: modelName })
        .select().single();
    if (error) throw new Error(error.message);
    return data;
};

export const updateConversation = async (id, updates) => {
    const { error } = await supabaseAdmin.from('design_conversations')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
    if (error) throw new Error(error.message);
    return { success: true };
};

export const deleteConversation = async (id) => {
    const { error } = await supabaseAdmin.from('design_conversations').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { success: true };
};

export const getConversationMessages = async (conversationId) => {
    const { data, error } = await supabaseAdmin.from('design_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data || [];
};

export const addMessage = async (conversationId, { role, content, imageUrls }) => {
    const { data, error } = await supabaseAdmin.from('design_messages')
        .insert({ conversation_id: conversationId, role, content: content || '', image_urls: imageUrls || [] })
        .select().single();
    if (error) throw new Error(error.message);
    // Also update conversation timestamp
    await supabaseAdmin.from('design_conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
    return data;
};
