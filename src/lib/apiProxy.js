import * as apiClient from './apiClient';

const originalFetch = window.fetch;

window.fetch = async (...args) => {
    let [resource, config] = args;
    if (typeof resource !== 'string') return originalFetch(...args);
    
    // Solo interceptar peticiones destinadas al backend de Node (ahora migrado a Supabase / Cliente)
    if (!resource.includes('/api/')) return originalFetch(...args);

    const safeJson = (data) => new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const safeError = (msg) => new Response(JSON.stringify({ error: msg }), { status: 400, headers: { 'Content-Type': 'application/json' } });

    try {
        const method = (config?.method || 'GET').toUpperCase();
        let bodyObj = {};
        if (config?.body) {
            if (typeof config.body === 'string') {
                try { bodyObj = JSON.parse(config.body); } catch(e) {}
            } else {
                bodyObj = config.body;
            }
        }

        // === AUTH ===
        if (resource.includes('/api/auth/login')) {
            const data = await apiClient.login(bodyObj.email, bodyObj.password);
            return safeJson(data);
        }
        if (resource.includes('/api/auth/signup')) {
            const data = await apiClient.signup(bodyObj.email, bodyObj.password);
            return safeJson(data);
        }

        // === PROJECTS ===
        if (resource.includes('/api/projects')) {
            if (config?.method === 'POST') {
                const data = await apiClient.createProject(bodyObj);
                return safeJson(data);
            }
            const data = await apiClient.getProjects();
            return safeJson(data);
        }

        // === CONTEXT FILES ===
        if (resource.includes('/api/design-studio/references')) {
            const data = await apiClient.getFiles(); // general
            const refsFormatted = { "Referencia Supabase": data.files || [] };
            return safeJson(refsFormatted);
        }
        
        if (resource.includes('/api/context-files')) {
            const data = await apiClient.getFiles();
            return safeJson(data);
        }
        if (resource.includes('/api/context-file')) {
            const urlObj = new URL(resource, window.location.origin);
            const path = urlObj.searchParams.get('path') || bodyObj.filePath;
            
            if (config?.method === 'DELETE') {
                await apiClient.deleteFile(path);
                return safeJson({ success: true });
            }
            if (config?.method === 'POST') {
                await apiClient.saveFile(path, bodyObj.content || '');
                return safeJson({ success: true });
            }
            // GET
            const content = await apiClient.getFileContent(path);
            return safeJson({ content });
        }
        if (resource.includes('/api/context-rename')) {
            await apiClient.renameFile(bodyObj.oldPath, bodyObj.newPath);
            return safeJson({ success: true });
        }
        if (resource.includes('/api/context-mkdir')) {
            await apiClient.saveFile(bodyObj.folder + '/.emptyFolderPlaceholder', '');
            return safeJson({ success: true });
        }
        if (resource.includes('/api/context-upload')) {
            // MUST pass config.body (the real FormData), NOT bodyObj (which is empty for multipart)
            if (!config?.body || !(config.body instanceof FormData)) {
                return safeError('Expected FormData for upload');
            }
            await apiClient.uploadFiles(config.body, null);
            return safeJson({ success: true });
        }

        // === AGENT FILES ===
        const agentMatch = resource.match(/\/api\/agent-(files|file|rename|mkdir|upload)\/([^\/?]+)/);
        // === FILE MANAGEMENT (intercented to Supabase Storage) ===
        if (resource.includes('/api/files/')) {
            const agentMatch = resource.match(/\/api\/files\/(files|file|rename|mkdir|upload)\/([^\/?]+)/);
            if (agentMatch) {
                const action = agentMatch[1];
                const agentId = agentMatch[2];
                const urlObj = new URL(resource, window.location.origin);
                
                if (action === 'files') {
                    const data = await apiClient.getFiles(agentId);
                    return safeJson(data);
                }
                if (action === 'file') {
                    const path = urlObj.searchParams.get('path') || bodyObj?.filePath;
                    if (config?.method === 'DELETE') { await apiClient.deleteFile(path); return safeJson({ success: true }); }
                    if (config?.method === 'POST') { await apiClient.saveFile(path, bodyObj?.content || ''); return safeJson({ success: true }); }
                    const content = await apiClient.getFileContent(path);
                    return safeJson({ content });
                }
                if (action === 'rename') {
                    await apiClient.renameFile(bodyObj.oldPath, bodyObj.newPath);
                    return safeJson({ success: true });
                }
                if (action === 'mkdir') {
                    await apiClient.saveFile(`${agentId}/${bodyObj.folder}/.emptyFolderPlaceholder`, '');
                    return safeJson({ success: true });
                }
                if (action === 'upload') {
                    await apiClient.uploadFiles(config.body, agentId);
                    return safeJson({ success: true });
                }
            }
        }

        // === CONTEXT ROUTES (for Design Studio) ===
        if (resource.includes('/api/context-upload')) {
            await apiClient.uploadFiles(config.body, null); // general context
            return safeJson({ success: true });
        }
        if (resource.includes('/api/context-mkdir')) {
            await apiClient.saveFile(`general/${bodyObj.folder}/.emptyFolderPlaceholder`, '');
            return safeJson({ success: true });
        }
        if (resource.includes('/api/context-file')) {
            const urlObj = new URL(resource, window.location.origin);
            const path = urlObj.searchParams.get('filePath') || bodyObj?.filePath;
            if (config?.method === 'POST') {
                await apiClient.saveFile(`general/${bodyObj.filePath}`, bodyObj.content);
                return safeJson({ success: true });
            }
            const content = await apiClient.getFileContent(`general/${path}`);
            return safeJson({ content });
        }
        if (resource.includes('/api/design-studio/references')) {
            // This usually maps to a listing of context_files. We reuse apiClient.getFiles
            const data = await apiClient.getFiles(null);
            // Format it for ArquitectoPage which expects grouped by category
            const grouped = {};
            data.files.forEach(f => {
                const cat = f.path.split('/')[0];
                if (!grouped[cat]) grouped[cat] = [];
                grouped[cat].push(f);
            });
            return safeJson(grouped);
        }

        // === AGENT DOCS & CHAT ===
        if (resource.includes('/api/agent-doc/')) {
            const urlObj = new URL(resource, window.location.origin);
            const agentId = resource.split('/api/agent-doc/')[1].split('?')[0];
            const projectId = urlObj.searchParams.get('projectId');
            const data = await apiClient.getAgentDoc(agentId, projectId);
            return safeJson(data);
        }
        if (resource.includes('/api/agent-blueprint/')) {
            return safeJson({ content: null });
        }
        if (resource.includes('/api/chat-history/')) {
            const urlObj = new URL(resource, window.location.origin);
            const agentId = resource.split('/api/chat-history/')[1].split('?')[0];
            const projectId = urlObj.searchParams.get('projectId');
            const data = await apiClient.getChatHistory(agentId, projectId);
            return safeJson(data);
        }
        if (resource.includes('/api/design-studio/designs')) {
            const urlObj = new URL(resource, window.location.origin);
            const projectId = urlObj.searchParams.get('projectId');
            if (config?.method === 'DELETE') {
                const id = resource.split('/').pop();
                await apiClient.deleteDesign(id);
                return safeJson({ success: true });
            }
            const data = await apiClient.getDesigns(projectId);
            return safeJson(data.designs || []);
        }
        if (resource.includes('/api/design-studio/save')) {
            await apiClient.saveDesign(bodyObj);
            return safeJson({ success: true });
        }

        // === CAD SESSIONS ===
        if (resource.includes('/api/cad-sessions')) {
            if (config?.method === 'POST') {
                const result = await apiClient.saveCadSession(bodyObj);
                return safeJson(result);
            }
            if (config?.method === 'DELETE') {
                const fileName = resource.split('/').pop();
                await apiClient.deleteCadSession(fileName);
                return safeJson({ success: true });
            }
            // Check if loading a specific session
            const sessionMatch = resource.match(/\/api\/cad-sessions\/(.+)/);
            if (sessionMatch) {
                const data = await apiClient.loadCadSession(sessionMatch[1]);
                return safeJson(data);
            }
            // List all sessions
            const sessions = await apiClient.getCadSessions();
            return safeJson(sessions);
        }

        // === DESIGN CONVERSATIONS (Gemini-style persistence) ===
        if (resource.includes('/api/conversations')) {
            const convMatch = resource.match(/\/api\/conversations\/([^\/]+)/);
            if (convMatch) {
                const convId = convMatch[1];
                // Messages sub-route
                if (resource.includes('/messages')) {
                    if (config?.method === 'POST') {
                        const msg = await apiClient.addMessage(convId, bodyObj);
                        return safeJson(msg);
                    }
                    const msgs = await apiClient.getConversationMessages(convId);
                    return safeJson(msgs);
                }
                if (config?.method === 'DELETE') {
                    await apiClient.deleteConversation(convId);
                    return safeJson({ success: true });
                }
                if (config?.method === 'PATCH' || config?.method === 'PUT') {
                    await apiClient.updateConversation(convId, bodyObj);
                    return safeJson({ success: true });
                }
                // GET single conversation with messages
                const msgs = await apiClient.getConversationMessages(convId);
                return safeJson({ id: convId, messages: msgs });
            }
            // List or create conversations
            if (config?.method === 'POST') {
                const conv = await apiClient.createConversation(bodyObj);
                return safeJson(conv);
            }
            const convs = await apiClient.getConversations();
            return safeJson(convs);
        }
        
        if (resource.includes('/api/chat')) {
            // Direct Gemini call with IMAGE GENERATION support
            const { ai } = await import('./gemini');
            if (!ai) return safeError('VITE_GEMINI_API_KEY not configured');

            const modelMap = {
                'nanobanan-2': 'gemini-3.1-flash-image-preview',
                'nanobanan-2-pro': 'gemini-3-pro-image-preview',
                'gemini-3.1-pro': 'gemini-2.5-pro',
                'gemini-3.1-pro-preview': 'gemini-2.5-pro',
                'gemini-1.5-pro': 'gemini-2.5-pro',
                'gemini-1.5-flash': 'gemini-2.0-flash',
                'gemini-2.0-flash-001': 'gemini-2.0-flash',
            };
            const rawModel = bodyObj.model || 'gemini-2.0-flash';
            const modelId = modelMap[rawModel] || rawModel;
            const isImageModel = rawModel.includes('nanobanan') || modelId.includes('image');
            console.log('[Chat] Using model:', modelId, isImageModel ? '(image capable)' : '');

            // Configure model — enable image output for NanoBanana models
            const modelConfig = {
                model: modelId,
                systemInstruction: bodyObj.systemPrompt || undefined,
            };
            if (isImageModel) {
                modelConfig.generationConfig = { responseModalities: ['TEXT', 'IMAGE'] };
            }
            const geminiModel = ai.getGenerativeModel(modelConfig);

            // Build history for the chat session (text only, skip images in history)
            const history = (bodyObj.history || []).slice(0, -1).map(m => ({
                role: m.role === 'user' ? 'user' : 'model',
                parts: [{ text: typeof m.content === 'string' ? m.content : (m.content || '') }]
            }));

            const chat = geminiModel.startChat({ history });

            // Build the final message, optionally with input image(s)
            let userParts = [{ text: bodyObj.message || '' }];
            
            const addImagePart = (imgBase64) => {
                const b64 = imgBase64.includes(',') ? imgBase64.split(',')[1] : imgBase64;
                const mimeMatch = imgBase64.match(/data:(.*?);/);
                userParts.push({ inlineData: { data: b64, mimeType: mimeMatch?.[1] || 'image/jpeg' } });
            };

            if (bodyObj.imagesBase64 && Array.isArray(bodyObj.imagesBase64)) {
                bodyObj.imagesBase64.forEach(addImagePart);
            } else if (bodyObj.imageBase64) {
                addImagePart(bodyObj.imageBase64);
            }

            const result = await chat.sendMessage(userParts);
            
            // Extract ALL parts: text + images
            let replyText = '';
            const images = [];
            const parts = result.response.candidates?.[0]?.content?.parts || [];
            
            for (const part of parts) {
                if (part.text) {
                    replyText += part.text;
                } else if (part.inlineData) {
                    // Convert image to data URL as immediate fallback
                    const dataUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                    let finalUrl = dataUrl;
                    
                    // Upload to Supabase storage and use public URL for persistence
                    try {
                        const { supabaseAdmin } = await import('./supabase');
                        const fileName = `generated/img-${Date.now()}-${images.length}.png`;
                        const binaryStr = atob(part.inlineData.data);
                        const bytes = new Uint8Array(binaryStr.length);
                        for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
                        const { error: uploadErr } = await supabaseAdmin.storage.from('agent_files').upload(fileName, bytes, { contentType: part.inlineData.mimeType, upsert: true });
                        if (!uploadErr) {
                            const { data: urlData } = supabaseAdmin.storage.from('agent_files').getPublicUrl(fileName);
                            if (urlData?.publicUrl) finalUrl = urlData.publicUrl;
                        }
                        console.log('[Chat] Saved generated image:', fileName);
                    } catch (e) {
                        console.warn('[Chat] Could not save image to storage:', e.message);
                    }
                    images.push(finalUrl);
                }
            }
            
            // Fallback if no parts detected
            if (!replyText && images.length === 0) {
                try { replyText = result.response.text(); } catch(e) { replyText = 'Sin respuesta'; }
            }

            return safeJson({ reply: replyText, images });
        }
        if (resource.includes('/api/ceo-orchestrate')) {
            const data = await apiClient.ceoOrchestrate();
            return safeJson(data);
        }
        if (resource.includes('/api/export-report')) {
            const data = await apiClient.ceoExport(bodyObj.projectId, bodyObj.agentIds);
            return safeJson(data);
        }
        if (resource.includes('/api/agent-status')) {
            return safeJson({ status: [] });
        }

        // ===== CONVERSATIONS CRUD =====
        if (resource.match(/\/api\/conversations\/([^/]+)\/messages$/) && method === 'POST') {
            const convId = resource.match(/\/api\/conversations\/([^/]+)\/messages$/)[1];
            const { supabase } = await import('./supabase');
            const { data, error } = await supabase.from('design_messages').insert({
                conversation_id: convId,
                role: bodyObj.role,
                content: bodyObj.content,
                image_urls: bodyObj.imageUrls || []
            }).select().single();
            return error ? safeError(error.message) : safeJson(data);
        }
        if (resource.match(/\/api\/conversations\/([^/]+)\/messages$/) && method === 'GET') {
            const convId = resource.match(/\/api\/conversations\/([^/]+)\/messages$/)[1];
            const { supabase } = await import('./supabase');
            const { data, error } = await supabase.from('design_messages')
                .select('*').eq('conversation_id', convId).order('created_at', { ascending: true });
            return error ? safeError(error.message) : safeJson(data || []);
        }
        if (resource.match(/\/api\/conversations\/([^/]+)$/) && method === 'DELETE') {
            const convId = resource.match(/\/api\/conversations\/([^/]+)$/)[1];
            const { supabase } = await import('./supabase');
            await supabase.from('design_messages').delete().eq('conversation_id', convId);
            const { error } = await supabase.from('design_conversations').delete().eq('id', convId);
            return error ? safeError(error.message) : safeJson({ ok: true });
        }
        if (resource === '/api/conversations' && method === 'POST') {
            const { supabase } = await import('./supabase');
            const { data: { user } } = await supabase.auth.getUser();
            const { data, error } = await supabase.from('design_conversations').insert({
                user_id: user?.id,
                title: bodyObj.title || 'Nueva conversación',
                mode: bodyObj.mode || 'arq',
                model_id: bodyObj.modelId || 'nanobanan-2',
                model_name: bodyObj.modelName || 'General'
            }).select().single();
            return error ? safeError(error.message) : safeJson(data);
        }
        if (resource === '/api/conversations' && method === 'GET') {
            const { supabase } = await import('./supabase');
            const { data, error } = await supabase.from('design_conversations')
                .select('*').order('updated_at', { ascending: false }).limit(50);
            return error ? safeError(error.message) : safeJson(data || []);
        }

        console.warn("Unmocked API route called:", resource);
        return safeError("Route migrated but not handled in proxy.");
    } catch (err) {
        console.error("API Proxy Error:", err);
        return safeError(err.message);
    }
};
