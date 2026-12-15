# IEM Admission System — Autonomous Digital Admissions & Scrutiny Portal

<div align="center">

![IEM Kolkata Logo](https://lh3.googleusercontent.com/aida-public/AB6AXuBXCqal3brEWgJu24gqxVle37bNvDpDuIEUfEZYRV4FYs0dlpkmH3uKTfEK_PlG4dNcEfNkaX8MIB67bI_XdC5zL-r9GzELtdc6D1Tu2KsOigW4GrmF83xJuIOh_EN8EKIdAW7SafuRgN3Wg8JKTDoY00y3m-yWnGfZ4UJUGVGtFxBFmzGTs3B78JMmO4Wtim7XT74_Mo0DCA_iL_EiZHuePIbRFxiaQBNn_YV5RhM_otmGQmotXyKxsyIYqTPZCv-J_A)

### Department of Computer Science | Institute of Engineering & Management, Kolkata
**Course:** Software Engineering and Project Management (`PCC-CS504`) | **Semester:** V  
**Lab Assignment:** LAB 4 — System Modeling (UML/DFD) & UI Prototyping  
**Team / Group No.:** P11 | **Team Name:** EnrollTech  
**Submission Date:** 17/08/2026

---

### Team Members & Roles

| Roll No. | Member Name | Project Role | Primary Responsibility |
| :---: | :--- | :--- | :--- |
| **77** | **Pratik Sen** | **Full-Stack Lead / Team Lead** | System Architecture, Full-Stack Integration, State Machine Engine |
| **71** | **Anik Kumar Sahu** | **Frontend Developer** | React UI Views, Form Validation, Static Design Consistency |
| **76** | **Shreyam Hazra** | **Backend & Database Developer** | REST APIs, Supabase PostgreSQL Schema, Audit Logs & Local DB |
| **81** | **Vardan Prasad** | **QA & Documentation Lead** | UML Modeling, Test Automation Suites, SRS & Verification |

</div>

## Live deployed URL in render
https://enrolltech-swe-p11.onrender.com/

---

## Table of Contents
1. [Project Overview & Problem Statement](#1-project-overview--problem-statement)
2. [High-Level Design (HLD) & System Architecture](#2-high-level-design-hld--system-architecture)
3. [Software Requirements Specification (SRS)](#3-software-requirements-specification-srs)
   - [3.1 Introduction](#31-introduction)
   - [3.2 Overall System Description](#32-overall-system-description)
   - [3.3 Functional Requirements (FR)](#33-functional-requirements-fr)
   - [3.4 Non-Functional Requirements (NFR)](#34-non-functional-requirements-nfr)
   - [3.5 State Machine & Admission Lifecycle](#35-state-machine--admission-lifecycle)
4. [UML & Structural System Modeling](#4-uml--structural-system-modeling)
   - [4.1 UML Class Diagram](#41-uml-class-diagram)
   - [4.2 Use Case Diagram](#42-use-case-diagram)
   - [4.3 Data Flow Diagrams (DFD)](#43-data-flow-diagrams-dfd)
     - [4.3.1 DFD Level-0 (Context Diagram)](#431-dfd-level-0-context-diagram)
     - [4.3.2 DFD Level-1 (Decomposition Diagram)](#432-dfd-level-1-decomposition-diagram)
   - [4.4 Activity Diagram](#44-activity-diagram)
   - [4.5 Sequence Diagram](#45-sequence-diagram)
5. [Repository Directory & File Layout](#5-repository-directory--file-layout)
6. [Tech Stack & Architecture Decisions](#6-tech-stack--architecture-decisions)
7. [Installation, Setup & Execution](#7-installation-setup--execution)
8. [Automated Verification & Test Suite](#8-automated-verification--test-suite)

---

## 1. Project Overview & Problem Statement

### 1.1 Problem Statement
Traditional collegiate admission pipelines in engineering institutes suffer from severe operational bottlenecks:
- **Physical Queues & Manual Verification:** Long paper verification cycles that delay counseling and offer rollouts.
- **Data Desynchronization & Premature Confirmations:** Systems inadvertently marking unverified applicants as admitted before credential inspection.
- **Opaque Seat Allocation:** Manual department assignments that violate student preferences or double-allocate seats.
- **Inflexible Campus Assignment:** Hardcoded campus venue letters that fail to honor student preferences.

### 1.2 The EnrollTech Solution
The **IEM Admission System** is an end-to-end cloud-native admission lifecycle and scrutiny management platform. It models two distinct role-based interfaces:
1. **Candidate Portal:** Self-service registration with email OTP verification, multi-stage application entry (Class 10/12 marks auto-calculated, JEE/WBJEE/IEMJEE scores, 3 ordered course preferences, and preferred campus venue), mandatory document upload desk with instant file validation, institutional fee waiver application, final attestation, and a live 5-stage admission lifecycle dashboard.
2. **Admissions Dean Console (Admin):** Administrative scrutiny console for document-by-document inspection with granular correction remarks, formal application approval, institutional merit ranking, and departmental seat allotment strictly constrained to candidate preferences.

---

## 2. High-Level Design (HLD) & System Architecture

The IEM Admission System is structured around a classic **Three-Tier Architecture**, strictly organized into three primary layers: **Client Layer**, **Application Layer**, and **Data Layer**.

```mermaid
graph TD
    %% Client Layer
    subgraph ClientLayer ["Client Layer"]
        CP["Candidate Portal (React SPA)"]
        AP["Admin Portal (Dean Dashboard)"]
    end

    %% Application Layer
    subgraph ApplicationLayer ["Application Layer"]
        API["API Gateway & Security Middleware"]
        AUTH["Auth & OTP Service"]
        APP["Application Engine"]
        DOC["Document Verification Service"]
        MERIT["Departmental Merit Rank Service"]
        SEAT["Seat Allocation Engine"]
        PDF["Binary PDF Generation Service"]
    end

    %% Data Layer
    subgraph DataLayer ["Data Layer"]
        DB[("PostgreSQL Database / Supabase")]
        FILES[("Secure Document File Vault")]
    end

    %% External Services
    EXT["Notification Gateway (Email & SMS)"]

    %% Client Layer to Application Layer
    CP -->|"HTTPS / REST API"| API
    AP -->|"HTTPS / REST API"| API

    %% Internal Application Layer Routing
    API --> AUTH
    API --> APP
    API --> DOC
    API --> MERIT
    API --> SEAT
    API --> PDF

    %% Application Layer to Data Layer & External
    AUTH --> DB
    AUTH -.-> EXT
    APP --> DB
    DOC --> DB
    DOC --> FILES
    MERIT --> DB
    SEAT --> DB
    PDF --> DB
```

### Layer Breakdown

1. **Client Layer (Presentation Tier):**
   - **Candidate Portal:** Responsive web interface for prospective students covering registration, multi-step application submission, document uploading, and real-time admission tracking.
   - **Admin Portal:** Comprehensive administrative console for the admissions committee to review dossiers, scrutinize uploaded documents, assign departmental merit ranks, and allot seats.

2. **Application Layer (Logic & Services Tier):**
   - **API Gateway:** Central Express.js routing controller enforcing authentication, CORS policies, rate limiting, and request validation.
   - **Core Micro-Services:** Dedicated domain modules managing user authentication (2-step OTP), application form workflows, document verification state machines, departmental merit lists with anti-collision checks, preference-based seat allotment, and direct binary PDF streaming (Application Form & Tax Invoice).

3. **Data Layer (Storage & Persistence Tier):**
   - **PostgreSQL Database (Supabase):** Relational storage engine persisting profiles, submitted applications, verification logs, transaction records, merit ranks, and seat allocations. Includes local JSON fallback engine (`data/iem_admission.json`) for continuous offline resilience.
   - **Secure Document Storage:** Private, access-controlled vault storing student identity proofs, marksheet scans, and candidate photographs.

---

## 3. Software Requirements Specification (SRS)

### 3.1 Introduction
- **Purpose:** Specifies the functional and non-functional requirements for the IEM Admission System prototype built for IEM Kolkata Admissions 2026–2030.
- **Scope:** Covers student onboarding, multi-preference course selection, credential verification, institutional fee waiver authorization, admissions committee scrutiny, merit ranking, departmental seat allotment, and provisional allotment letter generation.

### 3.2 Overall System Description
- **User Personas:**
  - `Candidate (Student)`: Prospective undergraduate applicant seeking enrollment in 1 of 18 IEM engineering disciplines.
  - `Admissions Dean (Admin)`: High-authority scrutiny administrator approving credentials, assigning institutional ranks, and allocating departmental seats.

### 3.3 Functional Requirements (FR)

| Req ID | Module | Description | Acceptance Criteria |
| :--- | :--- | :--- | :--- |
| **FR-01** | **Authentication** | Student registration with email OTP verification; Admin authentication via secure credentials. | Passwords hashed or role-guarded; email OTP expires in 10 minutes; unauthenticated visits return null (no session leakage). |
| **FR-02** | **Application Form & Eligibility** | Personal profile (`+91` 10-digit phone, DOB $\ge$ `01-01-2005`), Class 10 (passing year $\ge 2023$) & Class 12 (passing year $\ge 2025$) qualifications, entrance exam scores. | Validates Indian phone format, 2027 cycle DOB & passing year eligibility on frontend/backend; auto-calculates percentage; validates obtained marks $\le$ full marks. |
| **FR-03** | **Course Preferences** | Selection of exactly three distinct ordered preferences across 18 IEM B.Tech programs, plus preferred campus. | Duplicate choices strictly blocked; campus preference saved and reflected in allotment letter. |
| **FR-04** | **Document Upload** | Upload 4 mandatory certificates: Class 10 Marksheet, Class 12 Marksheet, Government ID Proof, Candidate Photograph. | PDF, JPEG, PNG supported ($\le 5\text{MB}$); allows replacement of flagged documents without page reset. |
| **FR-05** | **Fee Waiver Payment** | Processing of institutional application fee waiver applied at ₹0.00. | Generates transaction reference and invoice; **never** alters admission confirmation status automatically. |
| **FR-06** | **Document Scrutiny** | Admin inspects each document, approves authentic credentials, or flags deficiencies with remarks. | Rejection requires specific remarks; updates document state; sends candidate notification. |
| **FR-07** | **Application Approval** | Admin explicitly approves the applicant's credentials once all 4 documents are verified. | Blocked if any document is pending/unapproved; updates status strictly to `admission_confirmed`. |
| **FR-08** | **Merit Ranking** | Dean assigns official departmental rank and academic evaluation score. | Enforces department-specific rank uniqueness; managed exclusively from the Admin Console. |
| **FR-09** | **Seat Allotment** | Dean allocates departmental seat code (e.g., `CSE-2026-001`) and campus venue. | Allotted course strictly constrained to candidate's 3 preferences; duplicate seat codes rejected with `409 Conflict`. |
| **FR-10** | **Allotment Letter** | Official Provisional Allotment Letter generated for admitted candidates. | Dynamically renders student's allotted course, seat code, and chosen campus venue; printable format. |

### 3.4 Non-Functional Requirements (NFR)
- **NFR-01: Performance & Latency:** All API requests complete in $< 150\text{ms}$ on local/regional networks. Static asset bundles are optimized via Vite ($< 120\text{KB}$ gzipped).
- **NFR-02: Security & Tenant Isolation:** Strict user session isolation. No student can access another student's application data, notifications, or uploaded documents. Bearer token authorization on all `/api/*` endpoints.
- **NFR-03: Reliability & Offline Fallback:** Dual storage persistence: primary PostgreSQL connection via Supabase with automatic transparent fallback to local persistent JSON file store (`data/iem_admission.json`).
- **NFR-04: Static UI Integrity:** The user interface adheres to a static, high-contrast institutional theme without jarring CSS animations or transitions.
- **NFR-05: Maintainability:** Strong typing enforced via TypeScript across frontend and backend; comprehensive end-to-end test suites.

### 3.5 State Machine & Admission Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft : Candidate Registers & Verifies OTP
    Draft --> Draft : Edit Form & Upload Documents
    Draft --> Submitted : Student Formally Attests & Submits
    
    state ScrutinyDesk {
        Submitted --> CorrectionRequired : Admin Flags Incomplete/Blurry Doc
        CorrectionRequired --> Resubmitted : Candidate Re-uploads Doc
        Resubmitted --> Submitted : Scrutiny Continues
        Submitted --> DocumentsVerified : All 4 Mandatory Docs Approved
    }

    DocumentsVerified --> AdmissionConfirmed : Dean Clicks "Approve Application"
    DocumentsVerified --> Rejected : Dean Clicks "Reject Application"
    Submitted --> Rejected : Dean Rejects Application

    AdmissionConfirmed --> SeatAllotted : Dean Assigns Rank & Allots Seat
    SeatAllotted --> [*] : Provisional Letter Unlocked
    Rejected --> [*] : File Closed
```

---

## 4. UML & Structural System Modeling

### 4.1 UML Class Diagram
Models all database entities, domain classes, attributes, methods, and associative relationships (aligned with Lab Submission Figure 5).

```mermaid
classDiagram
    class Candidate {
        +int candidateId
        +string name
        +string email
        +string password
        +string category
        +register()
        +login()
        +fillApplication()
        +uploadDocuments()
    }

    class Application {
        +int applicationId
        +int candidateId
        +string course
        +string status
        +float rank
        +submit()
        +save()
        +validate()
    }

    class Document {
        +int docId
        +int applicationId
        +string type
        +bool verified
        +upload()
        +replace()
    }

    class Admin {
        +int adminId
        +string name
        +string email
        +verifyDocuments()
        +approveApplication()
    }

    class Notification {
        +int notifId
        +int candidateId
        +string message
        +send()
    }

    class MeritList {
        +int listId
        +string course
        +date generatedOn
        +generate()
        +calculateRank()
    }

    class SeatAllotment {
        +int allotmentId
        +int applicationId
        +string seatStatus
        +allotSeat()
        +updateStatus()
    }

    class Payment {
        +int paymentId
        +int applicationId
        +float amount
        +string status
        +makePayment()
        +verifyPayment()
    }

    Candidate "1" --> "1..*" Application : submits
    Application "1" --> "1..*" Document : has
    Admin --> Document : verifies
    Admin --> Application : approves
    Application --> MeritList : produces
    Application --> SeatAllotment : leads to
    Candidate --> Notification : triggers
    Application --> Payment : linked to
```

---

### 4.2 Use Case Diagram
Models external actors (Candidate, Admin) and primary system interactions with explicit process-to-process flow arrows and UML `«include»` / `«extend»` relationships (aligned with Lab Submission Figure 1).

```mermaid
flowchart LR
    Actor_Candidate["Candidate (Student)"]
    Actor_Admin["Admin (Dean)"]

    subgraph SystemBoundary ["IEM Admission System"]
        direction TB

        subgraph CandidateFlow ["Candidate Lifecycle Processes"]
            UC_Reg["Register / Login"]
            UC_Form["Fill Application Form"]
            UC_Upload["Upload Documents"]
            UC_Track["Track Application Status"]
            UC_SeatView["View Seat Allotment"]
            UC_Letter["Download Admission Letter"]
            UC_Notif["Receive Notification"]
        end

        subgraph AdminFlow ["Admin Lifecycle Processes"]
            UC_AdminLogin["Admin Login"]
            UC_VerifyDocs["Verify Documents"]
            UC_ApproveReject["Approve / Reject Application"]
            UC_GenMerit["Generate Merit List"]
            UC_AllotSeat["Allot Seats"]
            UC_Criteria["Manage Admission Criteria"]
            UC_Reports["View Reports & Statistics"]
        end

        %% Process-to-Process Arrows (Candidate Flow)
        UC_Reg -->|"progresses to"| UC_Form
        UC_Form -.->|"«include»"| UC_Upload
        UC_Form -->|"submits to"| UC_Track
        UC_Track -.->|"«extend»"| UC_SeatView
        UC_SeatView -->|"enables"| UC_Letter

        %% Inter-Process Arrows (Candidate <--> Admin Workflow)
        UC_Upload -->|"submits for review"| UC_VerifyDocs
        UC_AllotSeat -->|"publishes to"| UC_SeatView
        UC_AllotSeat -->|"triggers"| UC_Notif
        UC_ApproveReject -->|"status alert"| UC_Notif

        %% Process-to-Process Arrows (Admin Flow)
        UC_AdminLogin -->|"initiates"| UC_VerifyDocs
        UC_AdminLogin -->|"configures"| UC_Criteria
        UC_AdminLogin -->|"monitors"| UC_Reports
        UC_VerifyDocs -->|"enables approval"| UC_ApproveReject
        UC_ApproveReject -.->|"«include»"| UC_GenMerit
        UC_Criteria -->|"guides"| UC_GenMerit
        UC_GenMerit -.->|"«include»"| UC_AllotSeat
        UC_AllotSeat -->|"updates"| UC_Reports
    end

    %% Actor Interactions
    Actor_Candidate --> UC_Reg
    Actor_Candidate --> UC_Track
    Actor_Candidate --> UC_Letter
    Actor_Candidate --> UC_Notif

    Actor_Admin --> UC_AdminLogin
    Actor_Admin --> UC_VerifyDocs
    Actor_Admin --> UC_ApproveReject
    Actor_Admin --> UC_AllotSeat
```

---

### 4.3 Data Flow Diagrams (DFD)

Data Flow Diagrams model the flow of data through the system, depicting external entities, automated processes, data stores, and data movements. The architecture is represented at two levels of abstraction: **Level-0 (Context Diagram)** and **Level-1 (Decomposition Diagram)**.

---

#### 4.3.1 DFD Level-0 (Context Diagram)

The Level-0 Context Diagram establishes the operational boundary of the **IEM Admission System**, modeling it as a single central process interacting with external entities.

```mermaid
flowchart TD
    Candidate["Candidate / Student Applicant"]
    Admin["Admissions Admin (Dean of Admissions)"]
    PaymentGateway["Payment Gateway (Fee Waiver Processor)"]
    NotificationGateway["Notification Gateway (SMTP / SMS)"]

    SystemBoundary(("0.0<br/>IEM ADMISSION SYSTEM<br/>(Core Platform)"))

    %% Candidate Inflow & Outflow
    Candidate --> |"• Registration Data & OTP Verification<br/>• Application Form & Campus Preference<br/>• 4 Mandatory Documents (PDF / JPG)<br/>• Fee Waiver Acceptance (₹0.00)<br/>• Final Declaration Attestation"| SystemBoundary

    SystemBoundary --> |"• 6-Digit Verification OTP Code<br/>• Application Number & Submission Ack<br/>• Document Scrutiny & Deficiency Notices<br/>• Downloadable Application Form (PDF)<br/>• Downloadable Official Tax Invoice (PDF)<br/>• Provisional Seat Allotment Letter"| Candidate

    %% Admin Inflow & Outflow
    Admin --> |"• Administrator Credentials<br/>• Document Scrutiny (Verify / Reject Remark)<br/>• Formal Application Approval Command<br/>• Departmental Merit Rank & Score<br/>• Departmental Seat Code Allotment"| SystemBoundary

    SystemBoundary --> |"• Candidate Scrutiny Dossiers & Uploads<br/>• Real-time Applicant Directory & Filters<br/>• Departmental Merit Lists & Quotas<br/>• Real-time Audit Trail & Event Logs"| Admin

    %% External Gateway Inflow & Outflow
    SystemBoundary --> |"Transaction Authorization (₹0.00)"| PaymentGateway
    PaymentGateway --> |"Transaction Ref & Receipt Confirmation"| SystemBoundary

    SystemBoundary --> |"OTP Dispatch & Admission Bulletins"| NotificationGateway
    NotificationGateway --> |"Dispatch Status (Delivered)"| SystemBoundary
```

##### Level-0 Entities & Data Summary:
* **Candidate (Student Applicant):** Supplies identity credentials, academic scores, program and campus preferences, mandatory document scans, and attestation. Receives OTP codes, application numbers, scrutiny status updates, generated PDF artifacts, and provisional offer letters.
* **Admissions Admin (Dean / Scrutiny Desk):** Inspects candidate dossiers, verifies/rejects marksheets with remarks, executes final admission approval, assigns unique departmental merit ranks, and allocates departmental seats constrained to applicant preferences.
* **Payment Gateway (Waiver Processor):** Authorizes the institutional admission fee waiver transaction (₹0.00) and returns unique financial references (`TXN-IEM-XXXXX`) and invoice identifiers.
* **Notification Gateway:** Dispatches real-time transactional OTPs, deficiency alerts, and admission milestone notifications.

---

#### 4.3.2 DFD Level-1 (Decomposition Diagram)

The Level-1 DFD decomposes process `0.0` into **nine distinct functional sub-processes**, mapping detailed interactions with the system's seven persistent data stores.

```mermaid
flowchart TD
    Candidate["Candidate (Student)"]
    Admin["Admissions Admin (Dean)"]

    subgraph Processes ["Core Functional Processes (Level-1)"]
        P1["1.0 Register & Authenticate User"]
        P2["2.0 Process Application Details & Preferences"]
        P3["3.0 Manage Document Upload & Storage"]
        P4["4.0 Scrutinize & Verify Documents"]
        P5["5.0 Process Application Approval & Lifecycle"]
        P6["6.0 Process Fee Payment & Waiver"]
        P7["7.0 Assign Departmental Merit Rank"]
        P8["8.0 Allocate Departmental Seat"]
        P9["9.0 Generate PDF Documents & Bulletins"]
    end

    subgraph Stores ["System Data Stores"]
        D1[("D1: User Profiles & Credentials")]
        D2[("D2: Application Registry")]
        D3[("D3: Document Storage & Metadata")]
        D4[("D4: Payment Ledgers & Invoices")]
        D5[("D5: Merit List & Ranking")]
        D6[("D6: Seat Allocations")]
        D7[("D7: Notifications & Audit Trail")]
    end

    %% Process 1.0 (Auth)
    Candidate --> |"Full Name, Email, Phone, OTP"| P1
    Admin --> |"Admin Email & Password"| P1
    P1 <--> |"Store / Validate Profiles"| D1
    P1 --> |"Bearer JWT Session Token"| Candidate
    P1 --> |"Admin Session"| Admin

    %% Process 2.0 (Application Form)
    Candidate --> |"Personal, Academic, Exam Scores, Campus Preference"| P2
    P2 <--> |"Draft / Submitted Application Records"| D2

    %% Process 3.0 (Document Upload)
    Candidate --> |"Class 10/12, ID Proof, Photo Files"| P3
    P3 <--> |"Store Document Blobs & Metadata"| D3
    P3 --> |"Reset Verification to PENDING"| D3

    %% Process 4.0 (Document Scrutiny)
    Admin --> |"Verify / Request Correction (Remarks)"| P4
    P4 <--> |"Fetch / Update Doc Status"| D3
    P4 --> |"Update Status (documents_verified)"| D2
    P4 --> |"Deficiency Alert"| D7

    %% Process 5.0 (Application Approval)
    Admin --> |"Click Approve Application"| P5
    P5 <--> |"Validate All 4 Mandatory Docs Approved"| D3
    P5 --> |"Set Status: admission_confirmed"| D2
    P5 --> |"Approval Notification"| D7

    %% Process 6.0 (Fee Payment)
    Candidate --> |"Confirm Fee Waiver Acceptance"| P6
    P6 <--> |"Store Confirmed Payment (₹0.00)"| D4
    P6 --> |"Payment Receipt Reference"| Candidate

    %% Process 7.0 (Merit Rank)
    Admin --> |"Assign Rank & Score"| P7
    P7 <--> |"Enforce Department-Specific Rank Uniqueness"| D5
    P7 <--> |"Read Candidate Course / Department"| D2
    P7 --> |"Rank Notification"| D7

    %% Process 8.0 (Seat Allotment)
    Admin --> |"Assign Seat Code (e.g. CSE-2026-001)"| P8
    P8 <--> |"Validate Strict 3-Preference Constraint"| D2
    P8 <--> |"Store Departmental Seat Allocation"| D6
    P8 --> |"Set Status: seat_allotted"| D2
    P8 --> |"Allotment Offer Notification"| D7

    %% Process 9.0 (PDF Generation & Exports)
    Candidate --> |"Download Application / Invoice PDF"| P9
    D2 --> |"Read Application & Personal Info"| P9
    D3 --> |"Read Verified Document Records"| P9
    D4 --> |"Read Confirmed Payment Record"| P9
    P9 --> |"Serve Spec-Compliant %PDF-1.4 Stream"| Candidate

    %% Notification & Audit streams
    D7 --> |"Live Activity Stream & Bulletins"| Candidate
    D7 --> |"Audit Logs & Compliance Feed"| Admin
```

##### Level-1 Sub-process Specifications:
1. **1.0 User Registration & Session Authentication:** Issues 6-digit email OTPs to verify candidate identity, provisions user profiles in `D1`, and issues signed session tokens. Validates role-based credentials for administrative console access.
2. **2.0 Application Form Entry & Preference Processing:** Manages drafting and formal submission of personal information, Class 10/12 marks calculation, entrance exam scores (JEE Main, WBJEE, IEMJEE), ordered course preferences (Choice 1, 2, 3), and candidate-selected campus preference (`D2`).
3. **3.0 Document Upload & Secure Storage:** Validates MIME types, extensions (`.pdf`, `.jpg`, `.jpeg`, `.png`), and file sizes (2 MB for marksheets/ID, 200 KB for photo). Persists files in private disk storage and records verification status as `PENDING VERIFICATION` in `D3`.
4. **4.0 Document Scrutiny & Deficiency Tracking:** Enables authorized officials to inspect documents, mark them as `VERIFIED`, or flag them as `CORRECTION REQUIRED` with specific administrative remarks. Re-uploads automatically reset status to `PENDING VERIFICATION`.
5. **5.0 Admission Confirmation & Final Approval:** Enforces strict backend validation requiring all four mandatory documents to be verified. Only upon explicit administrator approval does the application transition to `admission_confirmed` in `D2`.
6. **6.0 Fee Payment & Transaction Ledger:** Processes the institutional fee waiver (₹0.00), guards against duplicate transactions, and registers confirmed payment records in `D4`.
7. **7.0 Departmental Merit List & Rank Assignment:** Assigns institutional merit ranks and composite scores while strictly enforcing rank uniqueness within each engineering department in `D5`.
8. **8.0 Departmental Seat Allotment Engine:** Validates that seat allocations strictly match one of the candidate's three preferences, registers departmental seat codes in `D6`, and transitions application status to `seat_allotted`.
9. **9.0 Binary PDF Document Generation & Bulletins:** Generates downloadable, spec-compliant `%PDF-1.4` application forms and GST tax invoices (`D4`), while streaming system event updates to the audit trail (`D7`).

---

### 4.4 Activity Diagram
Step-by-step logic flow from candidate onboarding through document verification, deficiency correction, fee waiver payment, and final seat allotment (aligned with Lab Submission Figure 3).

```mermaid
flowchart TD
    StartNode([START]) --> Act1["1. Candidate Registers (Create Account)"]
    Act1 --> Act2["2. Login to Account"]
    Act2 --> Act3["3. Fill Application Form"]
    Act3 --> Act4["4. Upload Required Documents"]
    Act4 --> Act5["5. Submit Application"]

    Act5 --> Act6["6. Admin Verifies Application & Documents"]
    Act6 --> Dec_Verified{"All Documents Verified?"}

    Dec_Verified -- "No" --> Act6A["6A. Send Deficiency Notice to Candidate"]
    Act6A --> Act_Resubmit["Candidate Corrects & Resubmits Document"]
    Act_Resubmit --> Act6

    Dec_Verified -- "Yes" --> Act7["7. Admin Approves Application"]
    Act7 --> Act8["8. Application Added to Merit Process"]
    Act8 --> Act9["9. Merit List Generated"]
    Act9 --> Act10["10. Seat Allotment"]
    Act10 --> Act11["11. Update Admission Status"]
    Act11 --> Act12["12. Notify Candidate (Seat Allotted)"]

    Act12 --> Act_Pay["Payment Processing (Fee Waiver ₹0.00)"]
    Act_Pay --> Dec_Pay{"Payment Successful?"}

    Dec_Pay -- "No" --> Act_PayFail["Payment Failed Notification"]
    Act_PayFail --> EndNode([END])

    Dec_Pay -- "Yes" --> Act13["13. Candidate Checks Status (Dashboard)"]
    Act13 --> Act14["14. Download Allotment Letter & Receipt"]
    Act14 --> EndNode
```

---

### 4.5 Sequence Diagram
Synchronous and asynchronous message calls across system lifelines during application submission and administrative verification (aligned with Lab Submission Figure 4).

```mermaid
sequenceDiagram
    autonumber
    actor Candidate
    participant UI as UI / Web App
    participant API as Application Server (API)
    participant DB as Database
    actor Admin
    participant Notif as Notification Service

    Candidate ->> UI: register() / login()
    UI ->> API: authenticateUser()
    API ->> DB: SELECT user profile
    DB -->> API: user session token
    API -->> UI: 200 OK (Bearer token)

    Candidate ->> UI: submitApplication(formData)
    UI ->> API: POST /api/applications/:id/submit
    API ->> DB: INSERT / UPDATE application (status = 'submitted')
    DB -->> API: confirmation
    API ->> Notif: sendNotification(candidate, 'Form Submitted')

    Candidate ->> UI: uploadDocuments(files)
    UI ->> API: POST /api/documents
    API ->> DB: INSERT documents (status = 'pending')

    Admin ->> UI: verifyDocuments()
    UI ->> API: POST /api/admin/documents/:id/verify
    API ->> DB: UPDATE document status = 'approved'
    API ->> Notif: notify(candidate, 'Doc Approved')

    Admin ->> UI: approveApplication()
    UI ->> API: POST /api/admin/applications/:id/approve
    API ->> DB: UPDATE application status = 'admission_confirmed'

    Admin ->> UI: generateMeritList()
    UI ->> API: POST /api/admin/merit-list
    API ->> DB: INSERT merit_rank

    Admin ->> UI: allotSeat(preference)
    UI ->> API: POST /api/admin/seat-allotment
    API ->> DB: INSERT seat_allocations & UPDATE status = 'seat_allotted'
    API ->> Notif: notify(candidate, 'Seat Allotted')

    Candidate ->> UI: checkStatus()
    UI ->> API: GET /api/applications/:id
    API ->> DB: SELECT status & seatAllocation
    DB -->> API: application payload
    API -->> UI: render Allotment Letter
```

---

## 5. Repository Directory & File Layout

Below is the complete repository tree with in-depth annotations detailing the exact purpose of every file:

```
IEM-Admission-Portal/
├── data/
│   └── iem_admission.json              # Persistent JSON database (fallback engine for offline resilience)
│
├── scripts/
│   ├── inspect-components.mjs          # Architectural component inspector CLI utility
│   ├── test-lifecycle-statuses.mjs     # 10-step end-to-end admission status transition verification suite
│   └── verify-fixes.mjs                # 8-step security, campus matching & data isolation test harness
│
├── src/
│   ├── components/                     # Modular React 19 Frontend Components
│   │   ├── AdminPortalView.tsx         # Admissions Dean Scrutiny Console (Applicant list, doc audit, allot seats)
│   │   ├── AllotmentLetterModal.tsx    # Official Provisional Allotment Letter (dynamic campus, seal, print format)
│   │   ├── ApplicationFormView.tsx     # Stage 1: Personal, Class 10/12 marks, JEE/WBJEE scores, 3 course preferences
│   │   ├── AuthScreen.tsx              # Student OTP register/login & Admin credential login with quick switchers
│   │   ├── DashboardView.tsx           # Real-time 5-stage admission lifecycle stepper & directive recommendations
│   │   ├── DatabaseExplorer.tsx        # System diagnostic drawer inspecting raw database tables
│   │   ├── DocumentPreviewModal.tsx    # In-app inspection viewer for uploaded certificate & marksheet PDFs
│   │   ├── DocumentUploadView.tsx      # Stage 2: 4 mandatory doc uploads, deficiency remarks & replacement handlers
│   │   ├── FeePaymentView.tsx          # Stage 3: Institutional ₹0.00 waiver authorization & payment processing
│   │   ├── IEMLogo.tsx                 # Official institutional emblem vector graphic component
│   │   ├── InvoiceModal.tsx            # Printable itemized academic fee invoice modal
│   │   ├── MeritListModal.tsx          # Searchable institutional merit rankings table modal
│   │   ├── NotificationsView.tsx       # Candidate activity stream, scrutiny bulletins & announcement drawer
│   │   ├── ReceiptModal.tsx            # Official payment acknowledgment receipt modal
│   │   ├── SettingsView.tsx            # Candidate account profile, security & credentials settings
│   │   ├── Sidebar.tsx                 # Desktop sidebar navigation & responsive mobile drawer
│   │   └── SubmitReviewView.tsx        # Stage 4: Read-only summary review, legal attestation & formal submit
│   │
│   ├── services/
│   │   └── supabase.ts                 # Supabase PostgreSQL client initializer & connection health evaluator
│   │
│   ├── App.tsx                         # Root component, session listener, view routing & modal coordinator
│   ├── index.css                       # Global styles, Tailwind CSS v4 variables, static theme constraints
│   ├── main.tsx                        # Application mount point (React DOM createRoot)
│   └── types.ts                        # Unified TypeScript interfaces (User, Application, Document, Payment, etc.)
│
├── supabase/
│   ├── migrations/
│   │   └── 20261107_initial_schema.sql # PostgreSQL DDL tables, Foreign Keys, RLS policies & audit triggers
│   └── schema.sql                      # Complete consolidated PostgreSQL schema reference file
│
├── .env                                # Active environment configuration (Supabase URL, Anon & Service keys)
├── .env.example                        # Template for required environment variables
├── index.html                          # Single-page application entry HTML template
├── package.json                        # NPM package dependencies, build scripts and project metadata
├── server.ts                           # Express.js backend API server (Auth, Scrutiny, Allotment, DB Fallback)
├── tsconfig.json                       # TypeScript compiler configuration (strict mode, JSX react-jsx)
└── vite.config.ts                      # Vite build configuration (Tailwind plugin, watch ignore rules)
```

---

## 6. Tech Stack & Architecture Decisions

- **Frontend:** React 19, TypeScript 5.8, Tailwind CSS v4, Lucide React (featherweight static iconography).
- **Backend API:** Node.js (v22), Express.js 4.21, TypeScript via `tsx` / `esbuild`.
- **Database Engine:** Dual-Engine Architecture:
  - **Primary:** Supabase PostgreSQL with Row Level Security (RLS).
  - **Offline Fallback:** Persistent JSON file engine (`data/iem_admission.json`) ensuring 100% availability during development or isolated environments.
- **Session Architecture:** Token-based `Bearer iem_token_<id>_<timestamp>` headers with `localStorage` view persistence (`iem_current_view`) eliminating unexpected full-page reloads.

---

## 7. Installation, Setup & Execution

### Prerequisites
- Node.js (v18.x, v20.x, or v22.x recommended)
- npm or pnpm

### Step-by-Step Setup
1. **Clone the repository:**
   ```bash
   git clone https://github.com/iem-enrolltech/IEM-Admission-Portal.git
   cd IEM-Admission-Portal
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory (or use `.env.example`):
   ```env
   VITE_SUPABASE_URL=https://your-supabase-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   PORT=3000
   ```

4. **Build and Run the Application:**
   ```bash
   # Development Mode (Hot-reloading API + Vite)
   npm run dev

   # Production Build & Execution
   npm run build
   npm run start
   ```

5. **Access the Portal:**
   - **Student Portal:** `http://localhost:3000`
   - **Admin Dean Console:** `http://localhost:3000` (Click *"Quick Switch: Admin Dean Console"* or login with `admin@iem.edu.in` / `admin123`).

---

## 8. Automated Verification & Test Suite

The system includes three dedicated CLI test suites to verify system integrity and zero data-leakage:

```bash
# 1. Run the Component Architecture Inspector
node scripts/inspect-components.mjs

# 2. Run the 10-Step Admission Confirmation Status Lifecycle Suite
node scripts/test-lifecycle-statuses.mjs

# 3. Run the 8-Step Security, Campus Consistency & Data Isolation Suite
node scripts/verify-fixes.mjs

# 4. Run the Approval Workflow & Departmental Merit Rank Uniqueness Suite
node scripts/test-approval-and-merit-uniqueness.mjs

# 5. Run the Validations, Supabase Connectivity & UI Cleanup Suite
node scripts/test-validations-and-ui.mjs
```

### Test Suite Execution Output
```text
========================================================================
   ALL 10 STATUS TRANSITIONS & SECURITY GUARDS PASSED 100%!
   1. Draft -> 2. Form Saved -> 3. Documents Uploaded ->
   4. Fee Paid (No Status Override) -> 5. Form Submitted ->
   6. 3 Docs Verified (Still Submitted) -> 7. All Docs Verified ->
   8. Guard Enforced -> 9. Admin Approved (Admission Confirmed) ->
   10. Admin Allotted Seat (Seat Allocated)
========================================================================
```

---

<div align="center">
<b>Developed with pride by Team EnrollTech (P11)</b><br/>
Department of Computer Science • Institute of Engineering & Management, Kolkata
</div>
