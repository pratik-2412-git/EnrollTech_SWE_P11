import React, { useState } from 'react';
import { 
  UploadCloud, 
  Eye, 
  Trash2, 
  FileText, 
  Info, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft, 
  AlertTriangle, 
  RefreshCw, 
  Clock, 
  Download, 
  MinusCircle, 
  Image as ImageIcon,
  ShieldCheck
} from 'lucide-react';
import { 
  DocumentItem, 
  REQUIRED_DOCUMENT_SPECS, 
  getDisplayVerificationStatus 
} from '../types';

interface DocumentUploadViewProps {
  documents: DocumentItem[];
  applicationId: string;
  isPaid?: boolean;
  onUploadDocument: (
    type: string, 
    title: string, 
    fileName: string, 
    fileSize: string, 
    fileUrl?: string, 
    fileData?: string, 
    mimeType?: string, 
    fileSizeBytes?: number
  ) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
  onPreviousStep: () => void;
  onSaveAndContinue: () => void;
  onPreviewDoc: (doc: DocumentItem) => void;
  onStepClick?: (stepNumber: 1 | 2 | 3 | 4) => void;
}

export const DocumentUploadView: React.FC<DocumentUploadViewProps> = ({
  documents,
  applicationId,
  isPaid = false,
  onUploadDocument,
  onDeleteDocument,
  onPreviousStep,
  onSaveAndContinue,
  onPreviewDoc,
  onStepClick,
}) => {
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [errorMap, setErrorMap] = useState<Record<string, string | null>>({});
  const [activeSlotUploading, setActiveSlotUploading] = useState<string | null>(null);

  // Mandatory 4 Document Slots from specification
  const slots = [
    REQUIRED_DOCUMENT_SPECS.marksheet_10th,
    REQUIRED_DOCUMENT_SPECS.marksheet_12th,
    REQUIRED_DOCUMENT_SPECS.id_proof,
    REQUIRED_DOCUMENT_SPECS.photo,
  ];

  const handleFileSelect = async (
    slotType: string,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const spec = REQUIRED_DOCUMENT_SPECS[slotType];
    if (!spec) return;

    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    // Clear previous error for this slot
    setErrorMap(prev => ({ ...prev, [slotType]: null }));

    // 1. Check for empty file or 0 bytes
    if (file.size === 0) {
      setErrorMap(prev => ({
        ...prev,
        [slotType]: `Selected file "${file.name}" is empty (0 bytes) or corrupted. Please choose a valid file.`
      }));
      event.target.value = '';
      return;
    }

    // 2. Strict File Extension Validation
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!spec.allowedExtensions.includes(ext)) {
      setErrorMap(prev => ({
        ...prev,
        [slotType]: `Invalid format "${ext}". ${spec.title} must be one of: ${spec.allowedExtensions.map(e => e.replace('.', '').toUpperCase()).join(', ')}.`
      }));
      event.target.value = '';
      return;
    }

    // 3. Strict File Size Validation
    if (file.size > spec.maxSizeBytes) {
      const actualSizeStr = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;
      setErrorMap(prev => ({
        ...prev,
        [slotType]: `File size (${actualSizeStr}) exceeds maximum allowed limit of ${spec.maxSizeLabel} for ${spec.title}.`
      }));
      event.target.value = '';
      return;
    }

    // Validation passed! Proceed to upload
    setActiveSlotUploading(slotType);
    setUploadProgress(prev => ({ ...prev, [slotType]: 15 }));

    try {
      // Read file as Base64 Data URL for instant secure preview & backend ingestion
      const fileData: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read file contents into memory'));
        reader.readAsDataURL(file);
      });

      setUploadProgress(prev => ({ ...prev, [slotType]: 50 }));

      const formattedSize = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` 
        : `${Math.round(file.size / 1024)} KB`;

      setUploadProgress(prev => ({ ...prev, [slotType]: 85 }));

      await onUploadDocument(
        slotType,
        spec.title,
        file.name,
        formattedSize,
        undefined,
        fileData,
        file.type || undefined,
        file.size
      );

      setUploadProgress(prev => ({ ...prev, [slotType]: 100 }));
      setTimeout(() => {
        setUploadProgress(prev => {
          const copy = { ...prev };
          delete copy[slotType];
          return copy;
        });
      }, 700);
    } catch (err: any) {
      console.error('Document upload failure:', err);
      setErrorMap(prev => ({
        ...prev,
        [slotType]: err.message || 'Upload failed. The previously uploaded document has been preserved.'
      }));
    } finally {
      setActiveSlotUploading(null);
      event.target.value = '';
    }
  };

  const handleDownloadDoc = (doc: DocumentItem) => {
    if (doc.fileData) {
      const a = window.document.createElement('a');
      a.href = doc.fileData;
      a.download = doc.fileName;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
    } else {
      const token = localStorage.getItem('iem_token');
      const url = `/api/documents/${doc.id}/download${token ? `?token=${encodeURIComponent(token)}` : ''}`;
      window.open(url, '_blank');
    }
  };

  // Flagged documents (rejected or correction required)
  const flaggedDocs = documents.filter(
    d => d.status === 'correction_required' || d.status === 'rejected'
  );
  const hasCorrectionRequired = flaggedDocs.length > 0;

  return (
    <div className="max-w-4xl mx-auto pb-12 text-[#1e1c17]">
      {/* Header & Stepper */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-headline text-2xl md:text-3xl font-semibold text-[#33253c] tracking-tight">
              Document Scrutiny Upload
            </h1>
            <p className="text-xs text-[#4a454c] mt-0.5">
              Upload mandatory academic marksheets and identity proofs for institutional scrutiny
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#f9f6ed] border border-[#ded9cf] rounded-full text-xs text-[#4a454c] font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
            <span>Secured Private Storage</span>
          </div>
        </div>

        {/* Progress Stepper */}
        <div className="flex items-center justify-between relative px-2 py-1">
          <div className="absolute left-6 right-6 top-5 h-0.5 bg-[#eae6da] z-0"></div>
          <div className="absolute left-6 top-5 h-0.5 bg-[#33253c] z-0 w-[42%]"></div>

          {/* Step 1 */}
          <div 
            onClick={() => onStepClick?.(1)}
            className="relative z-10 flex flex-col items-center gap-2 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-[#fdfbf5]">
              ✓
            </div>
            <span className="text-xs font-semibold text-[#33253c]">Profile</span>
          </div>

          {/* Step 2 (Active) */}
          <div 
            onClick={() => onStepClick?.(2)}
            className="relative z-10 flex flex-col items-center gap-2 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#33253c] text-white flex items-center justify-center font-bold text-xs ring-4 ring-[#fdfbf5]">
              2
            </div>
            <span className="text-xs font-semibold text-[#33253c]">Documents</span>
          </div>

          {/* Step 3 */}
          <div 
            onClick={() => onStepClick?.(3)}
            className="relative z-10 flex flex-col items-center gap-2 cursor-pointer"
          >
            {isPaid ? (
              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs ring-4 ring-[#fdfbf5]">
                ✓
              </div>
            ) : (
              <div className="w-9 h-9 rounded-full bg-[#fdfbf5] border-2 border-[#ded9cf] text-[#7b776d] flex items-center justify-center font-semibold text-xs ring-4 ring-[#fdfbf5]">
                3
              </div>
            )}
            <span className={`text-xs font-medium ${isPaid ? 'text-emerald-700 font-semibold' : 'text-[#7b776d]'}`}>
              {isPaid ? 'Fee Paid (₹0)' : 'Fee Payment'}
            </span>
          </div>

          {/* Step 4 */}
          <div 
            onClick={() => onStepClick?.(4)}
            className="relative z-10 flex flex-col items-center gap-2 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-[#fdfbf5] border-2 border-[#ded9cf] text-[#7b776d] flex items-center justify-center font-semibold text-xs ring-4 ring-[#fdfbf5]">
              4
            </div>
            <span className="text-xs text-[#7b776d] font-medium">Submit</span>
          </div>
        </div>
      </div>

      {/* Prominent Global Notice Banner if documents are rejected */}
      {hasCorrectionRequired && (
        <div className="mb-6 p-4 bg-red-50 border-2 border-red-400 rounded-xl text-red-900 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-sm text-red-950">Action Required: Document Rejection / Correction Required</h4>
            <p className="mt-0.5 text-red-800">
              The admissions scrutiny desk flagged <strong>{flaggedDocs.length}</strong> document(s). Please review administrative remarks and click <strong>RE-UPLOAD DOCUMENT</strong> to submit corrected credentials.
            </p>
          </div>
        </div>
      )}

      {/* 4 Document Slots */}
      <div className="space-y-4">
        {slots.map((slot) => {
          const doc = documents.find(d => d.type === slot.type);
          const displayStatus = getDisplayVerificationStatus(doc);
          const isVerified = displayStatus === 'VERIFIED';
          const isRejected = displayStatus === 'REJECTED';
          const isPending = displayStatus === 'PENDING VERIFICATION';
          const isNotUploaded = displayStatus === 'NOT UPLOADED';

          const isPhoto = slot.type === 'photo';

          return (
            <div 
              key={slot.type}
              className={`p-5 rounded-xl border transition-all ${
                isRejected 
                  ? 'bg-red-50/70 border-2 border-red-500 shadow-sm' 
                  : isVerified
                  ? 'bg-white border-emerald-300'
                  : 'bg-white border-[#ded9cf]'
              }`}
            >
              {/* Highlight Banner on the specific document card if flagged */}
              {isRejected && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold uppercase tracking-wider mb-4">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>ACTION REQUIRED: RESUBMIT THIS DOCUMENT</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <div className={`p-3 rounded-xl border shrink-0 ${
                    isVerified 
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                      : isRejected
                      ? 'bg-red-100 text-red-800 border-red-300'
                      : isPending
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-[#f9f6ed] text-[#33253c] border-[#ded9cf]'
                  }`}>
                    {isVerified ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    ) : isRejected ? (
                      <AlertTriangle className="w-6 h-6 text-red-600" />
                    ) : isPhoto ? (
                      <ImageIcon className="w-6 h-6 text-[#33253c]" />
                    ) : (
                      <FileText className="w-6 h-6 text-[#33253c]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-headline font-semibold text-sm text-[#1e1c17]">{slot.title}</h3>
                      
                      {/* Exact 4 Verification Status Badges */}
                      {isNotUploaded && (
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border bg-gray-100 text-gray-700 border-gray-300 inline-flex items-center gap-1">
                          <MinusCircle className="w-3 h-3 text-gray-500" />
                          NOT UPLOADED
                        </span>
                      )}
                      {isPending && (
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border bg-amber-50 text-amber-800 border-amber-300 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-600" />
                          PENDING VERIFICATION
                        </span>
                      )}
                      {isVerified && (
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border bg-emerald-50 text-emerald-800 border-emerald-300 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          VERIFIED
                        </span>
                      )}
                      {isRejected && (
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border bg-red-100 text-red-800 border-red-400 inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-red-600" />
                          REJECTED
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#4a454c] mt-0.5">{slot.description}</p>
                    <p className="text-[11px] text-[#7b776d] mt-0.5">
                      Allowed Formats: <strong className="text-[#33253c]">{slot.allowedExtensions.map(e => e.replace('.', '').toUpperCase()).join(', ')}</strong> • Max Size: <strong className="text-[#33253c]">{slot.maxSizeLabel}</strong>
                    </p>

                    {/* Uploaded File Metadata */}
                    {doc && (
                      <div className="mt-2 text-[11px] text-[#4a454c] bg-[#f9f6ed] p-2 rounded-lg border border-[#ded9cf] font-mono flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span><strong>File:</strong> {doc.fileName}</span>
                        <span>•</span>
                        <span><strong>Size:</strong> {doc.fileSize}</span>
                        <span>•</span>
                        <span><strong>Uploaded:</strong> {new Date(doc.uploadedAt).toLocaleString()}</span>
                        {doc.verifiedBy && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-800"><strong>Verified by:</strong> {doc.verifiedBy}</span>
                          </>
                        )}
                      </div>
                    )}

                    {/* Progress Bar during active upload */}
                    {uploadProgress[slot.type] !== undefined && (
                      <div className="mt-3 space-y-1">
                        <div className="flex justify-between text-[11px] font-medium text-[#33253c]">
                          <span>Uploading &amp; validating file...</span>
                          <span>{uploadProgress[slot.type]}%</span>
                        </div>
                        <div className="w-full bg-[#eae6da] rounded-full h-1.5 overflow-hidden">
                          <div 
                            className="bg-[#33253c] h-1.5 transition-all duration-300 rounded-full"
                            style={{ width: `${uploadProgress[slot.type]}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Error Alert for invalid format, size or network error */}
                    {errorMap[slot.type] && (
                      <div className="mt-2.5 p-2.5 bg-red-50 border border-red-300 rounded-lg text-xs text-red-900 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <strong className="font-semibold text-red-950">Validation Error:</strong> {errorMap[slot.type]}
                        </div>
                        <button 
                          type="button" 
                          onClick={() => setErrorMap(prev => ({ ...prev, [slot.type]: null }))}
                          className="text-red-700 hover:text-red-950 font-bold ml-1 text-sm leading-none"
                          title="Dismiss"
                        >
                          ×
                        </button>
                      </div>
                    )}

                    {/* Administrative Remarks if rejected */}
                    {isRejected && (doc?.adminRemarks || doc?.remarks) && (
                      <div className="mt-3 p-3 bg-red-100/90 border border-red-300 rounded-lg text-xs text-red-950">
                        <div className="font-bold flex items-center gap-1.5 text-red-900">
                          <Info className="w-4 h-4 shrink-0" />
                          <span>Administrative Scrutiny Reason:</span>
                        </div>
                        <p className="mt-1 font-medium leading-relaxed">
                          &ldquo;{doc.adminRemarks || doc.remarks}&rdquo;
                        </p>
                      </div>
                    )}

                    {/* Previous remarks resolved notice */}
                    {!isRejected && doc?.previousRemarks && (
                      <p className="mt-1.5 text-[11px] text-[#7b776d] italic">
                        Previous Scrutiny Note resolved: &ldquo;{doc.previousRemarks}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0 mt-2 sm:mt-0">
                  {doc ? (
                    <>
                      {/* Preview Button */}
                      <button
                        type="button"
                        onClick={() => onPreviewDoc(doc)}
                        className="px-3 py-1.5 rounded-lg border border-[#ded9cf] text-xs font-semibold text-[#4a454c] hover:bg-[#f0eee6] flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>

                      {/* Download Button */}
                      <button
                        type="button"
                        onClick={() => handleDownloadDoc(doc)}
                        className="px-3 py-1.5 rounded-lg border border-[#ded9cf] text-xs font-semibold text-[#4a454c] hover:bg-[#f0eee6] flex items-center gap-1.5 cursor-pointer transition-colors"
                        title="Download Document"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>

                      {/* Replace or Re-upload */}
                      {isRejected ? (
                        <label className="px-3.5 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors">
                          {activeSlotUploading === slot.type ? (
                            <span className="btn-spinner" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          <span>RE-UPLOAD DOCUMENT</span>
                          <input
                            type="file"
                            className="hidden"
                            accept={slot.allowedExtensions.join(',')}
                            onChange={(e) => handleFileSelect(slot.type, e)}
                          />
                        </label>
                      ) : (
                        <label className="px-3 py-1.5 rounded-lg border border-[#33253c] text-xs font-semibold text-[#33253c] hover:bg-[#f1ebdb] flex items-center gap-1.5 cursor-pointer transition-colors">
                          {activeSlotUploading === slot.type ? (
                            <span className="btn-spinner" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          <span>Replace</span>
                          <input
                            type="file"
                            className="hidden"
                            accept={slot.allowedExtensions.join(',')}
                            onChange={(e) => handleFileSelect(slot.type, e)}
                          />
                        </label>
                      )}

                      {/* Delete button (only when not verified) */}
                      {!isVerified && (
                        <button
                          type="button"
                          onClick={() => onDeleteDocument(doc.id)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                          title="Delete Document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  ) : (
                    /* Initial Upload Button */
                    <label className="px-4 py-2 bg-[#33253c] hover:bg-[#4a3b53] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors">
                      {activeSlotUploading === slot.type ? (
                        <span className="btn-spinner" />
                      ) : (
                        <UploadCloud className="w-4 h-4" />
                      )}
                      <span>Upload File</span>
                      <input
                        type="file"
                        className="hidden"
                        accept={slot.allowedExtensions.join(',')}
                        onChange={(e) => handleFileSelect(slot.type, e)}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation Buttons */}
      <div className="mt-8 pt-4 border-t border-[#ded9cf] flex flex-col sm:flex-row justify-between items-center gap-3">
        <button
          type="button"
          onClick={onPreviousStep}
          className="px-5 py-2.5 rounded-lg border border-[#33253c] text-[#33253c] hover:bg-[#f1ebdb] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Application Form</span>
        </button>

        <div className="flex items-center gap-3">
          {isPaid ? (
            <>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Application Fee Paid (₹0.00 Confirmed)</span>
              </div>
              <button
                type="button"
                onClick={onSaveAndContinue}
                className="px-6 py-2.5 rounded-lg bg-[#33253c] hover:bg-[#4a3b53] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
              >
                <span>Continue to Application Review</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSaveAndContinue}
              className="px-6 py-2.5 rounded-lg bg-[#33253c] hover:bg-[#4a3b53] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
            >
              <span>Continue to Fee Payment</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
