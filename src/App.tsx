import React, { useState } from 'react';
import { pdfjs } from 'react-pdf';
import { PDFDocument, rgb } from 'pdf-lib';
import { Type, PenTool, Download, Trash2, LayoutTemplate, FileOutput } from 'lucide-react';
import { Uploader } from './components/Uploader';
import { PdfViewer } from './components/PdfViewer';
import type { TextAnnotation, SignatureAnnotation, Position } from './components/PdfViewer';
import { SignaturePad } from './components/SignaturePad';
import type { Placeholder, TemplateFile } from './types/template';

// Setup pdfjs worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export default function App() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'view' | 'text' | 'sign' | 'add-placeholder-text' | 'add-placeholder-sign'>('view');
  
  const [texts, setTexts] = useState<TextAnnotation[]>([]);
  const [signatures, setSignatures] = useState<SignatureAnnotation[]>([]);
  const [placeholders, setPlaceholders] = useState<Placeholder[]>([]);
  const [isFillerMode, setIsFillerMode] = useState(false);
  
  const [pendingSignaturePos, setPendingSignaturePos] = useState<Position | null>(null);

  const handleFileLoaded = async (file: File) => {
    if (file.name.toLowerCase().endsWith('.pdftpl')) {
      try {
        const text = await file.text();
        const tpl: TemplateFile = JSON.parse(text);
        const res = await fetch(tpl.pdfBase64);
        const blob = await res.blob();
        const loadedFile = new File([blob], tpl.originalName, { type: 'application/pdf' });
        
        setPdfFile(loadedFile);
        setPlaceholders(tpl.placeholders);
        setIsFillerMode(true);
        setMode('view');
      } catch (err) {
        alert('Archivo de plantilla inválido');
      }
    } else {
      setPdfFile(file);
      setIsFillerMode(false);
      setPlaceholders([]);
      setTexts([]);
      setSignatures([]);
      setMode('view');
    }
  };

  const handleAddText = (annotation: TextAnnotation) => {
    setTexts(prev => [...prev, annotation]);
    if (!isFillerMode) setMode('view');
  };

  const handleUpdateText = (id: string, newText: string) => {
    setTexts(prev => prev.map(t => t.id === id ? { ...t, text: newText } : t));
  };

  const handleDeleteText = (id: string) => {
    setTexts(prev => prev.filter(t => t.id !== id));
  };

  const handleRequestSignature = (pageIndex: number, x: number, y: number) => {
    setPendingSignaturePos({ pageIndex, x, y });
  };

  const handleSaveSignature = (dataUrl: string) => {
    if (pendingSignaturePos) {
      setSignatures(prev => [...prev, {
        id: Date.now().toString(),
        dataUrl,
        width: 150, // default width
        height: 50,  // default height
        ...pendingSignaturePos
      }]);
      setPendingSignaturePos(null);
      if (!isFillerMode) setMode('view');
    }
  };

  const handleDeleteSignature = (id: string) => {
    setSignatures(prev => prev.filter(s => s.id !== id));
  };

  const handleAddPlaceholder = (placeholder: Placeholder) => {
    setPlaceholders(prev => [...prev, placeholder]);
    setMode('view');
  };

  const handleDeletePlaceholder = (id: string) => {
    setPlaceholders(prev => prev.filter(p => p.id !== id));
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleExportTemplate = async () => {
    if (!pdfFile) return;
    try {
      const base64 = await fileToBase64(pdfFile);
      const tpl: TemplateFile = {
        pdfBase64: base64,
        originalName: pdfFile.name,
        placeholders
      };
      const blob = new Blob([JSON.stringify(tpl)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${pdfFile.name.replace('.pdf', '')}.pdftpl`;
      link.click();
    } catch (e) {
      alert('Error exportando la plantilla');
    }
  };

  const handleExportPdf = async () => {
    if (!pdfFile) return;

    try {
      const arrayBuffer = await pdfFile.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();

      // Add texts
      for (const textAnn of texts) {
        if (!textAnn.text) continue;
        const page = pages[textAnn.pageIndex];
        const { height } = page.getSize();
        
        page.drawText(textAnn.text, {
          x: textAnn.x,
          y: height - textAnn.y,
          size: 14,
          color: rgb(0, 0, 0),
        });
      }

      // Add signatures
      for (const sigAnn of signatures) {
        const page = pages[sigAnn.pageIndex];
        const { height } = page.getSize();
        
        const pngImageBytes = await fetch(sigAnn.dataUrl).then(res => res.arrayBuffer());
        const pngImage = await pdfDoc.embedPng(pngImageBytes);
        
        page.drawImage(pngImage, {
          x: sigAnn.x,
          y: height - sigAnn.y - sigAnn.height / 2,
          width: sigAnn.width,
          height: sigAnn.height,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `firmado_${pdfFile.name}`;
      link.click();

    } catch (error) {
      console.error('Error al exportar el PDF:', error);
      alert('Hubo un error al generar el PDF final.');
    }
  };

  return (
    <div style={{ padding: '2rem' }}>
      <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '0.5rem' }}>PDF Sign & Fill</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Añade texto y firma tus documentos localmente</p>
      </header>

      {!pdfFile ? (
        <Uploader onFileLoaded={handleFileLoaded} />
      ) : (
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {/* Toolbar */}
          <div className="glass-card" style={{ padding: '1rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {!isFillerMode ? (
                <>
                  <button 
                    className={`btn btn-secondary ${mode === 'text' ? 'active' : ''}`}
                    onClick={() => setMode(mode === 'text' ? 'view' : 'text')}
                    style={{ backgroundColor: mode === 'text' ? 'rgba(59, 130, 246, 0.2)' : '' }}
                  >
                    <Type size={18} /> Añadir Texto
                  </button>
                  <button 
                    className={`btn btn-secondary ${mode === 'sign' ? 'active' : ''}`}
                    onClick={() => setMode(mode === 'sign' ? 'view' : 'sign')}
                    style={{ backgroundColor: mode === 'sign' ? 'rgba(59, 130, 246, 0.2)' : '' }}
                  >
                    <PenTool size={18} /> Añadir Firma
                  </button>
                  
                  <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--panel-border)', margin: '0 0.5rem' }}></div>
                  
                  <button 
                    className={`btn btn-secondary ${mode === 'add-placeholder-text' ? 'active' : ''}`}
                    onClick={() => setMode(mode === 'add-placeholder-text' ? 'view' : 'add-placeholder-text')}
                    style={{ backgroundColor: mode === 'add-placeholder-text' ? 'rgba(59, 130, 246, 0.2)' : '' }}
                  >
                    <LayoutTemplate size={18} /> Hueco Texto
                  </button>
                  <button 
                    className={`btn btn-secondary ${mode === 'add-placeholder-sign' ? 'active' : ''}`}
                    onClick={() => setMode(mode === 'add-placeholder-sign' ? 'view' : 'add-placeholder-sign')}
                    style={{ backgroundColor: mode === 'add-placeholder-sign' ? 'rgba(16, 185, 129, 0.2)' : '' }}
                  >
                    <LayoutTemplate size={18} /> Hueco Firma
                  </button>
                </>
              ) : (
                <span style={{ fontWeight: 'bold', color: 'var(--accent-color)' }}>Modo Rellenar Plantilla</span>
              )}
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-danger" onClick={() => { setPdfFile(null); setMode('view'); }}>
                <Trash2 size={18} /> Cerrar
              </button>
              {!isFillerMode && (
                <button className="btn btn-secondary" onClick={handleExportTemplate}>
                  <FileOutput size={18} /> Exportar Plantilla
                </button>
              )}
              <button className="btn btn-primary" onClick={handleExportPdf}>
                <Download size={18} /> Descargar PDF Final
              </button>
            </div>
          </div>

          {!isFillerMode && mode !== 'view' && (
            <div style={{ textAlign: 'center', marginBottom: '1rem', color: 'var(--accent-color)' }}>
              Haz clic en cualquier parte del documento para colocar el elemento.
            </div>
          )}
          {isFillerMode && (
            <div style={{ textAlign: 'center', marginBottom: '1rem', color: 'var(--accent-color)' }}>
              Haz clic en los recuadros para rellenar la información solicitada.
            </div>
          )}

          <div className="glass-card" style={{ padding: '1rem' }}>
            <PdfViewer 
              file={pdfFile}
              mode={mode}
              texts={texts}
              signatures={signatures}
              placeholders={placeholders}
              isFillerMode={isFillerMode}
              onAddText={handleAddText}
              onUpdateText={handleUpdateText}
              onDeleteText={handleDeleteText}
              onRequestSignature={handleRequestSignature}
              onDeleteSignature={handleDeleteSignature}
              onAddPlaceholder={handleAddPlaceholder}
              onDeletePlaceholder={handleDeletePlaceholder}
            />
          </div>
        </div>
      )}

      {pendingSignaturePos && (
        <SignaturePad 
          onSave={handleSaveSignature}
          onCancel={() => setPendingSignaturePos(null)}
        />
      )}
    </div>
  );
}
