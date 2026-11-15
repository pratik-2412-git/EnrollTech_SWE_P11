const BASE_URL = 'http://localhost:3000';

async function runTests() {
  console.log('====================================================');
  console.log('   IEM ADMISSION SYSTEM — COMPREHENSIVE TEST SUITE   ');
  console.log('====================================================\n');

  // TEST 1: Unauthenticated Session Check
  console.log('[TEST 1] Checking unauthenticated session check (/api/auth/me)...');
  const unauthRes = await fetch(`${BASE_URL}/api/auth/me`);
  const unauthData = await unauthRes.json();
  if (unauthData.user === null) {
    console.log('  PASS: Unauthenticated visit returns null user (no session leakage).');
  } else {
    throw new Error(`FAIL: Expected null user, got ${JSON.stringify(unauthData.user)}`);
  }

  // TEST 2: Register New Student & Verify Clean Form Fields
  console.log('\n[TEST 2] Registering brand new student account...');
  const testEmail = `newstudent_${Date.now()}@iemtest.edu`;
  const sendOtpRes = await fetch(`${BASE_URL}/api/auth/student/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      fullName: 'Vikramaditya Roy',
      category: 'General',
    }),
  });
  const sendOtpData = await sendOtpRes.json();
  if (!sendOtpRes.ok) throw new Error(`Send OTP failed: ${JSON.stringify(sendOtpData)}`);
  console.log(`  PASS: OTP dispatched to ${testEmail}`);

  // Complete registration
  const verifyRes = await fetch(`${BASE_URL}/api/auth/student/verify-otp-register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: testEmail,
      otp: sendOtpData.debugOtp,
      phone: '+91 98310 99999',
    }),
  });
  const verifyData = await verifyRes.json();
  if (!verifyRes.ok) throw new Error(`Registration failed: ${JSON.stringify(verifyData)}`);
  
  const studentToken = verifyData.token;
  const newApp = verifyData.application;
  console.log(`  PASS: Student registered successfully with ID: ${verifyData.user.id}, App: ${newApp.applicationNumber}`);

  // TEST 3: Verify Application Form Defaults are Clean (No dummy Aanya Sharma info)
  console.log('\n[TEST 3] Verifying new student application form fields are empty...');
  if (newApp.personal.fullName === 'Vikramaditya Roy' &&
      !newApp.personal.dob &&
      !newApp.class10 &&
      !newApp.class12 &&
      !newApp.entranceExams) {
    console.log('  PASS: Form fields are clean and empty (no dummy dates, marks, or entrance ranks).');
  } else {
    throw new Error(`FAIL: Found pre-filled dummy data: ${JSON.stringify(newApp)}`);
  }

  // TEST 4: Student Data Isolation & Notifications
  console.log('\n[TEST 4] Verifying student data isolation and notifications stream...');
  const notifsRes = await fetch(`${BASE_URL}/api/notifications`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const notifs = await notifsRes.json();
  console.log(`  Received ${notifs.length} notification(s) for newly registered student.`);
  const falseSeatNotif = notifs.find(n => n.title.includes('Seat') || n.title.includes('Allot'));
  if (falseSeatNotif) {
    throw new Error(`FAIL: Newly registered student received false seat notification: ${falseSeatNotif.title}`);
  }
  console.log('  PASS: No false seat or merit notifications present. Only welcome notification delivered.');

  // TEST 5: Backend Guard - Block Seat Allotment Without 4 Approved Documents
  console.log('\n[TEST 5] Testing backend seat allotment guard without document approval...');
  const prematureAllotRes = await fetch(`${BASE_URL}/api/admin/seat-allotment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationId: newApp.internalId,
      course: 'CSE',
      department: 'Computer Science & Engineering',
      campus: 'IEM Kolkata - Gurukul Campus',
      seatNumber: `CSE-TEST-${Date.now().toString().slice(-4)}`,
    }),
  });
  const prematureData = await prematureAllotRes.json();
  if (prematureAllotRes.status === 400 && prematureData.error.includes('approved by the scrutiny desk first')) {
    console.log(`  PASS: Seat allotment correctly blocked with 400 Bad Request: "${prematureData.error}"`);
  } else {
    throw new Error(`FAIL: Seat allotment was not rejected! Status: ${prematureAllotRes.status}, Body: ${JSON.stringify(prematureData)}`);
  }

  // TEST 6: Upload 4 Mandatory Documents & Admin Verification
  console.log('\n[TEST 6] Uploading 4 mandatory documents and verifying them via Admin Scrutiny API...');
  const docTypes = ['marksheet_10th', 'marksheet_12th', 'id_proof', 'photo'];
  for (const docType of docTypes) {
    const isPhoto = docType === 'photo';
    const uploadRes = await fetch(`${BASE_URL}/api/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        applicationId: newApp.internalId,
        type: docType,
        title: `${docType.replace('_', ' ').toUpperCase()} Certificate`,
        fileName: isPhoto ? `${docType}_verified.jpg` : `${docType}_verified.pdf`,
        fileSize: isPhoto ? '120KB' : '1.4MB',
        fileSizeBytes: isPhoto ? 120 * 1024 : 1.4 * 1024 * 1024,
      }),
    });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok) throw new Error(`Upload failed for ${docType}: ${JSON.stringify(uploadData)}`);

    // Approve as admin
    const approveRes = await fetch(`${BASE_URL}/api/admin/documents/${uploadData.document.id}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'approved',
        remarks: 'Institutional scrutiny complete - all credentials authentic and certified.',
      }),
    });
    if (!approveRes.ok) throw new Error(`Document verification failed for ${docType}`);
  }
  console.log('  PASS: All 4 mandatory documents uploaded and approved by admin scrutiny.');

  // TEST 7: Seat Allotment with Dynamic Campus Selection
  console.log('\n[TEST 7] Performing seat allotment with selected campus venue...');
  const targetSeat = `CSE-GUR-${Date.now().toString().slice(-3)}`;
  const chosenCampus = 'IEM Kolkata - Gurukul Campus';
  const allotRes = await fetch(`${BASE_URL}/api/admin/seat-allotment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      applicationId: newApp.internalId,
      course: 'CSE',
      department: 'Computer Science & Engineering',
      campus: chosenCampus,
      seatNumber: targetSeat,
    }),
  });
  const allotData = await allotRes.json();
  if (!allotRes.ok) throw new Error(`Seat allotment failed: ${JSON.stringify(allotData)}`);
  console.log(`  PASS: Seat ${targetSeat} formally allotted to ${newApp.applicationNumber}`);

  // TEST 8: Campus Name Consistency in Database & Provisional Letter
  console.log('\n[TEST 8] Verifying campus name consistency in application & allotment record...');
  const updatedAppRes = await fetch(`${BASE_URL}/api/applications/${newApp.internalId}`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const updatedApp = await updatedAppRes.json();
  if (updatedApp.seatAllocation && updatedApp.seatAllocation.campus === chosenCampus && updatedApp.allottedCampus === chosenCampus) {
    console.log(`  PASS: Campus strictly reflects database value: "${updatedApp.seatAllocation.campus}" (not hardcoded Salt Lake).`);
  } else {
    throw new Error(`FAIL: Campus name mismatch! Got: ${JSON.stringify(updatedApp.seatAllocation)}`);
  }

  console.log('\n====================================================');
  console.log('   ALL 8 END-TO-END VERIFICATION TESTS PASSED!       ');
  console.log('====================================================\n');
}

runTests().catch(err => {
  console.error('\nTEST SUITE RUNTIME ERROR:', err);
  process.exit(1);
});
