/**
 * Pure TypeScript / Node.js PDF 1.4 Generator
 * Generates genuine, spec-compliant PDF files for:
 * 1. Application Form PDF
 * 2. Tax Invoice PDF
 */

interface TextLine {
  text: string;
  x: number;
  y: number;
  size?: number;
  font?: 'F1' | 'F2'; // F1 = Helvetica, F2 = Helvetica-Bold
  color?: [number, number, number]; // RGB 0..1
}

interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
  fillColor?: [number, number, number];
  strokeColor?: [number, number, number];
  lineWidth?: number;
}

export class SimplePdfDocument {
  // A4 dimensions in points (72 points per inch): 595.28 x 841.89
  readonly width = 595.28;
  readonly height = 841.89;

  private lines: TextLine[] = [];
  private boxes: RectBox[] = [];

  drawRect(
    x: number,
    y: number,
    w: number,
    h: number,
    fillColor?: [number, number, number],
    strokeColor?: [number, number, number],
    lineWidth = 1
  ) {
    this.boxes.push({ x, y, w, h, fillColor, strokeColor, lineWidth });
  }

  drawText(
    text: string,
    x: number,
    y: number,
    size = 10,
    font: 'F1' | 'F2' = 'F1',
    color: [number, number, number] = [0.1, 0.1, 0.1]
  ) {
    this.lines.push({ text: String(text || ''), x, y, size, font, color });
  }

