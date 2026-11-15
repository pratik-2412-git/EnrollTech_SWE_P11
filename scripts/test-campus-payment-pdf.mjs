// Comprehensive test for:
// 1. Campus Allocation (Gurukul selection persistence, admin table display, filtering)
// 2. Payment Button After Document Re-upload (No duplicate payment, fee waiver status)
// 3. Application Form & Tax Invoice PDF Generation and Downloads

import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://127.0.0.1:3000';

async function runTests() {
  console.log('================================================================');
  console.log('RUNNING TESTS: CAMPUS ALLOCATION, PAYMENT AFTER RE-UPLOAD, PDFS');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  // Helper to register student using 2-step OTP
  async function registerStudent(name, email, phone = '9876543210') {
    const otpRes = await fetch(`${BASE_URL}/api/auth/student/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName: name }),
    });
    const otpData = await otpRes.json();
    if (!otpRes.ok) throw new Error(`send-otp failed: ${JSON.stringify(otpData)}`);
    const otpCode = otpData.debugOtp || otpData.otp;

    const regRes = await fetch(`${BASE_URL}/api/auth/student/verify-otp-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: otpCode, phone }),
    });
    const regData = await regRes.json();
    if (!regRes.ok) throw new Error(`verify-otp-register failed: ${JSON.stringify(regData)}`);
    return regData;
  }

  // 1. REGISTER A NEW STUDENT SPECIFYING GURUKUL CAMPUS
  console.log('--- TEST 1: Register Student & Select Gurukul Campus ---');
  const timestamp = Date.now();
  const testEmail = `student.gurukul.${timestamp}@iemtest.edu`;
  const regData = await registerStudent('Aritra Sen (Gurukul Applicant)', testEmail);
  
  assert(Boolean(regData.token), 'Student registered successfully via 2-step OTP');
  const studentToken = regData.token;
  const appId = regData.application?.id;
  assert(Boolean(appId), `Application ID generated: ${appId}`);

  // Draft save with Gurukul Campus preference
  const draftRes = await fetch(`${BASE_URL}/api/applications/${appId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${studentToken}`,
    },
    body: JSON.stringify({
      personal: {
        fullName: 'Aritra Sen (Gurukul Applicant)',
        email: testEmail,
        phone: '9876543210',
        dob: '2007-04-15',
        gender: 'Male',
        category: 'General',
      },
      academic: {
        percentageCgpa: '95.2',
        stream: 'Science (PCM)',
        previousInstitution: 'South Point High School',
      },
      course: {
        primaryCourse: 'CSE',
        secondaryCourse: 'IT',
        preference3: 'AIML',
        campusPreference: 'IEM Kolkata - Gurukul Campus',
      },
      campusPreference: 'IEM Kolkata - Gurukul Campus',
    }),
  });
  const draftData = await draftRes.json();
  assert(draftRes.ok, 'Application draft saved with Gurukul Campus');

  // Verify DB state for campus_preference
  const dbPath = path.join(process.cwd(), 'data', 'iem_admission.json');
  const dbRaw = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const storedApp = dbRaw.applications.find(a => a.id === appId || a.application_number === appId);
  assert(
    storedApp && storedApp.campus_preference === 'IEM Kolkata - Gurukul Campus',
    `Database stored exact campus_preference: '${storedApp?.campus_preference}'`
  );

  // Verify GET /api/auth/me returns campusPreference
  const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { 'Authorization': `Bearer ${studentToken}` },
  });
  const meData = await meRes.json();
  assert(
    meData.application?.course?.campusPreference === 'IEM Kolkata - Gurukul Campus' ||
    meData.application?.campusPreference === 'IEM Kolkata - Gurukul Campus',
    `Frontend API returns selected campus: '${meData.application?.course?.campusPreference || meData.application?.campusPreference}'`
  );

  // 2. VERIFY ADMIN VIEW & CAMPUS FILTERING
  console.log('\n--- TEST 2: Admin Dashboard Campus Display & Filtering ---');
  // Admin login with correct password admin123
  const adminLoginRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@iem.edu.in',
      password: 'admin123',
    }),
  });
  const adminData = await adminLoginRes.json();
  assert(adminLoginRes.ok && adminData.token, 'Admin logged in successfully');
  const adminToken = adminData.token;

  // Fetch all applicants as admin
  const allApplicantsRes = await fetch(`${BASE_URL}/api/admin/applicants`, {
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  const allApplicants = await allApplicantsRes.json();
  const foundApplicant = allApplicants.find(a => a.id === appId || a.applicationNumber === appId);
  assert(
    foundApplicant && foundApplicant.campusPreference === 'IEM Kolkata - Gurukul Campus',
    `Admin applicants list shows candidate's selected campus as '${foundApplicant?.campusPreference}'`
  );

  // Filter by Gurukul Campus
  const gurukulFilterRes = await fetch(`${BASE_URL}/api/admin/applicants?campus=IEM%20Kolkata%20-%20Gurukul%20Campus`, {
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  const gurukulList = await gurukulFilterRes.json();
  const inGurukulList = gurukulList.some(a => a.id === appId || a.applicationNumber === appId);
  assert(inGurukulList, 'Gurukul filter successfully returned the Gurukul applicant');

  // Filter by Salt Lake Campus
  const saltLakeFilterRes = await fetch(`${BASE_URL}/api/admin/applicants?campus=IEM%20Kolkata%20Main%20Campus%20(Salt%20Lake)`, {
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  const saltLakeList = await saltLakeFilterRes.json();
  const inSaltLakeList = saltLakeList.some(a => a.id === appId || a.applicationNumber === appId);
  assert(!inSaltLakeList, 'Salt Lake filter correctly EXCLUDED the Gurukul applicant');

  // 3. UPLOAD DOCUMENTS, PAY FEES & TEST DOCUMENT RE-UPLOAD
  console.log('\n--- TEST 3: Document Upload, Fee Payment & Re-upload Protection ---');
  // Upload mandatory documents
  const dummyDoc = Buffer.from('%PDF-1.4 dummy marksheet content').toString('base64');
  const dummyPhoto = Buffer.from('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=').toString('base64');

  const uploadRes1 = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({
      applicationId: appId,
      type: 'marksheet_10th',
      title: 'Class 10th Marksheet',
      fileName: 'class10.pdf',
      fileData: `data:application/pdf;base64,${dummyDoc}`,
      fileSizeBytes: 15000,
    }),
  });
  const doc1 = await uploadRes1.json();
  assert(uploadRes1.ok, 'Class 10 marksheet uploaded');

  const uploadRes2 = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({
      applicationId: appId,
      type: 'marksheet_12th',
      title: 'Class 12th Marksheet',
      fileName: 'class12.pdf',
      fileData: `data:application/pdf;base64,${dummyDoc}`,
      fileSizeBytes: 18000,
    }),
  });
  assert(uploadRes2.ok, 'Class 12 marksheet uploaded');

  const uploadRes3 = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({
      applicationId: appId,
      type: 'id_proof',
      title: 'Aadhaar Card',
      fileName: 'aadhaar.pdf',
      fileData: `data:application/pdf;base64,${dummyDoc}`,
      fileSizeBytes: 12000,
    }),
  });
  assert(uploadRes3.ok, 'ID Proof uploaded');

  const uploadRes4 = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({
      applicationId: appId,
      type: 'photo',
      title: 'Passport Photo',
      fileName: 'photo.jpg',
      fileData: dummyPhoto,
      fileSizeBytes: 5000,
    }),
  });
  assert(uploadRes4.ok, 'Passport Photo uploaded');

  // Candidate pays application fee (₹0.00 waiver)
  const payRes1 = await fetch(`${BASE_URL}/api/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({ applicationId: appId }),
  });
  const payData1 = await payRes1.json();
  assert(payRes1.ok && payData1.payment?.status === 'paid', 'Initial fee payment processed (₹0.00 waiver)');
  const originalTxn = payData1.payment?.transactionId;

  // Admin marks Class 10 marksheet as correction required
  const targetDocId = doc1.document?.id || doc1.id;
  const rejectDocRes = await fetch(`${BASE_URL}/api/admin/documents/${targetDocId}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({
      status: 'correction_required',
      remarks: 'Please re-upload clear marksheet with visible board seal.',
    }),
  });
  assert(rejectDocRes.ok, 'Admin flagged document for correction');

  // Candidate re-uploads corrected document
  const reuploadRes = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({
      applicationId: appId,
      type: 'marksheet_10th',
      title: 'Class 10th Marksheet (Corrected)',
      fileName: 'class10_corrected.pdf',
      fileData: `data:application/pdf;base64,${dummyDoc}`,
      fileSizeBytes: 16000,
    }),
  });
  assert(reuploadRes.ok, 'Candidate re-uploaded corrected document');

  // Attempting to pay fee again MUST NOT create a new payment or duplicate fee requirement
  const payRes2 = await fetch(`${BASE_URL}/api/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({ applicationId: appId }),
  });
  const payData2 = await payRes2.json();
  assert(
    payRes2.ok && payData2.payment?.transactionId === originalTxn,
    `Duplicate payment prevented; returned existing confirmed payment (${originalTxn})`
  );

  // Check payments table has exactly 1 payment record for this application
  const checkDb = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const appPayments = checkDb.payments.filter(p => p.application_id === storedApp.id || p.application_id === storedApp.application_number);
  assert(appPayments.length === 1, `Exactly 1 payment record exists in database (No duplicate created)`);

  // Submit complete application
  const submitRes = await fetch(`${BASE_URL}/api/applications/${appId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentToken}` },
    body: JSON.stringify({ agreed: true }),
  });
  assert(submitRes.ok, 'Application submitted successfully to admissions committee');

  // 4. TEST APPLICATION FORM PDF GENERATION & DOWNLOAD
  console.log('\n--- TEST 4: Generate & Download Application Form PDF ---');
  // Download Form PDF as candidate
  const formPdfRes = await fetch(`${BASE_URL}/api/applications/${appId}/form-pdf`, {
    headers: { 'Authorization': `Bearer ${studentToken}` },
  });
  assert(formPdfRes.ok, `Form PDF endpoint returned HTTP 200`);
  assert(formPdfRes.headers.get('content-type') === 'application/pdf', `Content-Type is application/pdf`);
  const formPdfBytes = Buffer.from(await formPdfRes.arrayBuffer());
  const formPdfHeader = formPdfBytes.subarray(0, 8).toString('utf8');
  assert(formPdfHeader.startsWith('%PDF-1.'), `Valid PDF binary header (%PDF-1.4): ${formPdfHeader}`);
  
  // Verify PDF contains candidate info and selected campus
  const formPdfText = formPdfBytes.toString('latin1');
  assert(formPdfText.includes('Aritra Sen') || formPdfText.includes('South Point'), 'Application Form PDF includes candidate details');
  assert(formPdfText.includes('Gurukul'), 'Application Form PDF includes selected Gurukul campus');

  // Also verify query parameter token authentication works for browser <a> tags
  const formPdfQueryRes = await fetch(`${BASE_URL}/api/applications/${appId}/form-pdf?token=${encodeURIComponent(studentToken)}`);
  assert(formPdfQueryRes.ok, 'Form PDF successfully accessible via URL query token (?token=...)');

  // 5. TEST TAX INVOICE PDF GENERATION & DOWNLOAD
  console.log('\n--- TEST 5: Generate & Download Tax Invoice PDF ---');
  const invoicePdfRes = await fetch(`${BASE_URL}/api/payments/${appId}/invoice-pdf`, {
    headers: { 'Authorization': `Bearer ${studentToken}` },
  });
  assert(invoicePdfRes.ok, `Tax Invoice PDF endpoint returned HTTP 200`);
  assert(invoicePdfRes.headers.get('content-type') === 'application/pdf', `Content-Type is application/pdf`);
  const invoicePdfBytes = Buffer.from(await invoicePdfRes.arrayBuffer());
  const invoicePdfHeader = invoicePdfBytes.subarray(0, 8).toString('utf8');
  assert(invoicePdfHeader.startsWith('%PDF-1.'), `Valid PDF binary header (%PDF-1.4): ${invoicePdfHeader}`);

  const invoicePdfText = invoicePdfBytes.toString('latin1');
  assert(invoicePdfText.includes('TAX INVOICE'), 'Tax Invoice PDF contains TAX INVOICE title');
  assert(invoicePdfText.includes('Aritra Sen'), 'Tax Invoice PDF contains candidate name');
  assert(invoicePdfText.includes('0.00'), 'Tax Invoice PDF specifies ₹0.00 waiver amount');

  // Query parameter token access for invoice download
  const invoiceQueryRes = await fetch(`${BASE_URL}/api/payments/${appId}/invoice-pdf?token=${encodeURIComponent(studentToken)}`);
  assert(invoiceQueryRes.ok, 'Tax Invoice PDF successfully accessible via URL query token (?token=...)');

  // 6. SECURITY & AUTHORIZATION VERIFICATION
  console.log('\n--- TEST 6: Security, Ownership & Unconfirmed Invoices ---');
  // Another student cannot download this candidate's PDF
  const otherData = await registerStudent('Other Student', `other.${timestamp}@iemtest.edu`, '9123456780');
  const otherToken = otherData.token;

  const unauthorizedFormRes = await fetch(`${BASE_URL}/api/applications/${appId}/form-pdf`, {
    headers: { 'Authorization': `Bearer ${otherToken}` },
  });
  assert(unauthorizedFormRes.status === 403, `Unauthorized user blocked from downloading other applicant's form (HTTP 403)`);

  const unauthorizedInvoiceRes = await fetch(`${BASE_URL}/api/payments/${appId}/invoice-pdf`, {
    headers: { 'Authorization': `Bearer ${otherToken}` },
  });
  assert(unauthorizedInvoiceRes.status === 403, `Unauthorized user blocked from downloading other applicant's invoice (HTTP 403)`);

  // Unconfirmed payment application cannot generate invoice
  const unconfirmedInvoiceRes = await fetch(`${BASE_URL}/api/payments/${otherData.application?.id}/invoice-pdf`, {
    headers: { 'Authorization': `Bearer ${otherToken}` },
  });
  assert(unconfirmedInvoiceRes.status === 400, `Unpaid application blocked from downloading invoice (HTTP 400 Bad Request)`);

  // Admin CAN download both files
  const adminFormRes = await fetch(`${BASE_URL}/api/applications/${appId}/form-pdf`, {
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  assert(adminFormRes.ok, 'Admin can download candidate Application Form PDF');

  const adminInvoiceRes = await fetch(`${BASE_URL}/api/payments/${appId}/invoice-pdf`, {
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  assert(adminInvoiceRes.ok, 'Admin can download candidate Tax Invoice PDF');

  // SUMMARY
  console.log('\n================================================================');
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
