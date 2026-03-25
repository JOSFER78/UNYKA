import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Activity, Globe, Cpu, RefreshCw, FileText, MessageSquare, Send, UserCheck, Search, Zap, CheckCircle, Mail, CalendarDays, ListChecks, Briefcase, BarChart3, Target, Megaphone, LogOut, FolderPlus, ChevronDown, Users, Eye, Trash2, Edit3, Upload, Folder, FilePlus, Save, X, PenTool, Image, Maximize2, Download } from 'lucide-react';
import '../marketing.css';

import { getProjects, createProject, getFiles, getFileContent, saveFile, deleteFile, renameFile, uploadFiles, getAgentStatus, getAgentDoc, sendChat, getBlueprint, ceoOrchestrate, ceoExport, getDesigns, saveDesign, deleteDesign } from '../lib/apiClient';
import { supabase } from '../lib/supabase';
import ArquitectoPage from './ArquitectoPage';

const API = '';

// ======== REGISTRY DE TODOS LOS MÓDULOS ========
const MODULES = [
  { id: 'ceo', name: 'Director CEO', group: 'Dirección', icon: <Users className="icon" />, color: '#f59e0b' },
  { id: 'market-content', name: 'Contenido y Mensaje', group: 'Auditoría', icon: <FileText className="icon" />, color: '#3b82f6' },
  { id: 'market-conversion', name: 'CRO y Embudos', group: 'Auditoría', icon: <Target className="icon" />, color: '#f59e0b' },
  { id: 'market-competitive', name: 'Estrategia Competitiva', group: 'Auditoría', icon: <Search className="icon" />, color: '#ef4444' },
  { id: 'market-technical', name: 'SEO y Técnico', group: 'Auditoría', icon: <Cpu className="icon" />, color: '#8b5cf6' },
  { id: 'market-strategy', name: 'Crecimiento', group: 'Auditoría', icon: <Activity className="icon" />, color: '#10b981' },
  { id: 'email-welcome', name: 'Email Bienvenida', group: 'Emails', icon: <Mail className="icon" />, color: '#06b6d4' },
  { id: 'email-nurture', name: 'Email Nurturing', group: 'Emails', icon: <Mail className="icon" />, color: '#14b8a6' },
  { id: 'email-launch', name: 'Email Lanzamiento', group: 'Emails', icon: <Megaphone className="icon" />, color: '#f43f5e' },
  { id: 'content-calendar', name: 'Calendario Contenidos', group: 'Plantillas', icon: <CalendarDays className="icon" />, color: '#a855f7' },
  { id: 'launch-checklist', name: 'Checklist Lanzamiento', group: 'Plantillas', icon: <ListChecks className="icon" />, color: '#22c55e' },
  { id: 'proposal-template', name: 'Propuesta Comercial', group: 'Plantillas', icon: <Briefcase className="icon" />, color: '#eab308' },
  { id: 'arquitecto', name: 'Arquitecto IA', group: 'Diseño', icon: <PenTool className="icon" />, color: '#d4a76a' },
];

const GROUPS = [...new Set(MODULES.map(m => m.group))];
const AUDIT_AGENTS = ['market-content', 'market-conversion', 'market-competitive', 'market-technical', 'market-strategy'];

// ======== MARKDOWN + DIFF PARSER ========
function parseMarkdown(mdText) {
  if (!mdText) return { __html: '' };
  let html = mdText;
  html = html.replace(/```diff([\s\S]*?)```/gm, (match, content) => {
    const lines = content.split('\n').filter(l => l.trim()).map(line => {
      if (line.startsWith('+')) return `<div class="diff-added">${line}</div>`;
      if (line.startsWith('-')) return `<div class="diff-removed">${line}</div>`;
      return `<div>${line}</div>`;
    }).join('');
    return `<div class="diff-container">${lines}</div>`;
  });
  html = html
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em>$1</em>')
    .replace(/^\* (.*$)/gim, '<li>$1</li>')
    .replace(/```([\s\S]*?)```/gm, '<pre><code>$1</code></pre>')
    .replace(/`(.*?)`/gm, '<code>$1</code>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>');
  html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>').replace(/<\/ul><br\/><ul>/gim, '');
  return { __html: `<p>${html}</p>` };
}

function isRawHtml(text) {
  if (!text) return false;
  const clean = text.replace(/```html/g, '').replace(/```/g, '').trim();
  return clean.startsWith('<div') || clean.startsWith('<style') || clean.startsWith('<section') || clean.startsWith('<main');
}

function RenderContent({ text }) {
  if (!text) return <div className="empty-state">Sin contenido generado aún.</div>;
  if (isRawHtml(text)) {
    return <div className="rendered-html" dangerouslySetInnerHTML={{ __html: text.replace(/```html/g, '').replace(/```/g, '').trim() }} />;
  }
  return <div className="parsed-markdown" dangerouslySetInnerHTML={parseMarkdown(text)} />;
}

