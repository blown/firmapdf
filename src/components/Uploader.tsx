import React, { useCallback, useState } from 'react';
import { UploadCloud, FileType } from 'lucide-react';

interface UploaderProps {
  onFileLoaded: (file: File) => void;
}

export function Uploader({ onFileLoaded }: UploaderProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      const isPdf = file.name.toLowerCase().endsWith('.pdf');
      const isTpl = file.name.toLowerCase().endsWith('.pdftpl');
      if (file && (isPdf || isTpl)) {
        onFileLoaded(file);
      } else {
        alert('Por favor, selecciona un archivo PDF o una Plantilla (.pdftpl) válida.');
      }
    },
    [onFileLoaded]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const isPdf = file.name.toLowerCase().endsWith('.pdf');
      const isTpl = file.name.toLowerCase().endsWith('.pdftpl');
      if (isPdf || isTpl) {
        onFileLoaded(file);
      } else {
        alert('Por favor, selecciona un archivo PDF o una Plantilla (.pdftpl) válida.');
      }
    },
    [onFileLoaded]
  );

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '3rem', textAlign: 'center', maxWidth: '600px', margin: '4rem auto' }}>
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${isDragging ? 'var(--accent-color)' : 'var(--panel-border)'}`,
          borderRadius: '12px',
          padding: '4rem 2rem',
          backgroundColor: isDragging ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
          transition: 'all 0.2s',
          cursor: 'pointer'
        }}
        onClick={() => document.getElementById('pdf-upload')?.click()}
      >
        <UploadCloud size={48} color={isDragging ? 'var(--accent-color)' : 'var(--text-secondary)'} style={{ margin: '0 auto 1rem auto' }} />
        <h2 style={{ marginBottom: '0.5rem', fontSize: '1.5rem' }}>Carga tu documento PDF o Plantilla</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Arrastra y suelta tu archivo PDF o .pdftpl aquí, o haz clic para buscarlo</p>
        
        <input
          id="pdf-upload"
          type="file"
          accept=".pdf,.pdftpl"
          style={{ display: 'none' }}
          onChange={handleFileInput}
        />
        
        <button className="btn btn-primary">
          <FileType size={18} />
          Seleccionar Archivo
        </button>
      </div>
    </div>
  );
}
