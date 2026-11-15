import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000';

async function runTests() {
  console.log('========================================================================');
  console.log('🧪 TESTING STUDENT DOCUMENT UPLOAD, PREVIEW & VERIFICATION WORKFLOW');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`✅ PASS: ${testName} ${details ? `(${details})` : ''}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName} ${details ? `(${details})` : ''}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Student Authentication & Token Generation
    // -------------------------------------------------------------------------
    console.log('--- TEST 1: Authenticate Student Candidate ---');
    const studentEmail = `candidate_${Date.now()}@example.com`;
    const studentLoginRes = await fetch(`${BASE_URL}/api/auth/student/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, fullName: 'Aanya Sharma' }),
    });
    const studentLoginData = await studentLoginRes.json();
    const otpCode = studentLoginData.debugOtp || studentLoginData.otp;
    assert(studentLoginRes.ok && otpCode, 'Request OTP for candidate');

    const verifyOtpRes = await fetch(`${BASE_URL}/api/auth/student/verify-otp-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, otp: otpCode }),
    });
    const verifyOtpData = await verifyOtpRes.json();
    assert(verifyOtpRes.ok && verifyOtpData.token, 'Verify candidate OTP & receive token');

    const studentToken = verifyOtpData.token;
    const studentAppId = verifyOtpData.application.id;

    // Authenticate Admin
    console.log('\n--- Authenticate Admin Official ---');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@iem.edu.in', password: 'admin123' }),
    });
    const adminLoginData = await adminLoginRes.json();
    assert(adminLoginRes.ok && adminLoginData.token, 'Admin authentication successful');
    const adminToken = adminLoginData.token;

    // Create a Second Student for Isolation Testing
    console.log('\n--- Register Second Student (Attacker / Other Student) ---');
    const hackerEmail = `student_other_${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE_URL}/api/auth/student/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: hackerEmail, fullName: 'Other Student' }),
    });
    const regData = await regRes.json();
    const hackerOtp = regData.debugOtp || regData.otp;
    const regVerifyRes = await fetch(`${BASE_URL}/api/auth/student/verify-otp-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: hackerEmail, otp: hackerOtp }),
    });
    const regVerifyData = await regVerifyRes.json();
    const otherStudentToken = regVerifyData.token;
    assert(otherStudentToken, 'Second student authenticated for isolation tests');

    // -------------------------------------------------------------------------
    // TEST 2: Reject Invalid Formats
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 2: Format Validation (Backend Enforcement) ---');
    // 2a. Reject .txt for marksheet_10th
    const badExtRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'marksheet_10th',
        fileName: 'malicious_file.exe',
        fileSize: '500 KB',
        fileData: 'data:application/octet-stream;base64,VGhpcyBpcyBhIHRlc3Q=',
      }),
    });
    const badExtData = await badExtRes.json();
    assert(badExtRes.status === 400 && badExtData.error.includes('Invalid file format'), 'Reject .exe for Class 10th marksheet', badExtData.error);

    // 2b. Reject .pdf for photograph (Photo allows ONLY JPG, JPEG, PNG)
    const badPhotoExtRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'photo',
        fileName: 'my_photo.pdf',
        fileSize: '150 KB',
        fileData: 'data:application/pdf;base64,JVBERi0xLjQK',
      }),
    });
    const badPhotoExtData = await badPhotoExtRes.json();
    assert(badPhotoExtRes.status === 400 && badPhotoExtData.error.includes('Invalid file format'), 'Reject PDF for Passport Photograph', badPhotoExtData.error);

    // -------------------------------------------------------------------------
    // TEST 3: Size Validation (Backend Enforcement)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 3: Size Validation (Backend Enforcement) ---');
    // 3a. Reject Marksheet > 2 MB (e.g. 2.8 MB = 2936012 bytes)
    const oversizedMarksheetRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'marksheet_10th',
        fileName: 'oversized_marksheet.pdf',
        fileSize: '2.8 MB',
        fileSizeBytes: 2.8 * 1024 * 1024,
        fileData: 'data:application/pdf;base64,JVBERi0xLjQK',
      }),
    });
    const oversizedMarksheetData = await oversizedMarksheetRes.json();
    assert(oversizedMarksheetRes.status === 400 && oversizedMarksheetData.error.includes('exceeds maximum allowed limit of 2 MB'), 'Reject Marksheet > 2 MB', oversizedMarksheetData.error);

    // 3b. Reject Photo > 200 KB (e.g. 450 KB = 460800 bytes)
    const oversizedPhotoRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'photo',
        fileName: 'huge_photo.jpg',
        fileSize: '450 KB',
        fileSizeBytes: 450 * 1024,
        fileData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      }),
    });
    const oversizedPhotoData = await oversizedPhotoRes.json();
    assert(oversizedPhotoRes.status === 400 && oversizedPhotoData.error.includes('exceeds maximum allowed limit of 200 KB'), 'Reject Photo > 200 KB', oversizedPhotoData.error);

    // -------------------------------------------------------------------------
    // TEST 4: Valid Upload of All 4 Required Documents
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 4: Valid Upload of 4 Required Documents ---');

    // Sample Base64 PDF header: '%PDF-1.4 ...'
    const validPdfBase64 = 'data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iajw8L1R5cGUvQ2F0YWxvZy9QYWdlcyAyIDAgUj4+ZW5kb2JqIDIgMCBvYmo8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PmVuZG9iaiAzIDAgb2JqPDwvVHlwZS9QYWdlL01lZGlhQm94WzAgMCA2MTIgNzkyXS9QYXJlbnQgMiAwIFIvUmVzb3VyY2VzPDw+Pj4+ZW5kb2JqCnhyZWYKMCA0CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDUyIDAwMDAwIG4gCjAwMDAwMDAxMDEgMDAwMDAgbiAKdHJhaWxlcjw8L1NpemUgNC9Sb290IDEgMCBSPj4Kc3RhcnR4cmVmCjE3OAolJUVPRg==';
    // Sample Base64 JPEG header
    const validJpgBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

    // 4a. Class 10th Marksheet (PDF, 850 KB)
    const up10Res = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'marksheet_10th',
        fileName: 'class_10th_board_marksheet.pdf',
        fileSize: '850 KB',
        fileSizeBytes: 850 * 1024,
        fileData: validPdfBase64,
        mimeType: 'application/pdf',
      }),
    });
    const up10Data = await up10Res.json();
    assert(up10Res.ok && up10Data.status === 'pending', 'Upload Class 10th Marksheet -> PENDING VERIFICATION');
    const doc10Id = up10Data.id;

    // 4b. Class 12th Marksheet (PDF, 1.2 MB)
    const up12Res = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'marksheet_12th',
        fileName: 'class_12th_science_marksheet.pdf',
        fileSize: '1.2 MB',
        fileSizeBytes: 1.2 * 1024 * 1024,
        fileData: validPdfBase64,
        mimeType: 'application/pdf',
      }),
    });
    const up12Data = await up12Res.json();
    assert(up12Res.ok && up12Data.status === 'pending', 'Upload Class 12th Marksheet -> PENDING VERIFICATION');

    // 4c. Government ID Proof (PDF, 950 KB)
    const upIdRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'id_proof',
        fileName: 'aadhaar_card_masked.pdf',
        fileSize: '950 KB',
        fileSizeBytes: 950 * 1024,
        fileData: validPdfBase64,
        mimeType: 'application/pdf',
      }),
    });
    const upIdData = await upIdRes.json();
    assert(upIdRes.ok && upIdData.status === 'pending', 'Upload Government ID Proof -> PENDING VERIFICATION');

    // 4d. Recent Passport Size Photo (JPG, 120 KB)
    const upPhotoRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'photo',
        fileName: 'passport_candidate_photo.jpg',
        fileSize: '120 KB',
        fileSizeBytes: 120 * 1024,
        fileData: validJpgBase64,
        mimeType: 'image/jpeg',
      }),
    });
    const upPhotoData = await upPhotoRes.json();
    assert(upPhotoRes.ok && upPhotoData.status === 'pending', 'Upload Passport Photograph -> PENDING VERIFICATION');
    const photoDocId = upPhotoData.id;

    // -------------------------------------------------------------------------
    // TEST 5: Document Preview & Download Endpoints
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 5: Document Preview & Download Endpoints ---');
    // 5a. Student preview PDF (inline stream)
    const previewRes = await fetch(`${BASE_URL}/api/documents/${doc10Id}/view`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert(previewRes.status === 200, 'Student preview endpoint returns 200 OK');
    assert(previewRes.headers.get('content-type') === 'application/pdf', 'Preview serves application/pdf content type');
    assert(previewRes.headers.get('content-disposition')?.includes('inline'), 'Preview serves inline Content-Disposition');

    // 5b. Student download PDF (attachment stream)
    const downloadRes = await fetch(`${BASE_URL}/api/documents/${doc10Id}/download`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert(downloadRes.status === 200, 'Student download endpoint returns 200 OK');
    assert(downloadRes.headers.get('content-disposition')?.includes('attachment'), 'Download serves attachment Content-Disposition');

    // 5c. Image preview
    const photoPreviewRes = await fetch(`${BASE_URL}/api/documents/${photoDocId}/view`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert(photoPreviewRes.status === 200, 'Photo preview returns 200 OK');
    assert(photoPreviewRes.headers.get('content-type') === 'image/jpeg', 'Photo preview serves image/jpeg');

    // -------------------------------------------------------------------------
    // TEST 6: Security & Tenant Isolation
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 6: Security & Tenant Isolation (Unauthorized Access Denied) ---');
    // 6a. Unauthenticated access
    const unauthRes = await fetch(`${BASE_URL}/api/documents/${doc10Id}/view`);
    assert(unauthRes.status === 401, 'Unauthenticated access to document is blocked (401)');

    // 6b. Other student attempting to view candidate's document
    const hackerViewRes = await fetch(`${BASE_URL}/api/documents/${doc10Id}/view`, {
      headers: { Authorization: `Bearer ${otherStudentToken}` },
    });
    assert(hackerViewRes.status === 403, 'Other student cannot view candidate document (403 Forbidden)');

    // 6c. Other student attempting to download candidate's document
    const hackerDownloadRes = await fetch(`${BASE_URL}/api/documents/${doc10Id}/download`, {
      headers: { Authorization: `Bearer ${otherStudentToken}` },
    });
    assert(hackerDownloadRes.status === 403, 'Other student cannot download candidate document (403 Forbidden)');

    // 6d. Other student attempting to list candidate's documents
    const hackerListRes = await fetch(`${BASE_URL}/api/documents/${studentAppId}`, {
      headers: { Authorization: `Bearer ${otherStudentToken}` },
    });
    assert(hackerListRes.status === 403, 'Other student cannot list candidate documents (403 Forbidden)');

    // 6e. Admin accessing candidate's document
    const adminViewRes = await fetch(`${BASE_URL}/api/documents/${doc10Id}/view`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(adminViewRes.status === 200, 'Authorized admin can inspect candidate document (200 OK)');

    // -------------------------------------------------------------------------
    // TEST 7: Document Replacement & Failed Replacement Preservation
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 7: Document Replacement & Preservation on Failure ---');
    // 7a. Failed replacement attempt with an oversized file (3 MB)
    const failReplaceRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'marksheet_10th',
        fileName: 'huge_replacement.pdf',
        fileSize: '3.0 MB',
        fileSizeBytes: 3 * 1024 * 1024,
        fileData: validPdfBase64,
      }),
    });
    assert(failReplaceRes.status === 400, 'Oversized replacement rejected with 400');

    // Verify previous document was PRESERVED
    const checkPreservedDocs = await fetch(`${BASE_URL}/api/documents/${studentAppId}`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const preservedList = await checkPreservedDocs.json();
    const preserved10th = preservedList.find(d => d.type === 'marksheet_10th');
    assert(
      preserved10th && preserved10th.fileName === 'class_10th_board_marksheet.pdf',
      'Previous document was strictly PRESERVED after failed replacement attempt'
    );

    // 7b. Successful replacement with valid document
    const successReplaceRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'marksheet_10th',
        fileName: 'class_10th_marksheet_corrected.pdf',
        fileSize: '920 KB',
        fileSizeBytes: 920 * 1024,
        fileData: validPdfBase64,
        mimeType: 'application/pdf',
      }),
    });
    const successReplaceData = await successReplaceRes.json();
    assert(successReplaceRes.ok && successReplaceData.fileName === 'class_10th_marksheet_corrected.pdf', 'Successful replacement updates file name');
    assert(successReplaceData.status === 'pending', 'Replacement resets verification status to PENDING VERIFICATION');

    // -------------------------------------------------------------------------
    // TEST 8: Admin Verification & Rejection Workflow
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 8: Admin Document Verification & Rejection Flow ---');
    // 8a. Admin rejects Class 10th marksheet with remarks
    const rejectRes = await fetch(`${BASE_URL}/api/admin/documents/${successReplaceData.id}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'rejected',
        remarks: 'Scan is slightly blurred on the board roll number. Please re-upload.',
      }),
    });
    const rejectData = await rejectRes.json();
    assert(rejectRes.ok && rejectData.document.status === 'rejected', 'Admin rejects document with official remark');
    assert(rejectData.document.adminRemarks.includes('Scan is slightly blurred'), 'Rejection remarks recorded in document metadata');

    // 8b. Student re-uploads document to replace rejected document
    const reuploadRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentToken}` },
      body: JSON.stringify({
        applicationId: studentAppId,
        type: 'marksheet_10th',
        fileName: 'class_10th_hd_clear_scan.pdf',
        fileSize: '1.1 MB',
        fileSizeBytes: 1.1 * 1024 * 1024,
        fileData: validPdfBase64,
        mimeType: 'application/pdf',
      }),
    });
    const reuploadData = await reuploadRes.json();
    assert(reuploadRes.ok && reuploadData.status === 'pending', 'Re-uploaded document resets status to PENDING VERIFICATION');
    assert(reuploadData.adminRemarks === undefined, 'Admin remarks cleared on re-upload');
    assert(reuploadData.previousRemarks?.includes('Scan is slightly blurred'), 'Previous remarks preserved in audit history');

    // 8c. Admin officially verifies all 4 documents
    console.log('\n--- Admin verifies all 4 documents ---');
    const allDocsRes = await fetch(`${BASE_URL}/api/documents/${studentAppId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const allDocs = await allDocsRes.json();

    for (const doc of allDocs) {
      const verifyDocRes = await fetch(`${BASE_URL}/api/admin/documents/${doc.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ status: 'approved' }),
      });
      const verifyDocData = await verifyDocRes.json();
      assert(verifyDocRes.ok && verifyDocData.document.status === 'approved', `Document "${doc.title}" verified by admin -> VERIFIED`);
    }

    // 8d. Verify application transitions to documents_verified
    const finalAppRes = await fetch(`${BASE_URL}/api/applications/${studentAppId}`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const finalAppData = await finalAppRes.json();
    assert(finalAppData.status === 'documents_verified', 'Application state transitions to "documents_verified" after all 4 required documents are approved');

    console.log('\n========================================================================');
    console.log(`📊 TEST SUITE SUMMARY: ${passed} PASSED | ${failed} FAILED`);
    console.log('========================================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution fatal error:', err);
    process.exit(1);
  }
}

runTests();