// ======== PROJECT SELECTOR ========
function ProjectSelector({ token, activeProject, onSelect }) {
  const [projects, setProjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const loadProjects = useCallback(() => {
    getProjects().then(d => setProjects(d.projects || [])).catch(() => {});
  }, []);

  useEffect(loadProjects, [loadProjects]);

  const createProjectHandler = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const data = await createProject({ name: newName.trim() });
      if (data.project) { onSelect(data.project); setNewName(''); loadProjects(); }
    } catch (e) {}
    setCreating(false);
  };

  return (
    <div className="project-selector">
      <button className="project-btn" onClick={() => setOpen(!open)}>
        <span className="project-name">{activeProject?.name || 'Seleccionar Proyecto'}</span>
        <ChevronDown className="icon-sm" />
      </button>
      {open && (
        <div className="project-dropdown">
          {projects.length === 0 && <p className="dropdown-empty">Sin proyectos. Crea uno nuevo.</p>}
          {projects.map(p => (
            <button key={p.id} className={`project-item ${activeProject?.id === p.id ? 'active' : ''}`}
              onClick={() => { onSelect(p); setOpen(false); }}>
              {p.name}
              {p.parent_id && <span className="sub-badge">Sub</span>}
            </button>
          ))}
          <div className="project-create">
            <input placeholder="Nuevo proyecto..." value={newName} onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createProjectHandler()} />
            <button onClick={createProjectHandler} disabled={creating}>
              <FolderPlus className="icon-sm" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
// ======== FILE MANAGER (Full CRUD) ========
function FileManager({ token }) {
  const [files, setFiles] = useState([]);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [renaming, setRenaming] = useState(null);
  const [renameVal, setRenameVal] = useState('');
  const [creating, setCreating] = useState(null); // 'file' | 'folder' | null
  const [createName, setCreateName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const loadFiles = useCallback(() => {
    getFiles().then(d => setFiles(d.files || [])).catch(() => {});
  }, []);
  useEffect(loadFiles, [loadFiles]);

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const openFile = async (f) => {
    if (f.type === 'folder') return;
    try {
      const content = await getFileContent(f.path);
      if (content !== null) { setPreview({ name: f.name, content: content, path: f.path }); setEditContent(content); setEditing(false); }
    } catch(err) {}
  };

  const handleSaveFile = async () => {
    if (!preview) return;
    try {
      await saveFile(preview.path, editContent);
      setPreview({ ...preview, content: editContent });
      setEditing(false);
      loadFiles();
    } catch(err) {}
  };

  const deleteItem = async (filePath) => {
    if (!confirm(`¿Eliminar "${filePath}"?`)) return;
    try {
      await deleteFile(filePath);
      if (preview?.path === filePath) setPreview(null);
      loadFiles();
    } catch(err) {}
  };

  const renameItem = async (oldPath) => {
    if (!renameVal.trim()) { setRenaming(null); return; }
    try {
      const dir = oldPath.includes('/') ? oldPath.substring(0, oldPath.lastIndexOf('/') + 1) : '';
      await renameFile(oldPath, dir + renameVal.trim());
      setRenaming(null);
      loadFiles();
    } catch(err) {}
  };

  const createItem = async () => {
    if (!createName.trim()) { setCreating(null); return; }
    try {
      if (creating === 'folder') {
        await saveFile(createName.trim() + '/.emptyFolderPlaceholder', '');
      } else {
        await saveFile(createName.trim(), '');
      }
      setCreating(null); setCreateName('');
      loadFiles();
    } catch(err) {}
  };

  const handleUploadFiles = async (fileList) => {
    const formData = new FormData();
    for (const f of fileList) formData.append('files', f);
    formData.append('folder', '');
    try {
      await uploadFiles(formData);
      loadFiles();
    } catch(err) {}
  };

  const handleDrop = (e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files); };

  const fileCount = files.filter(f => f.type === 'file').length;

  return (
    <>
      <div className="ref-files-section">
        <button className="ref-files-toggle" onClick={() => setOpen(!open)}>
          <FileText className="icon-sm" />
          <span>Archivos de Referencia</span>
          <span className="ref-count">{fileCount}</span>
          <ChevronDown className={`icon-sm chevron ${open ? 'rotated' : ''}`} />
        </button>
        {open && (
          <div className={`ref-files-list ${dragOver ? 'drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}>

            {/* Toolbar */}
            <div className="fm-toolbar">
              <button title="Subir archivos" onClick={() => fileInputRef.current?.click()}><Upload className="icon-sm" /></button>
              <button title="Nuevo archivo" onClick={() => { setCreating('file'); setCreateName(''); }}><FilePlus className="icon-sm" /></button>
              <button title="Nueva carpeta" onClick={() => { setCreating('folder'); setCreateName(''); }}><FolderPlus className="icon-sm" /></button>
              <input ref={fileInputRef} type="file" multiple hidden onChange={e => { if (e.target.files.length) uploadFiles(e.target.files); e.target.value = ''; }} />
            </div>

            {/* Create inline */}
            {creating && (
              <div className="fm-create-row">
                <span>{creating === 'folder' ? '📁' : '📄'}</span>
                <input autoFocus placeholder={creating === 'folder' ? 'nombre-carpeta' : 'nombre.md'}
                  value={createName} onChange={e => setCreateName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') createItem(); if (e.key === 'Escape') setCreating(null); }} />
                <button onClick={createItem}>✓</button>
                <button onClick={() => setCreating(null)}>✕</button>
              </div>
            )}

            {/* File list */}
            {files.length === 0 && !creating && <p className="ref-empty">Arrastra archivos aquí o usa ＋</p>}
            {files.map(f => (
              <div key={f.path} className={`ref-file-item ${f.type}`}>
                {renaming === f.path ? (
                  <div className="fm-rename-row">
                    <input autoFocus value={renameVal} onChange={e => setRenameVal(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') renameItem(f.path); if (e.key === 'Escape') setRenaming(null); }} />
                    <button onClick={() => renameItem(f.path)}>✓</button>
                    <button onClick={() => setRenaming(null)}>✕</button>
                  </div>
                ) : (
                  <>
                    <span className="fm-item-click" onClick={() => openFile(f)}>
                      {f.type === 'folder' ? <Folder className="icon-sm" /> : <FileText className="icon-sm" />}
                      <span className="ref-file-name">{f.name}</span>
                    </span>
                    {f.type === 'file' && <span className="ref-file-size">{formatSize(f.size)}</span>}
                    <div className="fm-actions">
                      <button title="Renombrar" onClick={() => { setRenaming(f.path); setRenameVal(f.name); }}><Edit3 className="icon-xs" /></button>
                      <button title="Eliminar" onClick={() => deleteItem(f.path)}><Trash2 className="icon-xs" /></button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {dragOver && <div className="fm-drop-zone">⬇ Soltar archivos aquí</div>}
          </div>
        )}
      </div>

      {/* Preview / Edit modal */}
      {preview && (
        <div className="ref-preview-overlay" onClick={() => setPreview(null)}>
          <div className="ref-preview-modal" onClick={e => e.stopPropagation()}>
            <div className="ref-preview-header">
              <h3>{preview.name}</h3>
              <div className="fm-modal-actions">
                {!editing ? (
                  <button className="fm-edit-btn" onClick={() => setEditing(true)}><Edit3 className="icon-sm" /> Editar</button>
                ) : (
                  <button className="fm-save-btn" onClick={saveFile}><Save className="icon-sm" /> Guardar</button>
                )}
                <button className="ref-preview-close" onClick={() => setPreview(null)}><X className="icon-sm" /></button>
              </div>
            </div>
            {editing ? (
              <textarea className="ref-edit-area custom-scrollbar" value={editContent} onChange={e => setEditContent(e.target.value)} />
            ) : (
              <pre className="ref-preview-content custom-scrollbar">{preview.content}</pre>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ======== AGENT FILES PANEL (per-agent output) ========
function AgentFiles({ agentId, token, refreshTrigger }) {
  const [files, setFiles] = useState([]);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [renaming, setRenaming] = useState(null);
  const [renameVal, setRenameVal] = useState('');
  const [creating, setCreating] = useState(null);
  const [createName, setCreateName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const loadFiles = useCallback(() => {
    getFiles(agentId).then(d => setFiles(d.files || [])).catch(() => {});
  }, [agentId]);

  useEffect(loadFiles, [loadFiles, refreshTrigger]);

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const openFile = async (f) => {
    if (f.type === 'folder') return;
    try {
      const content = await getFileContent(f.path);
      if (content !== null) { setPreview({ name: f.name, content: content, path: f.path }); setEditContent(content); setEditing(false); }
    } catch(err) {}
  };

  const handleSaveFile = async () => {
    if (!preview) return;
    try {
      await saveFile(preview.path, editContent);
      setPreview({ ...preview, content: editContent });
      setEditing(false);
      loadFiles();
    } catch(err) {}
  };

  const deleteItem = async (filePath) => {
    if (!confirm(`¿Eliminar "${filePath}"?`)) return;
    try {
      await deleteFile(filePath);
      if (preview?.path === filePath) setPreview(null);
      loadFiles();
    } catch(err) {}
  };

  const renameItem = async (oldPath) => {
    if (!renameVal.trim()) { setRenaming(null); return; }
    try {
      const dir = oldPath.includes('/') ? oldPath.substring(0, oldPath.lastIndexOf('/') + 1) : '';
      await renameFile(oldPath, dir + renameVal.trim());
      setRenaming(null);
      loadFiles();
    } catch(err) {}
  };

  const createItem = async () => {
    if (!createName.trim()) { setCreating(null); return; }
    try {
      if (creating === 'folder') {
        await saveFile(agentId + '/' + createName.trim() + '/.emptyFolderPlaceholder', '');
      } else {
        await saveFile(agentId + '/' + createName.trim(), '');
      }
      setCreating(null); setCreateName('');
      loadFiles();
    } catch(err) {}
  };

  const handleUploadFiles = async (fileList) => {
    const formData = new FormData();
    for (const f of fileList) formData.append('files', f);
    formData.append('folder', '');
    try {
      await uploadFiles(formData, agentId);
      loadFiles();
    } catch(err) {}
  };

  const handleDrop = (e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files.length) handleUploadFiles(e.dataTransfer.files); };

  const fileCount = files.filter(f => f.type === 'file').length;

  return (
    <>
      <div className="agent-files-section">
        <button className="agent-files-toggle" onClick={() => setOpen(!open)}>
          <Folder className="icon-sm" />
          <span>Archivos del Agente</span>
          <span className="ref-count">{fileCount}</span>
          <ChevronDown className={`icon-sm chevron ${open ? 'rotated' : ''}`} />
        </button>
        {open && (
          <div className={`agent-files-list ${dragOver ? 'drag-over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}>

            <div className="fm-toolbar">
              <button title="Subir archivos" onClick={() => fileInputRef.current?.click()}><Upload className="icon-sm" /></button>
              <button title="Nuevo archivo" onClick={() => { setCreating('file'); setCreateName(''); }}><FilePlus className="icon-sm" /></button>
              <button title="Nueva carpeta" onClick={() => { setCreating('folder'); setCreateName(''); }}><FolderPlus className="icon-sm" /></button>
              <input ref={fileInputRef} type="file" multiple hidden onChange={e => { if (e.target.files.length) handleUploadFiles(e.target.files); e.target.value = ''; }} />
            </div>

            {creating && (
              <div className="fm-create-row">
                <span>{creating === 'folder' ? '📁' : '📄'}</span>
                <input autoFocus placeholder={creating === 'folder' ? 'nombre-carpeta' : 'nombre.html'}
                  value={createName} onChange={e => setCreateName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') createItem(); if (e.key === 'Escape') setCreating(null); }} />
                <button onClick={createItem}>✓</button>
                <button onClick={() => setCreating(null)}>✕</button>
              </div>
            )}

            {files.length === 0 && !creating && <p className="ref-empty">Sin archivos. Usa el chat o sube archivos ⬆</p>}
            {files.map(f => (
              <div key={f.path} className={`ref-file-item ${f.type}`}>
                {renaming === f.path ? (
                  <div className="fm-rename-row">
                    <input autoFocus value={renameVal} onChange={e => setRenameVal(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') renameItem(f.path); if (e.key === 'Escape') setRenaming(null); }} />
                    <button onClick={() => renameItem(f.path)}>✓</button>
                    <button onClick={() => setRenaming(null)}>✕</button>
                  </div>
                ) : (
                  <>
                    <span className="fm-item-click" onClick={() => openFile(f)}>
                      {f.type === 'folder' ? <Folder className="icon-sm" /> : <FileText className="icon-sm" />}
                      <span className="ref-file-name">{f.name}</span>
                    </span>
                    {f.type === 'file' && <span className="ref-file-size">{formatSize(f.size)}</span>}
                    <div className="fm-actions">
                      <button title="Renombrar" onClick={() => { setRenaming(f.path); setRenameVal(f.name); }}><Edit3 className="icon-xs" /></button>
                      <button title="Eliminar" onClick={() => deleteItem(f.path)}><Trash2 className="icon-xs" /></button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {dragOver && <div className="fm-drop-zone">⬇ Soltar archivos aquí</div>}
          </div>
        )}
      </div>

      {preview && (
        <div className="ref-preview-overlay" onClick={() => setPreview(null)}>
          <div className="ref-preview-modal" onClick={e => e.stopPropagation()}>
            <div className="ref-preview-header">
              <h3>{preview.name}</h3>
              <div className="fm-modal-actions">
                {!editing ? (
                  <button className="fm-edit-btn" onClick={() => setEditing(true)}><Edit3 className="icon-sm" /> Editar</button>
                ) : (
                  <button className="fm-save-btn" onClick={handleSaveFile}><Save className="icon-sm" /> Guardar</button>
                )}
                <button className="ref-preview-close" onClick={() => setPreview(null)}><X className="icon-sm" /></button>
              </div>
            </div>
            {editing ? (
              <textarea className="ref-edit-area custom-scrollbar" value={editContent} onChange={e => setEditContent(e.target.value)} />
            ) : preview.name.endsWith('.html') || preview.name.endsWith('.htm') ? (
              <div className="rendered-html agent-html-preview" dangerouslySetInnerHTML={{ __html: preview.content }} />
            ) : (
              <pre className="ref-preview-content custom-scrollbar">{preview.content}</pre>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ======== COMPONENTE: PÁGINA DE AGENTE ========
function AgentPage({ mod, model, token, projectId }) {
  const [doc, setDoc] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('Pensando...');
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [blueprint, setBlueprint] = useState(null);
  const chatEndRef = useRef(null);
  const [filesRefresh, setFilesRefresh] = useState(0);

  const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
  const isCeo = mod.id === 'ceo';

  useEffect(() => {
    if (isCeo) { setDoc(null); setBlueprint(null); }
    else {
      const qs = projectId ? `?projectId=${projectId}` : '';
      fetch(`${API}/api/agent-doc/${mod.id}${qs}`, { headers })
        .then(r => r.json()).then(d => setDoc(d.html || null)).catch(() => setDoc(null));
      fetch(`${API}/api/agent-blueprint/${mod.id}`)
        .then(r => r.json()).then(d => setBlueprint(d.content || null)).catch(() => setBlueprint(null));
    }
    const qs = projectId ? `?projectId=${projectId}` : '';
    fetch(`${API}/api/chat-history/${isCeo ? 'ceo' : mod.id}${qs}`, { headers })
      .then(r => r.json()).then(d => setChatMessages(d.messages || [])).catch(() => setChatMessages([]));
    setShowBlueprint(false);
  }, [mod.id, projectId]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages, isChatting]);

  useEffect(() => {
    if (!isChatting) return;
    const msgs = ['Investigando archivos...', 'Cruzando contexto...', 'Redactando...', 'Aplicando cambios...', 'Validando...'];
    let i = 0;
    setLoadingMsg(msgs[0]);
    const iv = setInterval(() => { i = (i + 1) % msgs.length; setLoadingMsg(msgs[i]); }, 2500);
    return () => clearInterval(iv);
  }, [isChatting]);

  const persistChat = (msgs) => {
    fetch(`${API}/api/chat-history/${isCeo ? 'ceo' : mod.id}`, {
      method: 'POST', headers,
      body: JSON.stringify({ messages: msgs, projectId })
    }).catch(() => {});
  };

  const handleGenerate = async () => {
    if (isCeo) return;
    setIsGenerating(true);
    try {
      const res = await fetch(`${API}/api/agent-doc/${mod.id}`, {
        method: 'POST', headers,
        body: JSON.stringify({ model, projectId })
      });
      const data = await res.json();
      if (data.html) setDoc(data.html);
    } catch (err) {
      setDoc(`<div style="color:#f87171;padding:2rem;">Error: ${err.message}</div>`);
    } finally { setIsGenerating(false); }
  };

  const handleSend = async () => {
    if (!currentMessage.trim()) return;
    const userText = currentMessage;
    const newHistory = [...chatMessages, { role: 'user', content: userText }];
    setChatMessages(newHistory);
    setCurrentMessage('');
    setIsChatting(true);
    try {
      const res = await fetch(`${API}/api/chat`, {
        method: 'POST', headers,
        body: JSON.stringify({ message: userText, agentId: isCeo ? null : mod.id, history: chatMessages.slice(-8), model, projectId })
      });
      const data = await res.json();
      const finalMsgs = [...newHistory, { role: 'model', content: data.reply }];
      setChatMessages(finalMsgs);
      persistChat(finalMsgs);
      if (data.reply && data.reply.includes('ACCIÓN TÁCTICA EJECUTADA')) setFilesRefresh(n => n + 1);
      // Auto-update doc panel if agent updated its page
      if (data.pageUpdated && data.updatedHtml) {
        setDoc(data.updatedHtml);
        setDocOpen(true);
      }
    } catch (err) {
      const finalMsgs = [...newHistory, { role: 'model', content: `[ERROR: ${err.message}]` }];
      setChatMessages(finalMsgs);
      persistChat(finalMsgs);
    } finally { setIsChatting(false); }
  };

  const [chatOpen, setChatOpen] = useState(true);
  const [docOpen, setDocOpen] = useState(true);

  // CEO orchestration
  const [isOrchestrating, setIsOrchestrating] = useState(false);
  const [orchProgress, setOrchProgress] = useState({});
  const [orchSummary, setOrchSummary] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportSelection, setExportSelection] = useState({});
  const [isExporting, setIsExporting] = useState(false);
  const [reportPages, setReportPages] = useState({}); // { agentId: htmlString }
  const [activeReportTab, setActiveReportTab] = useState(null);

  // Load existing reports on mount
  useEffect(() => {
    if (!isCeo) return;
    const loadExisting = async () => {
      const pages = {};
      for (const id of AUDIT_AGENTS) {
        try {
          const qs = projectId ? `?projectId=${projectId}` : '';
          const r = await fetch(`${API}/api/agent-doc/${id}${qs}`, { headers });
          const d = await r.json();
          if (d.html) pages[id] = d.html;
        } catch {}
      }
      if (Object.keys(pages).length > 0) {
        setReportPages(pages);
        setActiveReportTab(Object.keys(pages)[0]);
      }
    };
    loadExisting();
  }, [isCeo, projectId]);

  const handleOrchestrate = async () => {
    setIsOrchestrating(true);
    setReportPages({});
    setActiveReportTab(null);
    const progress = {};
    AUDIT_AGENTS.forEach(id => { progress[id] = 'working'; });
    setOrchProgress({...progress});
    try {
      const res = await fetch(`${API}/api/ceo-orchestrate`, {
        method: 'POST', headers,
        body: JSON.stringify({ model, projectId, agentIds: AUDIT_AGENTS })
      });
      const data = await res.json();
      setOrchSummary(data.summary);
      const finalProgress = {};
      AUDIT_AGENTS.forEach(id => {
        finalProgress[id] = data.results?.[id]?.status || 'error';
      });
      setOrchProgress(finalProgress);

      // Fetch generated pages inline
      const pages = {};
      for (const id of AUDIT_AGENTS) {
        if (finalProgress[id] === 'done') {
          try {
            const qs = projectId ? `?projectId=${projectId}` : '';
            const r = await fetch(`${API}/api/agent-doc/${id}${qs}`, { headers });
            const d = await r.json();
            if (d.html) pages[id] = d.html;
          } catch {}
        }
      }
      setReportPages(pages);
      if (Object.keys(pages).length > 0) setActiveReportTab(Object.keys(pages)[0]);
    } catch (err) {
      AUDIT_AGENTS.forEach(id => { progress[id] = 'error'; });
      setOrchProgress({...progress});
    } finally { setIsOrchestrating(false); }
  };

  const handleExport = async () => {
    const selected = Object.entries(exportSelection).filter(([,v]) => v).map(([k]) => k);
    if (selected.length === 0) return;
    setIsExporting(true);
    try {
      const res = await fetch(`${API}/api/export-report`, {
        method: 'POST', headers,
        body: JSON.stringify({ agentIds: selected, projectId, title: 'Informe Nexhous AI' })
      });
      const data = await res.json();
      if (data.html) {
        const blob = new Blob([data.html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `Informe_Nexhous_${new Date().toISOString().slice(0,10)}.html`;
        a.click(); URL.revokeObjectURL(url);
      }
    } catch (err) { console.error(err); }
    finally { setIsExporting(false); setShowExportModal(false); }
  };

  // CEO mode: orchestration + inline report viewer + chat
  if (isCeo) {
    const agentNames = { 'market-content': 'Contenido', 'market-conversion': 'CRO', 'market-competitive': 'Competitiva', 'market-technical': 'SEO', 'market-strategy': 'Crecimiento' };
    const statusColors = { working: '#f59e0b', done: '#22c55e', error: '#ef4444' };
    const hasPages = Object.keys(reportPages).length > 0;
    return (
      <div className="agent-page ceo-page">
        <div className="ceo-orchestration-panel custom-scrollbar">
          <div className="ceo-orch-header">
            <h2>🏢 Centro de Control CEO</h2>
            <div className="ceo-orch-actions">
              <button className={`orch-btn ${isOrchestrating ? 'pulsing' : ''}`} onClick={handleOrchestrate} disabled={isOrchestrating}>
                {isOrchestrating ? <><RefreshCw className="icon spinning mr-2" /> Orquestando...</> : <>🚀 {hasPages ? 'Regenerar Informe' : 'Generar Informe Completo'}</>}
              </button>
              {hasPages && (
                <button className="export-all-btn" onClick={() => { const sel = {}; AUDIT_AGENTS.forEach(id => { sel[id] = true; }); setExportSelection(sel); setShowExportModal(true); }}>
                  <Download className="icon-sm mr-2" /> Exportar
                </button>
              )}
            </div>
          </div>

          {orchSummary && <div className="ceo-summary"><strong>Resumen CEO:</strong> {orchSummary}</div>}

          {/* Progress cards during orchestration */}
          {isOrchestrating && (
            <div className="orch-cards">
              {AUDIT_AGENTS.map(id => (
                <div key={id} className={`orch-card ${orchProgress[id] || ''}`}>
                  <span className="orch-dot" style={{ background: statusColors[orchProgress[id]] || '#3a4555' }} />
                  <span className="orch-name">{agentNames[id]}</span>
                  <span className="orch-status">
                    {orchProgress[id] === 'working' && <RefreshCw className="icon-sm spinning" />}
                    {orchProgress[id] === 'done' && <CheckCircle className="icon-sm" style={{ color: '#22c55e' }} />}
                    {orchProgress[id] === 'error' && '❌'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Tabbed report viewer */}
          {hasPages && !isOrchestrating && (
            <>
              <div className="report-tabs">
                {AUDIT_AGENTS.filter(id => reportPages[id]).map(id => (
                  <button key={id} className={`report-tab ${activeReportTab === id ? 'active' : ''}`} onClick={() => setActiveReportTab(id)}>
                    {agentNames[id]}
                  </button>
                ))}
              </div>
              <div className="report-viewer">
                {activeReportTab && reportPages[activeReportTab] && (
                  <div className="rendered-html" dangerouslySetInnerHTML={{ __html: reportPages[activeReportTab] }} />
                )}
              </div>
            </>
          )}

          {!hasPages && !isOrchestrating && (
            <div className="ceo-empty">
              <p>Pulsa <strong>"Generar Informe Completo"</strong> para que el CEO analice tu proyecto y delegue a todos los agentes. Cada uno generará su página de informe visual.</p>
            </div>
          )}
        </div>

        <div className="chat-panel">
          <div className="chat-panel-header">
            <div className="chat-header-left">
              <Users className="icon" style={{ color: mod.color }} />
              <span>Chat con el CEO</span>
            </div>
          </div>
          <div className="chat-messages custom-scrollbar">
            {chatMessages.length === 0 && (
              <div className="empty-chat">
                <p>Soy el <strong>Director CEO</strong>. Puedo asignar tareas a todos los agentes, revisar informes y coordinar la estrategia.</p>
              </div>
            )}
            {chatMessages.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>
                <div className="msg-role">{m.role === 'user' ? 'Tú' : 'CEO'}</div>
                <RenderContent text={m.content} />
              </div>
            ))}
            {isChatting && (
              <div className="msg model loading-msg">
                <RefreshCw className="icon spinning" style={{ color: mod.color }} />
                <span>{loadingMsg}</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          <div className="chat-input-bar">
            <input type="text" placeholder="Habla con el CEO, asigna tareas..."
              value={currentMessage} onChange={e => setCurrentMessage(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()} className="chat-input" />
            <button className="send-btn" onClick={handleSend} disabled={isChatting} style={{ background: mod.color }}>
              <Send className="icon" />
            </button>
          </div>
        </div>

        {showExportModal && (
          <div className="ref-preview-overlay" onClick={() => setShowExportModal(false)}>
            <div className="export-modal" onClick={e => e.stopPropagation()}>
              <h3>📥 Exportar Informe Multi-Página</h3>
              <p className="export-sub">Selecciona las páginas a incluir:</p>
              <div className="export-checks">
                {AUDIT_AGENTS.map(id => (
                  <label key={id} className="export-check">
                    <input type="checkbox" checked={!!exportSelection[id]} onChange={e => setExportSelection({...exportSelection, [id]: e.target.checked})} />
                    <span>{agentNames[id]}</span>
                  </label>
                ))}
              </div>
              <div className="export-modal-actions">
                <button className="orch-btn" onClick={handleExport} disabled={isExporting}>
                  {isExporting ? <><RefreshCw className="icon-sm spinning mr-2" /> Generando...</> : <>📥 Descargar HTML</>}
                </button>
                <button className="blueprint-toggle" onClick={() => setShowExportModal(false)}>Cancelar</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Export single agent page
  const handleExportSingle = () => {
    if (!doc) return;
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>${mod.name} — Informe</title><style>body{background:#0a0c14;color:#f1f5f9;font-family:'Inter','Segoe UI',system-ui,sans-serif;padding:2rem;} @media print{body{background:white;color:#1e293b;}}</style></head><body>${doc}</body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${mod.name.replace(/\s/g, '_')}_${new Date().toISOString().slice(0,10)}.html`;
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className={`agent-page ${!docOpen ? 'doc-collapsed' : ''} ${!chatOpen ? 'chat-collapsed' : ''}`}>
      <div className={`doc-panel custom-scrollbar ${!docOpen ? 'collapsed' : ''}`}>
        <div className="doc-header">
          <div className="doc-title-row">
            <span className="doc-icon" style={{ color: mod.color }}>{mod.icon}</span>
            {docOpen && <h1 className="doc-title">{mod.name}</h1>}
            {docOpen && blueprint && (
              <button className="blueprint-toggle" onClick={() => setShowBlueprint(!showBlueprint)} title="Ver Skills y Directrices del Agente">
                {showBlueprint ? '✕ Cerrar' : '📜 Directrices'}
              </button>
            )}
          </div>
          <div className="doc-header-actions">
            {docOpen && doc && (
              <button className="export-single-btn" onClick={handleExportSingle} title="Exportar esta página como HTML">
                <Download className="icon-sm" />
              </button>
            )}
            {docOpen && (
              <button className={`gen-btn ${isGenerating ? 'pulsing' : ''}`} onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating ? <><RefreshCw className="icon spinning mr-2" /> Generando...</> : <><Zap className="icon mr-2" /> {doc ? 'Regenerar' : 'Generar Informe'}</>}
              </button>
            )}
            <button className="collapse-btn" onClick={() => setDocOpen(!docOpen)} title={docOpen ? 'Plegar documento' : 'Desplegar documento'}>
              {docOpen ? '◀' : '▶'}
            </button>
          </div>
        </div>
        {docOpen && (
          <div className="doc-body">
            <AgentFiles agentId={mod.id} token={token} refreshTrigger={filesRefresh} />
            {showBlueprint && blueprint ? (
              <div className="blueprint-panel"><RenderContent text={blueprint} /></div>
            ) : doc ? (
              <>
                <div className="ownership-badge" style={{ borderLeftColor: mod.color }}>
                  <span className="ownership-icon" style={{ color: mod.color }}>{mod.icon}</span>
                  Panel interactivo de <strong>{mod.name}</strong> — Grupo: {mod.group}
                </div>
                <div className="rendered-html" dangerouslySetInnerHTML={{ __html: doc }} />
              </>
            ) : (
              <div className="empty-doc">
                <h3>Sin página</h3>
                <p>Pulsa "Generar Informe" o <strong>chatea con {mod.name}</strong> para que construya su panel interactivo.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className={`chat-panel ${!chatOpen ? 'collapsed' : ''}`}>
        <div className="chat-panel-header">
          <div className="chat-header-left">
            <MessageSquare className="icon" style={{ color: mod.color }} />
            {chatOpen && <span>Chat con {mod.name}</span>}
          </div>
          <button className="collapse-btn" onClick={() => setChatOpen(!chatOpen)} title={chatOpen ? 'Plegar chat' : 'Desplegar chat'}>
            {chatOpen ? '▶' : '◀'}
          </button>
        </div>
        {chatOpen && (
          <>
            <div className="chat-messages custom-scrollbar">
              {chatMessages.length === 0 && (
                <div className="empty-chat">
                  <p>Soy <strong>{mod.name}</strong> ({mod.group}). Pregunta, ordena o pide que investigue archivos.</p>
                </div>
              )}
              {chatMessages.map((m, i) => (
                <div key={i} className={`msg ${m.role}`}>
                  <div className="msg-role">{m.role === 'user' ? 'Tú' : mod.name}</div>
                  <RenderContent text={m.content} />
                </div>
              ))}
              {isChatting && (
                <div className="msg model loading-msg">
                  <RefreshCw className="icon spinning" style={{ color: mod.color }} />
                  <span>{loadingMsg}</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="chat-input-bar">
              <input type="text" placeholder={`Habla con ${mod.name}...`}
                value={currentMessage} onChange={e => setCurrentMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()} className="chat-input" />
              <button className="send-btn" onClick={handleSend} disabled={isChatting} style={{ background: mod.color }}>
                <Send className="icon" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}




// ======== APP PRINCIPAL ========
export function MarketingDashboard({ isAdmin }) {
  const [activeProject, setActiveProject] = useState(() => {
    try { return JSON.parse(localStorage.getItem('nexhous_project')); } catch { return null; }
  });
  const [sessionToken, setSessionToken] = useState(null);
  const [activeModule, setActiveModule] = useState('ceo');
  const [model, setModel] = useState('gemini-1.5-pro');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [agentStatuses, setAgentStatuses] = useState({});

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setSessionToken(session.access_token);
    });
  }, []);

  const handleProjectSelect = (project) => {
    setActiveProject(project);
    localStorage.setItem('nexhous_project', JSON.stringify(project));
  };

  useEffect(() => {
    getProjects().then(d => {
      if (d.projects?.length > 0 && !activeProject) {
        handleProjectSelect(d.projects[0]);
      }
    }).catch(() => {});
  }, []);

  // Poll agent statuses
  useEffect(() => {
    if (!activeProject) return;
    const poll = () => {
      getAgentStatus().then(d => {
        const map = {};
        (d.status || []).forEach(s => { map[s.agent_id] = s; });
        setAgentStatuses(map);
      }).catch(() => {});
    };
    poll();
    const iv = setInterval(poll, 10000);
    return () => clearInterval(iv);
  }, [activeProject]);

  if (!isAdmin) return <div>Acceso denegado.</div>;

  const currentMod = MODULES.find(m => m.id === activeModule) || MODULES[0];

  const statusDot = (agentId) => {
    const s = agentStatuses[agentId];
    if (!s) return null;
    const colors = { idle: '#3a4555', working: '#f59e0b', done: '#22c55e', error: '#ef4444' };
    return <span className="status-dot" style={{ background: colors[s.status] || '#3a4555' }} title={s.last_action || s.status} />;
  };

  return (
    <div className="marketing-dashboard app-container">
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-brand" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
          <Globe className="icon-large" style={{ color: '#06b6d4' }} />
          {!sidebarCollapsed && <span className="brand-text">Nexhous AI</span>}
        </div>

        {!sidebarCollapsed && (
          <ProjectSelector activeProject={activeProject} onSelect={handleProjectSelect} />
        )}

        {!sidebarCollapsed && <FileManager />}

        <nav className="sidebar-modules">
          {GROUPS.map(group => (
            <div key={group} className="module-group">
              {!sidebarCollapsed && <div className="group-label">{group}</div>}
              {MODULES.filter(m => m.group === group).map(m => (
                <button key={m.id}
                  className={`module-btn ${activeModule === m.id ? 'active' : ''}`}
                  onClick={() => setActiveModule(m.id)} title={m.name}
                  style={activeModule === m.id ? { borderLeftColor: m.color, background: `${m.color}20` } : {}}>
                  <span style={{ color: activeModule === m.id ? m.color : undefined, display: 'flex' }}>
                    {React.cloneElement(m.icon, { size: 18, strokeWidth: 2 })}
                  </span>
                  {!sidebarCollapsed && <span className="module-label">{m.name}</span>}
                  {!sidebarCollapsed && statusDot(m.id)}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <select value={model} onChange={e => setModel(e.target.value)} className="model-select" title="Modelo IA">
            <option value="gemini-3.1-pro">{sidebarCollapsed ? '🧠' : '🧠 Gemini 3.1 Pro'}</option>
            <option value="nanobanan-2">{sidebarCollapsed ? '🍌' : '🍌 Nano Banana 2 (3.1)'}</option>
            <option value="gemini-1.5-pro">{sidebarCollapsed ? '🚀' : '🚀 Gemini 2.5 Pro'}</option>
            <option value="gemini-2.0-flash">{sidebarCollapsed ? '⚡' : '⚡ Gemini 2.5 Flash'}</option>
          </select>
        </div>
      </aside>

      <main className="main-area">
        {activeModule === 'arquitecto' ? (
          <ArquitectoPage token={sessionToken} model={model} projectId={activeProject?.id} />
        ) : (
          <AgentPage mod={currentMod} model={model} token={sessionToken} projectId={activeProject?.id} />
        )}
      </main>
    </div>
  );
}
