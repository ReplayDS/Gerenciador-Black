import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { 
  Folder, 
  File, 
  FileArchive, 
  Upload, 
  Plus, 
  FolderPlus, 
  ChevronRight, 
  MoreVertical, 
  ArrowLeft, 
  X, 
  Save, 
  Download, 
  Trash2, 
  Edit, 
  Move,
  Search,
  HardDrive
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FileItem } from './types';

export default function App() {
  const [currentPath, setCurrentPath] = useState('');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [editingFile, setEditingFile] = useState<{ path: string, content: string } | null>(null);
  const [modalType, setModalType] = useState<'mkdir' | 'rename' | 'move' | 'delete' | null>(null);
  const [inputValue, setInputValue] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchFiles = async (path: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
      const data = await res.json();
      if (res.ok) {
        setFiles(data);
      } else {
        console.error(data.error);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles(currentPath);
  }, [currentPath]);

  const navigateTo = (path: string) => {
    setCurrentPath(path);
    setSelectedFile(null);
  };

  const navigateUp = () => {
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    navigateTo(parts.join('/'));
  };

  const handleFileClick = (file: FileItem) => {
    if (file.isDirectory) {
      navigateTo(file.path);
    } else {
      setSelectedFile(file);
    }
  };

  const handleEdit = async (file: FileItem) => {
    try {
      const res = await fetch(`/api/content?path=${encodeURIComponent(file.path)}`);
      const data = await res.json();
      if (res.ok) {
        setEditingFile({ path: file.path, content: data.content });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    if (!editingFile) return;
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingFile),
      });
      if (res.ok) {
        setEditingFile(null);
        fetchFiles(currentPath);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const formData = new FormData();
    formData.append('path', currentPath);
    for (let i = 0; i < e.target.files.length; i++) {
      formData.append('files', e.target.files[i]);
    }

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        fetchFiles(currentPath);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExtract = async (file: FileItem) => {
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: file.path }),
      });
      if (res.ok) {
        fetchFiles(currentPath);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!selectedFile) return;
    try {
      const res = await fetch('/api/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedFile.path }),
      });
      if (res.ok) {
        setModalType(null);
        setSelectedFile(null);
        fetchFiles(currentPath);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleMkdir = async () => {
    const newPath = currentPath ? `${currentPath}/${inputValue}` : inputValue;
    try {
      const res = await fetch('/api/mkdir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: newPath }),
      });
      if (res.ok) {
        setModalType(null);
        setInputValue('');
        fetchFiles(currentPath);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRename = async () => {
    if (!selectedFile) return;
    const parent = currentPath;
    const newPath = parent ? `${parent}/${inputValue}` : inputValue;
    try {
      const res = await fetch('/api/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: selectedFile.path, to: newPath }),
      });
      if (res.ok) {
        setModalType(null);
        setInputValue('');
        setSelectedFile(null);
        fetchFiles(currentPath);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredFiles = files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div id="file-manager" className="flex flex-col h-screen overflow-hidden bg-midnight-bg text-midnight-text font-sans">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-midnight-border bg-midnight-surface bg-opacity-50 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded bg-midnight-accent bg-opacity-20">
            <HardDrive className="w-5 h-5 text-midnight-accent" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight">Midnight Host</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-midnight-muted group-focus-within:text-midnight-accent transition-colors" />
            <input 
              type="text" 
              placeholder="Search files..."
              className="pl-10 pr-4 py-2 bg-midnight-bg border border-midnight-border rounded-md text-sm focus:outline-none focus:border-midnight-accent transition-all w-64"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="h-6 w-px bg-midnight-border" />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-midnight-accent text-midnight-bg font-medium text-sm hover:opacity-90 active:scale-95 transition-all"
          >
            <Upload className="w-4 h-4" />
            Upload
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleUpload} 
            multiple 
            className="hidden" 
          />
        </div>
      </header>

      {/* Toolbar */}
      <div className="flex items-center gap-2 px-6 py-3 border-b border-midnight-border bg-midnight-surface">
        <button 
          onClick={navigateUp}
          disabled={!currentPath}
          className="p-2 rounded hover:bg-midnight-border disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        
        <div className="flex items-center flex-1 min-w-0 bg-midnight-bg border border-midnight-border rounded px-3 py-1.5 h-9">
          <span className="text-midnight-muted text-sm mr-2 select-none font-mono">root/</span>
          {currentPath.split('/').filter(Boolean).map((part, i, arr) => (
            <div key={i} className="flex items-center">
              <button 
                onClick={() => navigateTo(arr.slice(0, i + 1).join('/'))}
                className="text-sm font-mono hover:text-midnight-accent transition-colors"
              >
                {part}
              </button>
              {i < arr.length - 1 && <ChevronRight className="w-3 h-3 mx-1 text-midnight-muted" />}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button 
            onClick={() => { setModalType('mkdir'); setInputValue(''); }}
            className="p-2 rounded hover:bg-midnight-border text-midnight-muted hover:text-midnight-text transition-colors" 
            title="New Folder"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
          <button 
            onClick={() => { /* New file logic */ }}
            className="p-2 rounded hover:bg-midnight-border text-midnight-muted hover:text-midnight-text transition-colors" 
            title="New File"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto relative">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="p-4 flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-midnight-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-mono uppercase tracking-widest text-midnight-muted">Accessing storage...</p>
            </div>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-midnight-surface z-10">
              <tr className="border-b border-midnight-border">
                <th className="px-6 py-3 text-[10px] font-mono uppercase tracking-wider text-midnight-muted">Name</th>
                <th className="px-6 py-3 text-[10px] font-mono uppercase tracking-wider text-midnight-muted">Size</th>
                <th className="px-6 py-3 text-[10px] font-mono uppercase tracking-wider text-midnight-muted w-48">Last Modified</th>
                <th className="px-6 py-3 text-[10px] font-mono uppercase tracking-wider text-midnight-muted w-16"></th>
              </tr>
            </thead>
            <tbody>
              {filteredFiles.map((file) => (
                <tr 
                  key={file.path}
                  id={`file-${file.name}`}
                  onClick={() => handleFileClick(file)}
                  className={`
                    group cursor-pointer border-b border-midnight-border hover:bg-midnight-accent hover:bg-opacity-5 transition-colors
                    ${selectedFile?.path === file.path ? 'bg-midnight-accent bg-opacity-10' : ''}
                  `}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {file.isDirectory ? (
                        <Folder className="w-4 h-4 text-midnight-accent fill-midnight-accent fill-opacity-20" />
                      ) : file.name.endsWith('.zip') ? (
                        <FileArchive className="w-4 h-4 text-orange-400" />
                      ) : (
                        <File className="w-4 h-4 text-midnight-muted" />
                      )}
                      <span className="text-sm font-medium">{file.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs font-mono text-midnight-muted">
                    {file.isDirectory ? '--' : formatSize(file.size)}
                  </td>
                  <td className="px-6 py-4 text-xs font-mono text-midnight-muted">
                    {new Date(file.mtime).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!file.isDirectory && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleEdit(file); }}
                          className="p-1.5 rounded hover:bg-midnight-border text-midnight-muted hover:text-midnight-accent transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {file.name.endsWith('.zip') && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleExtract(file); }}
                          className="p-1.5 rounded hover:bg-midnight-border text-midnight-muted hover:text-midnight-accent transition-colors"
                          title="Extract"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedFile(file); setModalType('rename'); setInputValue(file.name); }}
                        className="p-1.5 rounded hover:bg-midnight-border text-midnight-muted hover:text-midnight-accent transition-colors"
                        title="Rename"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedFile(file); setModalType('delete'); }}
                        className="p-1.5 rounded hover:bg-red-900/30 text-midnight-muted hover:text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filteredFiles.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center">
                    <p className="text-midnight-muted text-sm italic">Empty directory</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </main>

      {/* Editor Modal */}
      <AnimatePresence>
        {editingFile && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col bg-midnight-bg"
          >
            <div className="flex items-center justify-between px-6 py-3 border-b border-midnight-border">
              <div className="flex items-center gap-3">
                <File className="w-4 h-4 text-midnight-accent" />
                <h2 className="text-sm font-mono">{editingFile.path}</h2>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleSave}
                  className="flex items-center gap-2 px-3 py-1.5 bg-midnight-accent text-midnight-bg text-sm font-medium rounded hover:opacity-90 transition-all"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
                <button 
                  onClick={() => setEditingFile(null)}
                  className="p-2 rounded hover:bg-midnight-border text-midnight-muted hover:text-midnight-text transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <textarea 
              className="flex-1 w-full bg-midnight-bg text-midnight-text p-6 font-mono text-sm resize-none focus:outline-none border-none placeholder-midnight-muted"
              value={editingFile.content}
              onChange={(e) => setEditingFile({ ...editingFile, content: e.target.value })}
              spellCheck={false}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simple Modals */}
      <AnimatePresence>
        {modalType && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-midnight-surface border border-midnight-border p-6 rounded-lg shadow-2xl"
            >
              <h3 className="text-lg font-semibold mb-4">
                {modalType === 'mkdir' ? 'New Folder' : 
                 modalType === 'rename' ? 'Rename Item' : 
                 modalType === 'delete' ? 'Confirm Deletion' : ''}
              </h3>
              
              {modalType !== 'delete' ? (
                <input 
                  type="text" 
                  className="w-full px-3 py-2 bg-midnight-bg border border-midnight-border rounded text-sm focus:outline-none focus:border-midnight-accent transition-all mb-6"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={modalType === 'mkdir' ? 'Folder name' : 'New name'}
                  autoFocus
                />
              ) : (
                <p className="text-midnight-muted text-sm mb-6">
                  Are you sure you want to delete <span className="text-midnight-text font-mono">"{selectedFile?.name}"</span>? This action cannot be undone.
                </p>
              )}

              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 rounded text-sm font-medium hover:bg-midnight-border transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={modalType === 'mkdir' ? handleMkdir : modalType === 'rename' ? handleRename : modalType === 'delete' ? handleDelete : undefined}
                  className={`px-4 py-2 rounded text-sm font-medium transition-all ${modalType === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-midnight-accent text-midnight-bg hover:opacity-90'}`}
                >
                  {modalType === 'mkdir' ? 'Create' : 
                   modalType === 'rename' ? 'Rename' : 
                   modalType === 'delete' ? 'Delete' : ''}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer Info */}
      <footer className="px-6 py-2 border-t border-midnight-border bg-midnight-surface flex items-center justify-between text-[10px] font-mono tracking-widest uppercase text-midnight-muted">
        <div className="flex items-center gap-4">
          <span>Items: {filteredFiles.length}</span>
          <span className="h-2 w-px bg-midnight-border" />
          <span>Path: root/{currentPath}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-midnight-accent shadow-[0_0_5px_rgba(0,255,65,0.8)]" />
            Connected
          </span>
          <span>v1.0.0-Midnight</span>
        </div>
      </footer>
    </div>
  );
}