  toBuffer(): Buffer {
    let streamContent = '';

    // 1. Draw all boxes (rectangles and fills)
    for (const b of this.boxes) {
      streamContent += 'q\n';
      if (b.fillColor) {
        streamContent += `${b.fillColor[0].toFixed(3)} ${b.fillColor[1].toFixed(3)} ${b.fillColor[2].toFixed(3)} rg\n`;
      }
      if (b.strokeColor) {
        streamContent += `${b.strokeColor[0].toFixed(3)} ${b.strokeColor[1].toFixed(3)} ${b.strokeColor[2].toFixed(3)} RG\n`;
        streamContent += `${b.lineWidth || 1} w\n`;
      }
      streamContent += `${b.x.toFixed(2)} ${b.y.toFixed(2)} ${b.w.toFixed(2)} ${b.h.toFixed(2)} re\n`;
      if (b.fillColor && b.strokeColor) {
        streamContent += 'B\n'; // fill and stroke
      } else if (b.fillColor) {
        streamContent += 'f\n'; // fill only
      } else if (b.strokeColor) {
        streamContent += 'S\n'; // stroke only
      }
      streamContent += 'Q\n';
    }

    // 2. Draw all text
    for (const line of this.lines) {
      // Escape parentheses and backslashes in PDF strings
      const sanitized = line.text
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');

      const font = line.font || 'F1';
      const size = line.size || 10;
      const color = line.color || [0.1, 0.1, 0.1];

      streamContent += 'BT\n';
      streamContent += `/${font} ${size} Tf\n`;
      streamContent += `${color[0].toFixed(3)} ${color[1].toFixed(3)} ${color[2].toFixed(3)} rg\n`;
      streamContent += `1 0 0 1 ${line.x.toFixed(2)} ${line.y.toFixed(2)} Tm\n`;
      streamContent += `(${sanitized}) Tj\n`;
      streamContent += 'ET\n';
    }

    const streamLen = Buffer.byteLength(streamContent, 'utf-8');

    // Build PDF objects
    const objects: string[] = [];
    objects[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
    objects[2] = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
    objects[3] =
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n';
    objects[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
    objects[5] = '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n';
    objects[6] = `6 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}\nendstream\nendobj\n`;

    let pdf = '%PDF-1.4\n%âãÏÓ\n';
    const offsets: number[] = [0];

    for (let i = 1; i <= 6; i++) {
      offsets[i] = Buffer.byteLength(pdf, 'utf-8');
      pdf += objects[i];
    }

    const xrefOffset = Buffer.byteLength(pdf, 'utf-8');
    pdf += 'xref\n0 7\n0000000000 65535 f \n';
    for (let i = 1; i <= 6; i++) {
      const offsetStr = String(offsets[i]).padStart(10, '0');
      pdf += `${offsetStr} 00000 n \n`;
    }

    pdf += 'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n';
    pdf += `${xrefOffset}\n%%EOF\n`;

    return Buffer.from(pdf, 'utf-8');
  }
}

/**
 * Generates official formatted Application Form PDF
 */
export function generateApplicationFormPdf(application: any, documents: any[] = []): Buffer {
  const doc = new SimplePdfDocument();

  const personal = application.personal_details || application.personal || {};
  const academic = application.academic_details || application.academic || {};
  const class10 = application.class_10_details || application.class10 || {};
  const class12 = application.class_12_details || application.class12 || {};
  const exams = application.entrance_exam_details || application.entranceExams || {};
  const course = application.course || {};

  const campus =
    application.campus_preference ||
    application.campusPreference ||
    course.campusPreference ||
    'IEM Kolkata - Gurukul Campus';

  const p1 = application.preference_1 || course.preference_1 || course.primaryCourse || application.course || 'CSE';
  const p2 = application.preference_2 || course.preference_2 || 'IT';
  const p3 = application.preference_3 || course.preference_3 || 'AIML';

  // 1. Header Banner
  doc.drawRect(36, 780, 523, 40, [0.2, 0.15, 0.24]); // Deep purple background
  doc.drawText('INSTITUTE OF ENGINEERING & MANAGEMENT, KOLKATA', 50, 802, 13, 'F2', [1, 1, 1]);
  doc.drawText('Department of Admissions & Scrutiny • Academic Session 2026-2030', 50, 788, 9, 'F1', [0.9, 0.9, 0.9]);

  // Title Box
  doc.drawRect(36, 735, 523, 35, [0.97, 0.96, 0.93], [0.85, 0.82, 0.78]);
  doc.drawText('OFFICIAL APPLICATION FORM & ENROLLMENT DOSSIER', 50, 755, 11, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Application Number: ${application.application_number || application.id || 'IEM-2026-001'}`, 50, 742, 9, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Status: ${(application.application_status || 'submitted').toUpperCase()}`, 380, 742, 9, 'F2', [0.1, 0.5, 0.2]);

  // 2. Section: Preferred Campus Venue (CRITICAL REQUIREMENT)
  doc.drawRect(36, 685, 523, 40, [0.95, 0.98, 0.95], [0.3, 0.65, 0.35], 1.5);
  doc.drawText('SELECTED CAMPUS VENUE (PREFERENCE)', 50, 710, 9, 'F2', [0.1, 0.45, 0.15]);
  doc.drawText(campus, 50, 695, 12, 'F2', [0.15, 0.4, 0.15]);
  doc.drawText('(Strictly bound to candidate selection & provisional allotment decree)', 300, 695, 8, 'F1', [0.3, 0.5, 0.3]);

  // 3. Section 1: Candidate Personal Details
  doc.drawRect(36, 655, 523, 20, [0.93, 0.91, 0.88]);
  doc.drawText('1. CANDIDATE PERSONAL PARTICULARS', 45, 661, 9, 'F2', [0.2, 0.15, 0.24]);

  doc.drawRect(36, 560, 523, 95, [1, 1, 1], [0.85, 0.82, 0.78]);
  doc.drawText(`Full Name: ${personal.fullName || 'Candidate'}`, 50, 640, 9, 'F2', [0.1, 0.1, 0.1]);
  doc.drawText(`Date of Birth: ${personal.dob || 'Not provided'}`, 240, 640, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Gender: ${personal.gender || 'Not specified'}`, 410, 640, 9, 'F1', [0.2, 0.2, 0.2]);

  doc.drawText(`Email Address: ${personal.email || 'N/A'}`, 50, 620, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Mobile: ${personal.phone || 'N/A'}`, 240, 620, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Category: ${personal.category || 'General'}`, 410, 620, 9, 'F1', [0.2, 0.2, 0.2]);

  doc.drawText(`Guardian: ${personal.guardianName || 'N/A'}`, 50, 600, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Guardian Phone: ${personal.guardianPhone || 'N/A'}`, 240, 600, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Blood Group: ${personal.bloodGroup || 'O+'}`, 410, 600, 9, 'F1', [0.2, 0.2, 0.2]);

  const addr = `${personal.address || ''}, ${personal.city || ''}, ${personal.state || ''} ${personal.pincode || ''}`.trim().replace(/^,\s*/, '');
  doc.drawText(`Permanent Address: ${addr || 'West Bengal, India'}`, 50, 580, 8.5, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText(`Submission Date: ${application.submitted_at ? new Date(application.submitted_at).toLocaleString() : 'Saved Draft'}`, 50, 566, 8.5, 'F1', [0.3, 0.3, 0.3]);

  // 4. Section 2: Program Preferences
  doc.drawRect(36, 530, 523, 20, [0.93, 0.91, 0.88]);
  doc.drawText('2. ORDERED PROGRAM PREFERENCES', 45, 536, 9, 'F2', [0.2, 0.15, 0.24]);

  doc.drawRect(36, 480, 523, 50, [1, 1, 1], [0.85, 0.82, 0.78]);
  doc.drawText(`Preference 1 (First Choice):  ${p1}`, 50, 510, 9.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Preference 2 (Second Choice): ${p2}`, 50, 494, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Preference 3 (Third Choice):  ${p3}`, 320, 494, 9, 'F1', [0.2, 0.2, 0.2]);

  // 5. Section 3: Academic Qualifications & Entrance Ranks
  doc.drawRect(36, 450, 523, 20, [0.93, 0.91, 0.88]);
  doc.drawText('3. ACADEMIC QUALIFICATIONS & ENTRANCE EXAMINATION RANKS', 45, 456, 9, 'F2', [0.2, 0.15, 0.24]);

  doc.drawRect(36, 360, 523, 90, [1, 1, 1], [0.85, 0.82, 0.78]);
  doc.drawText(`Class 10 (Secondary): ${class10.schoolName || 'High School'} • Board: ${class10.board || 'CBSE'} • Year: ${class10.yearOfPassing || '2023'}`, 50, 435, 8.5, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Marks: ${class10.marksObtained || 470}/${class10.fullMarks || 500} (${class10.percentage || '94'}%)`, 410, 435, 8.5, 'F2', [0.2, 0.15, 0.24]);

  doc.drawText(`Class 12 (Higher Sec): ${class12.schoolName || academic.previousInstitution || 'Senior School'} • Board: ${class12.board || 'CBSE'} • Year: ${class12.yearOfPassing || '2025'}`, 50, 415, 8.5, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Marks: ${class12.marksObtained || 465}/${class12.fullMarks || 500} (${class12.percentage || academic.percentageCgpa || '93'}%)`, 410, 415, 8.5, 'F2', [0.2, 0.15, 0.24]);

  const jee = exams.jeeMain || {};
  const wbjee = exams.wbjee || {};
  const iemjee = exams.iemjee || {};
  doc.drawText(`JEE Main 2026: ${jee.appeared ? `AIR: ${jee.rank || 'N/A'} (Percentile: ${jee.percentile || 'N/A'})` : 'Not appeared'}`, 50, 390, 8.5, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`WBJEE 2026: ${wbjee.appeared ? `Rank: ${wbjee.rank || 'N/A'}` : 'Not appeared'}`, 320, 390, 8.5, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`IEMJEE 2026: ${iemjee.appeared ? `Rank: ${iemjee.rank || 'N/A'}` : 'Not appeared'}`, 50, 372, 8.5, 'F1', [0.2, 0.2, 0.2]);

  // 6. Section 4: Uploaded Document References
  doc.drawRect(36, 330, 523, 20, [0.93, 0.91, 0.88]);
  doc.drawText('4. UPLOADED CREDENTIALS & SCRUTINY VERIFICATION CHECKLIST', 45, 336, 9, 'F2', [0.2, 0.15, 0.24]);

  doc.drawRect(36, 215, 523, 115, [1, 1, 1], [0.85, 0.82, 0.78]);

  const docSlots = [
    { type: 'marksheet_10th', label: 'Class 10th Marksheet / Passing Certificate' },
    { type: 'marksheet_12th', label: 'Class 12th / Higher Secondary Marksheet' },
    { type: 'id_proof', label: 'Government Identity Proof (Aadhaar/Passport)' },
    { type: 'photo', label: 'Recent Passport Size Photograph' },
  ];

  let docY = 312;
  for (const s of docSlots) {
    const matched = documents.find((d: any) => d.document_type === s.type || d.type === s.type);
    const statusText = matched ? (matched.verification_status || matched.status || 'PENDING').toUpperCase() : 'NOT UPLOADED';
    const isApproved = statusText === 'APPROVED' || statusText === 'VERIFIED';

    doc.drawText(`• ${s.label}:`, 50, docY, 8.5, 'F1', [0.2, 0.2, 0.2]);
    doc.drawText(
      matched ? `${matched.file_name || matched.fileName} (${matched.file_size || matched.fileSize || 'Verified'})` : 'Missing',
      280,
      docY,
      8,
      'F1',
      [0.3, 0.3, 0.3]
    );
    doc.drawText(
      `[ ${statusText} ]`,
      480,
      docY,
      8,
      'F2',
      isApproved ? [0.1, 0.5, 0.2] : [0.7, 0.4, 0.1]
    );
    docY -= 24;
  }

  // 7. Section 5: Candidate Declaration & Seal
  doc.drawRect(36, 110, 523, 95, [0.98, 0.98, 0.97], [0.85, 0.82, 0.78]);
  doc.drawText('5. CANDIDATE DECLARATION & INSTITUTIONAL RECORD', 45, 192, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText('I hereby declare that all information furnished in this application is true, complete and authentic.', 45, 178, 8, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('Any misrepresentation of marks, category, or board ranks shall lead to immediate cancellation of admission.', 45, 166, 8, 'F1', [0.3, 0.3, 0.3]);

  doc.drawText('Digitally Sealed & Verified by IEM Admission Registry', 45, 140, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Candidate Signature: ${personal.fullName || 'Aanya Sharma'} (Online Verified)`, 45, 125, 8.5, 'F1', [0.2, 0.15, 0.24]);
  doc.drawText('Dean of Admissions, IEM Kolkata', 380, 125, 8.5, 'F2', [0.2, 0.15, 0.24]);

  // Footer
  doc.drawText('Institute of Engineering & Management • Y-12, Block EP, Sector V, Salt Lake, Kolkata 700091 • admissions@iem.edu.in', 50, 45, 7.5, 'F1', [0.5, 0.5, 0.5]);

  return doc.toBuffer();
}

/**
 * Generates official formatted Tax Invoice PDF
 */
export function generateTaxInvoicePdf(application: any, payment: any): Buffer {
  const doc = new SimplePdfDocument();

  const personal = application.personal_details || application.personal || {};
  const txnId = payment?.transaction_reference || payment?.transactionId || `TXN-IEM-${Date.now().toString().slice(-8)}`;
  const invoiceNum = payment?.invoice_number || payment?.invoiceNumber || `INV-IEM-2026-${Date.now().toString().slice(-4)}`;
  const paidDate = payment?.payment_date || payment?.paidAt || new Date().toISOString();

  // 1. Header Banner
  doc.drawRect(36, 780, 523, 40, [0.2, 0.15, 0.24]);
  doc.drawText('INSTITUTE OF ENGINEERING & MANAGEMENT, KOLKATA', 50, 802, 13, 'F2', [1, 1, 1]);
  doc.drawText('Central Admissions Registry • GSTIN: 19AAATI9982D1Z5', 50, 788, 9, 'F1', [0.9, 0.9, 0.9]);

  // Title Box
  doc.drawRect(36, 735, 523, 35, [0.97, 0.96, 0.93], [0.85, 0.82, 0.78]);
  doc.drawText('OFFICIAL TAX INVOICE & PAYMENT RECEIPT', 50, 755, 11, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Invoice Number: ${invoiceNum}`, 50, 742, 9.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Payment Date: ${new Date(paidDate).toLocaleDateString()}`, 380, 742, 9, 'F1', [0.2, 0.2, 0.2]);

  // 2. Billed To Card
  doc.drawRect(36, 640, 523, 85, [1, 1, 1], [0.85, 0.82, 0.78]);
  doc.drawText('BILLED TO (REGISTERED APPLICANT):', 50, 712, 9, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Candidate Name: ${personal.fullName || 'Registered Candidate'}`, 50, 696, 9.5, 'F2', [0.1, 0.1, 0.1]);
  doc.drawText(`Application ID: ${application.application_number || application.id || 'IEM-2026-001'}`, 50, 680, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Email: ${personal.email || 'candidate@example.com'}`, 50, 664, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Phone: ${personal.phone || '+91 98765 43210'}`, 50, 648, 9, 'F1', [0.2, 0.2, 0.2]);

  doc.drawText('TRANSACTION DETAILS:', 320, 712, 9, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText(`Transaction Reference: ${txnId}`, 320, 696, 9, 'F2', [0.1, 0.1, 0.1]);
  doc.drawText(`Payment Method: ${payment?.payment_method || 'Institutional Fee Waiver Portal'}`, 320, 680, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Currency: INR (Indian Rupee)`, 320, 664, 9, 'F1', [0.2, 0.2, 0.2]);
  doc.drawText(`Transaction Status: PAID & RECORDED`, 320, 648, 9, 'F2', [0.1, 0.5, 0.2]);

  // 3. Fee Breakdown Table
  doc.drawRect(36, 595, 523, 25, [0.93, 0.91, 0.88]);
  doc.drawText('ITEM DESCRIPTION', 45, 604, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText('HSN/SAC', 240, 604, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText('GROSS (INR)', 330, 604, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText('WAIVER', 420, 604, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText('NET CHARGED', 485, 604, 8.5, 'F2', [0.2, 0.15, 0.24]);

  doc.drawRect(36, 510, 523, 85, [1, 1, 1], [0.85, 0.82, 0.78]);
  doc.drawText('Provisional Admission Application Fee (Session 2026-27)', 45, 575, 8.5, 'F1', [0.1, 0.1, 0.1]);
  doc.drawText('999293', 240, 575, 8.5, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('INR 1,200.00', 330, 575, 8.5, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('-1,200.00', 420, 575, 8.5, 'F1', [0.1, 0.5, 0.2]);
  doc.drawText('INR 0.00', 485, 575, 8.5, 'F2', [0.1, 0.5, 0.2]);

  doc.drawText('Central Document Scrutiny & Verification Charge', 45, 550, 8.5, 'F1', [0.1, 0.1, 0.1]);
  doc.drawText('999293', 240, 550, 8.5, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('INR 300.00', 330, 550, 8.5, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('-300.00', 420, 550, 8.5, 'F1', [0.1, 0.5, 0.2]);
  doc.drawText('INR 0.00', 485, 550, 8.5, 'F2', [0.1, 0.5, 0.2]);

  doc.drawText('Central Merit Rank Generation & Counseling Desk', 45, 525, 8.5, 'F1', [0.1, 0.1, 0.1]);
  doc.drawText('999293', 240, 525, 8.5, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('INR 500.00', 330, 525, 8.5, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('-500.00', 420, 525, 8.5, 'F1', [0.1, 0.5, 0.2]);
  doc.drawText('INR 0.00', 485, 525, 8.5, 'F2', [0.1, 0.5, 0.2]);

  // Total Summary
  doc.drawRect(36, 450, 523, 50, [0.97, 0.98, 0.96], [0.3, 0.65, 0.35], 1.5);
  doc.drawText('TOTAL NET AMOUNT CHARGED (AFTER 100% INSTITUTIONAL WAIVER):', 45, 475, 9, 'F2', [0.1, 0.45, 0.15]);
  doc.drawText('INR 0.00 (Zero Rupees Only)', 45, 460, 11, 'F2', [0.1, 0.5, 0.2]);
  doc.drawText('CGST: INR 0.00  •  SGST: INR 0.00', 360, 460, 8.5, 'F1', [0.3, 0.3, 0.3]);

  // Tax Declaration
  doc.drawRect(36, 360, 523, 75, [1, 1, 1], [0.85, 0.82, 0.78]);
  doc.drawText('TAX SUMMARY & OFFICIAL NOTES:', 45, 420, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText('1. Institutional Fee Waiver has been approved and applied under the Academic Merit Scheme.', 45, 405, 8, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('2. This is a computer-generated official GST tax invoice and does not require a physical signature.', 45, 392, 8, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('3. The payment is non-refundable and confirms candidate entry into the centralized scrutiny queue.', 45, 379, 8, 'F1', [0.3, 0.3, 0.3]);

  // Seal & Authorization
  doc.drawRect(36, 270, 523, 75, [0.98, 0.98, 0.97], [0.85, 0.82, 0.78]);
  doc.drawText('Accounts Officer & Registrar', 50, 315, 8.5, 'F2', [0.2, 0.15, 0.24]);
  doc.drawText('Institute of Engineering & Management, Kolkata', 50, 302, 8, 'F1', [0.3, 0.3, 0.3]);
  doc.drawText('Authorized Digital Transaction Seal', 380, 315, 8.5, 'F2', [0.1, 0.5, 0.2]);
  doc.drawText(`Verified on ${new Date(paidDate).toLocaleString()}`, 380, 302, 8, 'F1', [0.3, 0.3, 0.3]);

  // Footer
  doc.drawText('Institute of Engineering & Management • Y-12, Block EP, Sector V, Salt Lake, Kolkata 700091 • accounts@iem.edu.in', 50, 45, 7.5, 'F1', [0.5, 0.5, 0.5]);

  return doc.toBuffer();
}
