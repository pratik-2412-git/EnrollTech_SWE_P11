/**
 * IEM ADMISSION PORTAL — COMPONENT & ARCHITECTURE INSPECTOR
 * Run with: node scripts/inspect-components.mjs
 */

import fs from 'fs';
import path from 'path';

const SRC_DIR = path.resolve('src');
const COMPONENTS_DIR = path.join(SRC_DIR, 'components');

const COMPONENT_ROLES = {
  // Main Entry & Container
  'App.tsx': {
    category: 'Root Container & Router',
    role: 'Central state coordinator, authentication session listener, role-based view routing, and global modal state manager.',
  },
  // Screens / Views
  'AuthScreen.tsx': {
    category: 'Student & Admin Authentication',
    role: 'Unified portal entry handling OTP-based student registration/login and password-based Administrator login with quick switcher.',
  },
  'DashboardView.tsx': {
    category: 'Student Admission Dashboard',
    role: 'Real-time 5-stage admission lifecycle stepper (Registration, Form Entry, Verification, Merit Rank, Seat Allotment), directive action alerts, and download shortcuts.',
  },
  'ApplicationFormView.tsx': {
    category: 'Multi-Section Application Form',
    role: 'Step 1 of admissions: handles legal personal info, Class 10/12 marks auto-calculation, entrance exams (JEE/WBJEE/IEMJEE), 3 course preferences, and preferred campus venue.',
  },
  'DocumentUploadView.tsx': {
    category: 'Document Upload & Scrutiny Management',
    role: 'Step 2 of admissions: mandatory uploads (Class 10/12 marksheets, Govt ID, Photo), rejection/correction remark displays, and replacement file upload handlers.',
  },
  'FeePaymentView.tsx': {
    category: 'Fee Payment & Waiver Processing',
    role: 'Step 3 of admissions: institutional fee waiver authorization (₹0.00), payment receipt generation, and transaction reference issuance.',
  },
  'SubmitReviewView.tsx': {
    category: 'Review & Final Attestation',
    role: 'Step 4 of admissions: comprehensive read-only review of entered details, legal candidate undertaking, and irreversible formal submission to scrutiny desk.',
  },
  'AdminPortalView.tsx': {
    category: 'Admin Admissions Dean Console',
    role: 'Administrative hub for reviewing applicants, document-by-document approval/rejection remarks, formal application approval, merit ranking, and departmental seat allotment.',
  },
  'NotificationsView.tsx': {
    category: 'Candidate Notifications Stream',
    role: 'Student activity bulletin displaying application scrutiny updates, verification alerts, and institutional broadcasts.',
  },
  'SettingsView.tsx': {
    category: 'User Profile & Portal Settings',
    role: 'Displays candidate profile information, security details, and account preferences.',
  },
  // Navigation & Branding
  'Sidebar.tsx': {
    category: 'Navigation & Institutional Branding',
    role: 'Left desktop sidebar and mobile navigation drawer with admission status indicators and view switches.',
  },
  'IEMLogo.tsx': {
    category: 'Branding Asset',
    role: 'Official Institute of Engineering & Management (IEM) crest and emblem vector graphics.',
  },
  // Modals
  'AllotmentLetterModal.tsx': {
    category: 'Formal Allotment Letter Modal',
    role: 'Official institutional offer letter rendering allotted program, campus venue, Dean seal, and printable document format.',
  },
  'ReceiptModal.tsx': {
    category: 'Payment Receipt Modal',
    role: 'Printable transaction receipt displaying invoice number, ₹0.00 waiver authorization, and candidate info.',
  },
  'InvoiceModal.tsx': {
    category: 'Provisional Invoice Modal',
    role: 'Detailed itemized fee invoice showing academic fee heads, institutional subsidies, and net payable amount.',
  },
  'MeritListModal.tsx': {
    category: 'Institutional Merit Ranking Modal',
    role: 'Searchable rank table showing counseling ranks, candidate categories, and department allocations.',
  },
  'DocumentPreviewModal.tsx': {
    category: 'Document Inspection Modal',
    role: 'In-app previewer for uploaded marksheets and certificates with verification status badges.',
  },
  'DatabaseExplorer.tsx': {
    category: 'Database Diagnostic & Scrutiny Tool',
    role: 'Administrative table explorer inspecting raw database tables (profiles, applications, documents, payments, seat allocations, audit logs).',
  },
};

console.log('================================================================================');
console.log('            IEM ADMISSION SYSTEM — FRONTEND COMPONENT DIRECTORY                 ');
console.log('================================================================================\n');

// 1. Root & App
const rootFiles = ['App.tsx'];
console.log('--------------------------------------------------------------------------------');
console.log(' 1. ROOT & CORE ROUTING');
console.log('--------------------------------------------------------------------------------');
for (const file of rootFiles) {
  const meta = COMPONENT_ROLES[file] || { category: 'Core', role: 'Main module' };
  const stats = fs.statSync(path.join(SRC_DIR, file));
  console.log(`• [${file}] — ${(stats.size / 1024).toFixed(1)} KB`);
  console.log(`  Category : ${meta.category}`);
  console.log(`  Function : ${meta.role}\n`);
}

// 2. Components
const componentFiles = fs.readdirSync(COMPONENTS_DIR).filter(f => f.endsWith('.tsx'));
console.log('--------------------------------------------------------------------------------');
console.log(` 2. COMPONENTS (${componentFiles.length} Modular Components in src/components/)`);
console.log('--------------------------------------------------------------------------------');

const grouped = {};
for (const file of componentFiles) {
  const meta = COMPONENT_ROLES[file] || { category: 'General Component', role: 'Component module' };
  if (!grouped[meta.category]) grouped[meta.category] = [];
  grouped[meta.category].push({ file, ...meta });
}

for (const [category, items] of Object.entries(grouped)) {
  console.log(`\n▶ CATEGORY: ${category.toUpperCase()}`);
  for (const item of items) {
    const stats = fs.statSync(path.join(COMPONENTS_DIR, item.file));
    console.log(`  • ${item.file.padEnd(26)} (${(stats.size / 1024).toFixed(1)} KB)`);
    console.log(`    Role: ${item.role}`);
  }
}

// 3. Supporting Files
console.log('\n--------------------------------------------------------------------------------');
console.log(' 3. SUPPORTING ARCHITECTURE & SERVICES');
console.log('--------------------------------------------------------------------------------');
console.log('  • src/types.ts           — TypeScript data contracts (User, Application, Documents, Payments, Seat Allocations)');
console.log('  • src/services/supabase.ts — Supabase database client initialization & fallback handler');
console.log('  • server.ts              — Express backend API server (Authentication, Scrutiny, Allotment, DB JSON)');
console.log('================================================================================\n');
