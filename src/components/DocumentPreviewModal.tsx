import React, { useState } from 'react';
import { 
  X, 
  FileText, 
  CheckCircle2, 
  Download, 
  Printer, 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  ExternalLink,
  Image as ImageIcon
} from 'lucide-react';
import { DocumentItem, getDisplayVerificationStatus } from '../types';

interface DocumentPreviewModalProps {
  document: DocumentItem | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  document,
  onClose,
}) => {
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);

  if (!document) return null;

  const displayStatus = getDisplayVerificationStatus(document);
  const isImage = 
    document.mimeType?.startsWith('image/') || 
    document.fileName.match(/\.(jpg|jpeg|png)$/i) ||
    document.fileData?.startsWith('data:image/');

  const isPdf = 
    document.mimeType === 'application/pdf' || 
    document.fileName.toLowerCase().endsWith('.pdf') ||
    document.fileData?.startsWith('data:application/pdf');

  const token = localStorage.getItem('iem_token');
  const viewUrl = document.fileData 
    ? document.fileData 
    : `/api/documents/${document.id}/view${token ? `?token=${encodeURIComponent(token)}` : ''}`;

  const downloadUrl = `/api/documents/${document.id}/download${token ? `?token=${encodeURIComponent(token)}` : ''}`;

  const handleDownload = () => {
    if (document.fileData) {
      const a = window.document.createElement('a');
      a.href = document.fileData;
      a.download = document.fileName || `${document.type}.pdf`;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
    } else {
      window.open(downloadUrl, '_blank');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusBadge = () => {
    switch (displayStatus) {
      case 'VERIFIED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            VERIFIED
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase bg-red-50 text-red-800 border border-red-300">
            <AlertTriangle className="w-3.5 h-3.5" />
            REJECTED
          </span>
        );
      case 'PENDING VERIFICATION':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase bg-amber-50 text-amber-800 border border-amber-300">
            <Clock className="w-3.5 h-3.5" />
            PENDING VERIFICATION
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 text-[#1e1c17]">
      <div 
        id="document-preview-modal"
        className="bg-white max-w-4xl w-full rounded-2xl border border-[#ded9cf] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="p-4 border-b border-[#ded9cf] bg-[#fdfbf5] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#f9f6ed] border border-[#ded9cf] text-[#33253c] flex items-center justify-center shrink-0">
              {isImage ? <ImageIcon className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <h4 className="font-headline font-semibold text-sm sm:text-base text-[#33253c] truncate">
                  {document.title}
                </h4>
                {getStatusBadge()}
              </div>
              <p className="text-xs text-[#4a454c] truncate mt-0.5 font-mono">
                {document.fileName} • {document.fileSize} • Uploaded {new Date(document.uploadedAt).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Download Button */}
            <button
              type="button"
              onClick={handleDownload}
              className="px-3 py-1.5 bg-[#33253c] hover:bg-[#4a3b53] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="Download Original File"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download</span>
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="p-1.5 text-[#4a454c] hover:text-[#1e1c17] hover:bg-[#f0eee6] rounded-lg border border-[#ded9cf] transition-colors cursor-pointer hidden sm:flex"
              title="Print Document"
            >
              <Printer className="w-4 h-4" />
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#4a454c] hover:text-[#1e1c17] hover:bg-[#f0eee6] rounded-lg transition-colors cursor-pointer"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image Controls toolbar if previewing an image */}
        {isImage && (
          <div className="px-4 py-2 bg-[#f9f6ed] border-b border-[#ded9cf] flex items-center justify-between text-xs text-[#4a454c]">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-[#33253c]">Image Zoom: {zoom}%</span>
              <button
                type="button"
                onClick={() => setZoom(prev => Math.max(50, prev - 25))}
                className="p-1 hover:bg-[#ded9cf] rounded cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(prev => Math.min(250, prev + 25))}
                className="p-1 hover:bg-[#ded9cf] rounded cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => { setZoom(100); setRotation(0); }}
                className="px-2 py-0.5 hover:bg-[#ded9cf] rounded text-[11px] font-semibold cursor-pointer"
              >
                Reset
              </button>
            </div>

            <button
              type="button"
              onClick={() => setRotation(prev => (prev + 90) % 360)}
              className="flex items-center gap-1 hover:bg-[#ded9cf] px-2 py-0.5 rounded cursor-pointer"
              title="Rotate 90 Degrees"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate</span>
            </button>
          </div>
        )}

        {/* Content Viewer Body */}
        <div className="flex-1 overflow-auto p-4 bg-[#f4f1ea] flex flex-col items-center justify-center min-h-[350px]">
          {isImage ? (
            <div className="max-w-full max-h-[60vh] flex items-center justify-center overflow-auto p-2">
              <img
                src={viewUrl}
                alt={document.title}
                style={{
                  transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                  transition: 'transform 0.15s ease-out'
                }}
                className="max-h-[55vh] max-w-full object-contain rounded-lg border border-[#ded9cf] shadow-md bg-white"
              />
            </div>
          ) : isPdf ? (
            <div className="w-full h-[55vh] flex flex-col bg-white rounded-xl border border-[#ded9cf] overflow-hidden shadow-sm">
              <iframe
                src={`${viewUrl}#toolbar=1&navpanes=0`}
                title={document.title}
                className="w-full h-full border-none"
              />
              <div className="p-2.5 bg-[#fdfbf5] border-t border-[#ded9cf] text-[11px] text-[#4a454c] flex items-center justify-between">
                <span>Rendering encrypted PDF preview stream</span>
                <a
                  href={viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#33253c] font-semibold flex items-center gap-1 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  Open in New Window
                </a>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-md bg-white border border-[#ded9cf] p-8 rounded-xl shadow-xs text-center space-y-4">
              <div className="w-16 h-16 bg-[#f9f6ed] border border-[#ded9cf] text-[#33253c] rounded-xl flex items-center justify-center mx-auto">
                <FileText className="w-8 h-8" />
              </div>
              <div>
                <h5 className="font-headline font-semibold text-base text-[#1e1c17]">{document.title}</h5>
                <p className="text-xs text-[#4a454c] mt-1">{document.description || 'Uploaded Credential'}</p>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                className="px-4 py-2 bg-[#33253c] hover:bg-[#4a3b53] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download &amp; Inspect File</span>
              </button>
            </div>
          )}
        </div>

        {/* Scrutiny Metadata & Remarks Banner */}
        <div className="px-5 py-3 bg-[#fdfbf5] border-t border-[#ded9cf] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[#4a454c] block text-[11px]">Verification Status:</span>
            <span className="font-semibold text-[#1e1c17]">{displayStatus}</span>
          </div>
          <div>
            <span className="text-[#4a454c] block text-[11px]">Storage Identifier:</span>
            <span className="font-mono text-[11px] text-[#33253c] truncate block" title={document.filePath || document.fileName}>
              {document.filePath || document.fileName}
            </span>
          </div>
          <div>
            <span className="text-[#4a454c] block text-[11px]">File Size &amp; Type:</span>
            <span className="font-medium text-[#1e1c17]">{document.fileSize} • {document.mimeType || 'Standard'}</span>
          </div>
          <div>
            <span className="text-[#4a454c] block text-[11px]">Scrutiny Authority:</span>
            <span className="font-medium text-[#1e1c17]">{document.verifiedBy || 'IEM Admissions Scrutiny Desk'}</span>
          </div>
        </div>

        {/* Remarks Notice if Rejected / Correction Required */}
        {(document.adminRemarks || document.remarks) && (
          <div className="px-5 py-2.5 bg-red-50 border-t border-red-200 text-xs text-red-950 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold text-red-900">Official Scrutiny Note:</strong> &ldquo;{document.adminRemarks || document.remarks}&rdquo;
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-[#ded9cf] bg-white flex justify-between items-center">
          <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Authenticated Institutional Access • Zero Public Exposure</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#33253c] text-white text-xs font-semibold rounded-lg hover:bg-[#4a3b53] cursor-pointer transition-colors shadow-xs"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
