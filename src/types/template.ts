export interface Placeholder {
  id: string;
  x: number;
  y: number;
  pageIndex: number;
  width: number;
  height: number;
  type: 'text' | 'signature';
  label?: string;
}

export interface TemplateFile {
  pdfBase64: string;
  originalName: string;
  placeholders: Placeholder[];
}
