import React, { useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { X, Check } from 'lucide-react';

interface SignaturePadProps {
  onSave: (signatureDataUrl: string) => void;
  onCancel: () => void;
}

export function SignaturePad({ onSave, onCancel }: SignaturePadProps) {
  const sigCanvas = useRef<SignatureCanvas>(null);

  const clear = () => {
    sigCanvas.current?.clear();
  };

  const save = () => {
    if (sigCanvas.current?.isEmpty()) {
      alert('Por favor, dibuje su firma antes de guardar.');
      return;
    }
    const dataUrl = sigCanvas.current?.getCanvas().toDataURL('image/png');
    if (dataUrl) {
      onSave(dataUrl);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div className="glass-card animate-fade-in" style={{ padding: '2rem', width: '90%', maxWidth: '500px' }}>
        <h3 style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Dibujar Firma
          <button className="btn-icon" onClick={onCancel}><X size={20} /></button>
        </h3>
        
        <div style={{ 
          border: '1px solid var(--panel-border)', 
          borderRadius: '8px',
          backgroundColor: '#fff',
          marginBottom: '1rem',
          overflow: 'hidden'
        }}>
          <SignatureCanvas
            ref={sigCanvas}
            canvasProps={{
              width: 436,
              height: 200,
              className: 'signature-canvas'
            }}
            backgroundColor="transparent"
            penColor="black"
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={clear}>Limpiar</button>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={onCancel}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>
              <Check size={18} /> Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
