import React, { useState, useRef } from 'react';
import { Document, Page } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Placeholder } from '../types/template';

export interface Position {
  x: number;
  y: number;
  pageIndex: number;
}

export interface TextAnnotation extends Position {
  id: string;
  text: string;
}

export interface SignatureAnnotation extends Position {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
}

interface PdfViewerProps {
  file: File;
  mode: 'view' | 'text' | 'sign' | 'add-placeholder-text' | 'add-placeholder-sign';
  texts: TextAnnotation[];
  signatures: SignatureAnnotation[];
  placeholders: Placeholder[];
  isFillerMode: boolean;
  onAddText: (annotation: TextAnnotation) => void;
  onUpdateText: (id: string, text: string) => void;
  onDeleteText: (id: string) => void;
  onRequestSignature: (pageIndex: number, x: number, y: number, placeholderId?: string) => void;
  onDeleteSignature: (id: string) => void;
  onAddPlaceholder?: (placeholder: Placeholder) => void;
  onDeletePlaceholder?: (id: string) => void;
}

export function PdfViewer({ 
  file, mode, texts, signatures, placeholders, isFillerMode,
  onAddText, onUpdateText, onDeleteText,
  onRequestSignature, onDeleteSignature,
  onAddPlaceholder, onDeletePlaceholder
}: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pageScale, setPageScale] = useState<number>(1.2);
  const containerRef = useRef<HTMLDivElement>(null);

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
  }

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode === 'view') return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / pageScale;
    const y = (e.clientY - rect.top) / pageScale;

    if (mode === 'text') {
      onAddText({ id: Date.now().toString(), text: '', x, y, pageIndex: pageNumber - 1 });
    } else if (mode === 'sign') {
      onRequestSignature(pageNumber - 1, x, y);
    } else if (mode === 'add-placeholder-text') {
      onAddPlaceholder?.({ id: Date.now().toString(), x, y, pageIndex: pageNumber - 1, width: 150, height: 30, type: 'text' });
    } else if (mode === 'add-placeholder-sign') {
      onAddPlaceholder?.({ id: Date.now().toString(), x, y, pageIndex: pageNumber - 1, width: 150, height: 50, type: 'signature' });
    }
  };

  const pageTexts = texts.filter(t => t.pageIndex === pageNumber - 1);
  const pageSignatures = signatures.filter(s => s.pageIndex === pageNumber - 1);
  const pagePlaceholders = placeholders.filter(p => p.pageIndex === pageNumber - 1);

  const getCursor = () => {
    if (isFillerMode) return 'default';
    if (mode === 'text' || mode === 'add-placeholder-text') return 'text';
    if (mode === 'sign' || mode === 'add-placeholder-sign') return 'crosshair';
    return 'default';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Pagination Controls */}
      <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.5rem 1rem', marginBottom: '1rem' }}>
        <button 
          className="btn-icon" 
          disabled={pageNumber <= 1} 
          onClick={() => setPageNumber(prev => prev - 1)}
        >
          <ChevronLeft size={20} />
        </button>
        <span>Página {pageNumber} de {numPages || '--'}</span>
        <button 
          className="btn-icon" 
          disabled={numPages === null || pageNumber >= numPages} 
          onClick={() => setPageNumber(prev => prev + 1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="pdf-container" ref={containerRef} style={{ cursor: getCursor(), position: 'relative' }}>
        <Document file={file} onLoadSuccess={onDocumentLoadSuccess} loading={<div style={{ padding: '2rem' }}>Cargando PDF...</div>}>
          <div onClick={handlePageClick} style={{ position: 'relative', display: 'inline-block' }}>
            <Page pageNumber={pageNumber} scale={pageScale} renderTextLayer={false} renderAnnotationLayer={false} />
            
            {pagePlaceholders.map(p => {
               const isTextFilled = texts.some(t => Math.abs(t.x - p.x) < 5 && Math.abs(t.y - p.y) < 5 && t.pageIndex === p.pageIndex);
               const isSigFilled = signatures.some(s => Math.abs(s.x - p.x) < 5 && Math.abs(s.y - p.y) < 5 && s.pageIndex === p.pageIndex);
               if (isTextFilled || isSigFilled) return null;

               return (
                <div 
                  key={p.id}
                  style={{
                    position: 'absolute', left: p.x * pageScale, top: p.y * pageScale,
                    width: p.width * pageScale, height: p.height * pageScale,
                    transform: 'translateY(-50%)',
                    backgroundColor: p.type === 'text' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                    border: `2px dashed ${p.type === 'text' ? 'rgb(59, 130, 246)' : 'rgb(16, 185, 129)'}`,
                    zIndex: 5,
                    cursor: isFillerMode ? 'pointer' : 'default',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'rgba(0,0,0,0.6)', fontSize: '12px', fontWeight: 'bold'
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isFillerMode) {
                      if (p.type === 'text') {
                        onAddText({ id: Date.now().toString(), text: '', x: p.x, y: p.y, pageIndex: p.pageIndex });
                      } else {
                        onRequestSignature(p.pageIndex, p.x, p.y, p.id);
                      }
                    }
                  }}
                >
                  {!isFillerMode && (
                     <button 
                       onClick={(e) => { e.stopPropagation(); onDeletePlaceholder?.(p.id); }}
                       style={{ position: 'absolute', right: -10, top: -10, background: 'red', color: 'white', borderRadius: '50%', width: 20, height: 20, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}
                     >×</button>
                  )}
                  {isFillerMode ? (p.type === 'text' ? 'Escribir aquí' : 'Firmar aquí') : (p.type === 'text' ? 'Hueco Texto' : 'Hueco Firma')}
                </div>
               );
            })}

            {pageTexts.map(ann => (
              <div 
                key={ann.id} 
                style={{ position: 'absolute', left: ann.x * pageScale, top: ann.y * pageScale, transform: 'translateY(-50%)', zIndex: 10 }}
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  autoFocus type="text" className="input-field" value={ann.text} placeholder="Escribir..."
                  onChange={(e) => onUpdateText(ann.id, e.target.value)}
                  style={{
                    backgroundColor: 'transparent', border: '1px dashed var(--accent-color)', color: 'black',
                    fontSize: `${14 * pageScale}px`, padding: '2px 4px', minWidth: '100px', boxShadow: '0 0 0 2px rgba(255,255,255,0.5)'
                  }}
                />
                <button onClick={() => onDeleteText(ann.id)} style={{ position: 'absolute', right: -20, top: -10, background: 'red', color: 'white', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', border: 'none', cursor: 'pointer' }}>×</button>
              </div>
            ))}

            {pageSignatures.map(sig => (
              <div
                key={sig.id}
                style={{ position: 'absolute', left: sig.x * pageScale, top: sig.y * pageScale, transform: 'translateY(-50%)', zIndex: 10, border: '1px dashed transparent' }}
                onClick={(e) => e.stopPropagation()}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--accent-color)'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = 'transparent'}
              >
                <img src={sig.dataUrl} alt="Firma" style={{ width: sig.width * pageScale, height: sig.height * pageScale, display: 'block' }} />
                <button onClick={() => onDeleteSignature(sig.id)} style={{ position: 'absolute', right: -10, top: -10, background: 'red', color: 'white', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', border: 'none', cursor: 'pointer', zIndex: 11 }}>×</button>
              </div>
            ))}
          </div>
        </Document>
      </div>
    </div>
  );
}
