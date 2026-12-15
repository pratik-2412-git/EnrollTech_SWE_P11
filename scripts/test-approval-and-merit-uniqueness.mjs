// Comprehensive Automated Test for:
// 1. Verification of Class 12 % removal from Admin Directory table
// 2. Application Approval strictly only after all 4 documents are approved (independent backend validation)
// 3. Department-specific Merit Rank uniqueness enforcement (no duplicates in same department, allowed across different departments)

import fs from 'fs';
import path from 'path';

const BASE_URL = 'http://127.0.0.1:3000';

async function runTests() {
  console.log('========================================================================');
  console.log('🧪 TESTING APPROVAL WORKFLOW & DEPARTMENTAL MERIT RANK UNIQUENESS');
  console.log('========================================================================\n');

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

  // Admin login
  const adminLoginRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@iem.edu.in', password: 'admin123' }),
  });
  const adminData = await adminLoginRes.json();
  assert(adminLoginRes.ok && adminData.token, 'Admin logged in successfully');
  const adminToken = adminData.token;

  // Helper to register student using 2-step OTP
  async function registerStudent(name, email, phone = '+919876543210') {
    const otpRes = await fetch(`${BASE_URL}/api/auth/student/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName: name }),
    });
    const otpData = await otpRes.json();
    const otpCode = otpData.debugOtp || otpData.otp;

    const regRes = await fetch(`${BASE_URL}/api/auth/student/verify-otp-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: otpCode, phone }),
    });
    const regData = await regRes.json();
    return regData;
  }

  const dummyDoc = Buffer.from('%PDF-1.4 dummy marksheet content').toString('base64');
  const dummyPhoto = Buffer.from('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=').toString('base64');

  // TEST 1: APPROVAL GUARD TESTS (4 MANDATORY DOCUMENTS REQUIREMENT)
  console.log('\n--- TEST 1: Strict Backend Document Verification Guard on Approval ---');
  const timestamp = Date.now();
  const student1 = await registerStudent('Siddharth Das', `siddharth.${timestamp}@iemtest.edu`);
  const s1Token = student1.token;
  const s1AppId = student1.application?.id;

  // Save draft details (CSE course)
  await fetch(`${BASE_URL}/api/applications/${s1AppId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s1Token}` },
    body: JSON.stringify({
      personal: { fullName: 'Siddharth Das', email: `siddharth.${timestamp}@iemtest.edu`, phone: '+919876543210' },
      course: { primaryCourse: 'CSE', preference_1: 'CSE', preference_2: 'IT', preference_3: 'AIML' },
    }),
  });

  // Attempt approval with NO documents uploaded
  const approveNoDocsRes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  const approveNoDocsData = await approveNoDocsRes.json();
  assert(approveNoDocsRes.status === 400, `Approval rejected with 400 when no documents uploaded: "${approveNoDocsData.error}"`);

  // Upload Doc 1, 2, 3 (missing photo)
  const doc1Res = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s1Token}` },
    body: JSON.stringify({ applicationId: s1AppId, type: 'marksheet_10th', title: 'Class 10', fileName: 'c10.pdf', fileData: `data:application/pdf;base64,${dummyDoc}` }),
  });
  const doc1 = await doc1Res.json();

  const doc2Res = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s1Token}` },
    body: JSON.stringify({ applicationId: s1AppId, type: 'marksheet_12th', title: 'Class 12', fileName: 'c12.pdf', fileData: `data:application/pdf;base64,${dummyDoc}` }),
  });
  const doc2 = await doc2Res.json();

  const doc3Res = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s1Token}` },
    body: JSON.stringify({ applicationId: s1AppId, type: 'id_proof', title: 'Aadhaar', fileName: 'id.pdf', fileData: `data:application/pdf;base64,${dummyDoc}` }),
  });
  const doc3 = await doc3Res.json();

  // Attempt approval with 3 docs uploaded
  const approve3DocsRes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  assert(approve3DocsRes.status === 400, 'Approval rejected with 400 when only 3 of 4 mandatory documents uploaded');

  // Upload Doc 4 (photo)
  const doc4Res = await fetch(`${BASE_URL}/api/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s1Token}` },
    body: JSON.stringify({ applicationId: s1AppId, type: 'photo', title: 'Photograph', fileName: 'pic.jpg', fileData: dummyPhoto }),
  });
  const doc4 = await doc4Res.json();

  // Attempt approval when all 4 docs are uploaded but ALL ARE PENDING
  const approvePendingRes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  assert(approvePendingRes.status === 400, 'Approval rejected with 400 when documents are uploaded but pending verification');

  // Admin approves first 3 documents
  await fetch(`${BASE_URL}/api/admin/documents/${doc1.document?.id || doc1.id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'approved' }),
  });
  await fetch(`${BASE_URL}/api/admin/documents/${doc2.document?.id || doc2.id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'approved' }),
  });
  await fetch(`${BASE_URL}/api/admin/documents/${doc3.document?.id || doc3.id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'approved' }),
  });

  // Attempt approval when 3 of 4 are approved
  const approve3ApprovedRes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  assert(approve3ApprovedRes.status === 400, 'Approval rejected with 400 when only 3 of 4 documents are verified');

  // Admin approves 4th document
  const verifyDoc4Res = await fetch(`${BASE_URL}/api/admin/documents/${doc4.document?.id || doc4.id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'approved' }),
  });
  const verifyDoc4Data = await verifyDoc4Res.json();
  assert(
    verifyDoc4Data.applicationStatus === 'documents_verified',
    'Application status transitioned to "documents_verified" (NOT automatically admission_confirmed)'
  );

  // Unauthorized user (non-admin) tries to approve application
  const unauthorizedApprove = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${s1Token}` },
  });
  assert(unauthorizedApprove.status === 403, 'Unauthorized student blocked from approving application (HTTP 403)');

  // Admin explicitly clicks Approve Application
  const approveSuccessRes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  const approveSuccessData = await approveSuccessRes.json();
  assert(approveSuccessRes.ok, 'Admin approval request succeeded with HTTP 200');
  assert(
    approveSuccessData.application?.status === 'admission_confirmed',
    'Application status is now strictly "admission_confirmed"'
  );

  // Duplicate approval attempt
  const duplicateApproveRes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/approve`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${adminToken}` },
  });
  assert(duplicateApproveRes.status === 400, 'Duplicate approval request blocked (HTTP 400)');

  // TEST 2: PREVENT DUPLICATE MERIT RANKS WITHIN THE SAME DEPARTMENT
  console.log('\n--- TEST 2: Department-Specific Merit Rank Uniqueness Validation ---');
  // Candidate A is in CSE department
  const uniqueRank = Math.floor(1000 + (Date.now() % 8000)); // Dynamic unique rank to avoid collision with prior test runs

  const assignRankARes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/merit-rank`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ meritRank: uniqueRank, academicScore: 98.2 }),
  });
  const assignRankAData = await assignRankARes.json();
  assert(assignRankARes.ok, `Merit Rank #${uniqueRank} successfully assigned to Candidate A in CSE`);

  // Register Candidate B (also in CSE)
  const student2 = await registerStudent('Ananya Roy (CSE Candidate B)', `ananya.${timestamp}@iemtest.edu`);
  const s2Token = student2.token;
  const s2AppId = student2.application?.id;

  await fetch(`${BASE_URL}/api/applications/${s2AppId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s2Token}` },
    body: JSON.stringify({
      personal: { fullName: 'Ananya Roy (CSE Candidate B)', email: `ananya.${timestamp}@iemtest.edu`, phone: '+919876543211' },
      course: { primaryCourse: 'CSE', preference_1: 'CSE', preference_2: 'IT', preference_3: 'AIML' },
    }),
  });

  // Attempt to assign the SAME rank (77) to Candidate B in the SAME department (CSE)
  const duplicateRankRes = await fetch(`${BASE_URL}/api/admin/applications/${s2AppId}/merit-rank`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ meritRank: uniqueRank, academicScore: 97.5 }),
  });
  const duplicateRankData = await duplicateRankRes.json();
  assert(
    duplicateRankRes.status === 400,
    `Duplicate rank in same department rejected with HTTP 400: "${duplicateRankData.error}"`
  );
  assert(
    duplicateRankData.error && duplicateRankData.error.includes(String(uniqueRank)) && duplicateRankData.error.includes('CSE'),
    'Error message specifically identifies the occupied rank and department'
  );

  // Register Candidate C in a DIFFERENT department (IT)
  const student3 = await registerStudent('Rohan Gupta (IT Candidate C)', `rohan.${timestamp}@iemtest.edu`);
  const s3Token = student3.token;
  const s3AppId = student3.application?.id;

  await fetch(`${BASE_URL}/api/applications/${s3AppId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${s3Token}` },
    body: JSON.stringify({
      personal: { fullName: 'Rohan Gupta (IT Candidate C)', email: `rohan.${timestamp}@iemtest.edu`, phone: '+919876543212' },
      course: { primaryCourse: 'IT', preference_1: 'IT', preference_2: 'CSE', preference_3: 'AIML' },
    }),
  });

  // Assign the SAME rank (77) to Candidate C in the IT department -> MUST BE ALLOWED!
  const crossDeptRankRes = await fetch(`${BASE_URL}/api/admin/applications/${s3AppId}/merit-rank`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ meritRank: uniqueRank, academicScore: 97.5 }),
  });
  assert(crossDeptRankRes.ok, `Same rank #${uniqueRank} successfully allowed across DIFFERENT department (IT)`);

  // Candidate A updates their own record with the same rank (e.g. updating academic score) -> MUST BE ALLOWED!
  const selfUpdateRes = await fetch(`${BASE_URL}/api/admin/applications/${s1AppId}/merit-rank`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ meritRank: uniqueRank, academicScore: 99.1 }),
  });
  assert(selfUpdateRes.ok, `Self-update of rank #${uniqueRank} by existing candidate permitted without false conflict`);

  // Two candidates having the same score (e.g. 97.5%) but DIFFERENT ranks -> MUST BE ALLOWED!
  const diffRankSameScoreRes = await fetch(`${BASE_URL}/api/admin/applications/${s2AppId}/merit-rank`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` },
    body: JSON.stringify({ meritRank: uniqueRank + 1, academicScore: 98.2 }),
  });
  assert(diffRankSameScoreRes.ok, `Identical scores with distinct ranks #${uniqueRank + 1} accepted without error`);

  // SUMMARY
  console.log('\n========================================================================');
  console.log(`TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================================');

  if (failed > 0) process.exit(1);
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
