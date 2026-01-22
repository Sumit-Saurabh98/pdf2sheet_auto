# PDF2Sheet Auto - System Architecture Document

## Overview

PDF2Sheet Auto is a cloud-based invoice extraction service that automates the conversion of PDF invoices into structured spreadsheet data. The system processes email-forwarded invoices, extracts key financial data using vendor-specific mapping rules, and appends the data to user-configured spreadsheets.

## Architecture Overview

The system follows a microservices-inspired architecture with clear separation of concerns between email processing, data extraction, mapping management, and spreadsheet integration.

### High-Level Architecture Diagram

```mermaid
graph TB
    A[Email Client] --> B[Email Receiver]
    B --> C[PDF Parser]
    C --> D[Vendor Mapping DB]
    D --> E{Mapping Exists?}
    E -->|No| F[Mapping Dashboard]
    E -->|Yes| G[Data Extractor]
    G --> H[Spreadsheet API]
    F --> I[User]
    I --> D
    H --> J[Google Sheets/Excel]

    subgraph "Backend Services"
        B
        C
        D
        G
        H
    end

    subgraph "Frontend"
        F
    end

    subgraph "External Services"
        J
    end
```

## Component Descriptions

### 1. Email Receiver
**Purpose**: Receives and processes incoming emails containing PDF invoices.

**Implementation**: HTTP endpoint (POST /api/emails) that accepts multipart/form-data with PDF attachments and sender metadata.

**Key Features**:
- Email parsing simulation
- Attachment extraction
- Basic validation (PDF format, size limits)
- Queue management for processing

**Technology**: Node.js with Express, Multer for file uploads

### 2. PDF Parser
**Purpose**: Extracts raw text and structured data from PDF invoice files.

**Implementation**: Server-side service using PDF parsing libraries.

**Key Features**:
- Text extraction from PDF content
- Basic field detection using regex patterns
- OCR capability for scanned documents (optional)
- Confidence scoring for extraction quality

**Technology**: pdf-parse, pdfjs-dist, Tesseract.js (for OCR)

### 3. Vendor Mapping Database
**Purpose**: Stores vendor-specific extraction rules and spreadsheet mappings.

**Schema**:
```javascript
{
  _id: ObjectId,
  senderEmail: String, // Vendor's email address
  userId: ObjectId, // System user ID
  fieldMappings: {
    date: {
      selector: String, // Regex or position-based selector
      confidence: Number // 0-1 confidence score
    },
    total: { selector: String, confidence: Number },
    vendor: { selector: String, confidence: Number },
    lineItems: { selector: String, confidence: Number }
  },
  spreadsheetId: String, // Google Sheet ID or Excel file ID
  columnMappings: {
    date: String, // Column letter (A, B, C...)
    total: String,
    vendor: String,
    lineItems: String
  },
  extractionRules: [String], // Array of custom rules
  version: Number, // Mapping version for updates
  createdAt: Date,
  updatedAt: Date
}
```

**Technology**: MongoDB with Mongoose ODM

### 4. Data Extractor
**Purpose**: Applies vendor mappings to extract structured data from PDF text.

**Implementation**: Business logic service that combines PDF parsing with mapping rules.

**Key Features**:
- Field extraction based on stored mappings
- Data validation and formatting
- Confidence score calculation
- Fallback handling for missing mappings

**Technology**: Node.js service with custom extraction logic

### 5. Mapping Dashboard (Frontend)
**Purpose**: Web interface for users to create and manage vendor mappings.

**Components**:
- PDF Viewer: Displays uploaded invoice
- Field Detection Panel: Lists auto-detected fields
- Mapping Interface: Drag-and-drop or click-to-connect field-to-column mapping
- Mapping List: View and manage existing vendor mappings

**Technology**: Next.js with React, TypeScript, Tailwind CSS, Shadcn/ui

### 6. Spreadsheet API Client
**Purpose**: Interfaces with Google Sheets or Microsoft Excel APIs to append extracted data.

**Key Features**:
- OAuth2 authentication
- Row appending with proper formatting
- Error handling and retry logic
- Support for both Google Sheets and Excel Online

**Technology**: googleapis (Google) or @microsoft/microsoft-graph-client (Microsoft)

## Data Flow Explanation

### Primary Flow (Existing Vendor Mapping)

```mermaid
sequenceDiagram
    participant User
    participant Email
    participant Receiver
    participant Parser
    participant DB
    participant Extractor
    participant Sheets

    User->>Email: Forward invoice PDF
    Email->>Receiver: POST /api/emails
    Receiver->>Parser: Extract PDF text
    Parser->>DB: Query vendor mapping by sender email
    DB-->>Parser: Return mapping rules
    Parser->>Extractor: Apply mapping to extract data
    Extractor->>Sheets: Append row to spreadsheet
    Sheets-->>Extractor: Success confirmation
    Extractor-->>Receiver: Processing complete
```

### Secondary Flow (New Vendor Mapping)

```mermaid
sequenceDiagram
    participant User
    participant Email
    participant Receiver
    participant Parser
    participant DB
    participant Dashboard
    participant User2

    User->>Email: Forward invoice PDF
    Email->>Receiver: POST /api/emails
    Receiver->>Parser: Extract PDF text
    Parser->>DB: Query vendor mapping
    DB-->>Parser: No mapping found
    Parser->>Dashboard: Send PDF for mapping
    Dashboard-->>User2: Show mapping interface
    User2->>Dashboard: Create field mappings
    Dashboard->>DB: Save vendor mapping
    DB-->>Dashboard: Mapping saved
    Dashboard->>Receiver: Mapping complete, retry extraction
```

## Detailed Component Diagrams

### Backend Service Architecture

```mermaid
graph TD
    A[Express Server] --> B[Email Routes]
    A --> C[Mapping Routes]
    A --> D[Upload Routes]

    B --> E[Email Controller]
    C --> F[Mapping Controller]
    D --> G[Upload Controller]

    E --> H[PDF Service]
    E --> I[Extraction Service]
    F --> J[Mapping Service]
    G --> H

    H --> K[pdf-parse Library]
    I --> L[MongoDB]
    J --> L
    I --> M[Google Sheets API]

    subgraph "Controllers"
        E
        F
        G
    end

    subgraph "Services"
        H
        I
        J
    end

    subgraph "External"
        K
        L
        M
    end
```

### Frontend Component Architecture

```mermaid
graph TD
    A[Next.js App] --> B[Dashboard Page]
    A --> C[Mapping Page]
    A --> D[API Routes]

    B --> E[Upload Component]
    B --> F[Mapping List Component]

    C --> G[PDF Viewer Component]
    C --> H[Field Mapping Component]
    C --> I[Column Selector Component]

    D --> J[Upload API]
    D --> K[Mapping CRUD API]

    subgraph "Pages"
        B
        C
    end

    subgraph "Components"
        E
        F
        G
        H
        I
    end

    subgraph "API"
        J
        K
    end
```

## Technology Stack Justification

### Backend: Node.js with Express
- **Justification**: JavaScript ecosystem provides excellent support for file processing, PDF manipulation, and API integrations. Node.js excels at I/O-heavy operations like PDF parsing and email processing.
- **Advantages**: Single language across full stack, vast npm ecosystem, good performance for async operations
- **Alternatives Considered**: Python (Flask/Django) - Better for ML/AI but slower for I/O; Java (Spring) - More enterprise but overkill for prototype

### Frontend: Next.js with TypeScript
- **Justification**: Full-stack React framework enables rapid development of the mapping dashboard. App Router provides excellent developer experience for API routes and server components.
- **Advantages**: Built-in routing, API routes, SSR/SSG capabilities, TypeScript for type safety
- **Alternatives Considered**: Create React App - Less opinionated but requires more setup; Vue.js/Nuxt - Similar capabilities but smaller ecosystem

### Database: MongoDB
- **Justification**: Document-based structure perfectly matches the flexible nature of vendor mappings. Schema-less design accommodates varying invoice formats and mapping rules.
- **Advantages**: Flexible schema, good performance for read-heavy operations, easy scaling
- **Alternatives Considered**: PostgreSQL - Better for relational data; MySQL - Similar to PostgreSQL but less flexible for this use case

### PDF Processing: pdf-parse
- **Justification**: Lightweight, fast library for text extraction from PDFs. Good balance of accuracy and performance for prototype development.
- **Advantages**: No external dependencies, works well with Node.js, supports basic text extraction
- **Alternatives Considered**: pdfjs-dist - More powerful but heavier; PDF-lib - Better for manipulation than extraction

### UI Framework: Tailwind CSS + Shadcn/ui
- **Justification**: Utility-first CSS enables rapid prototyping while maintaining consistent design. Shadcn/ui provides high-quality, accessible components built on Radix UI.
- **Advantages**: Fast development, consistent design system, excellent developer experience
- **Alternatives Considered**: Material-UI - Good components but heavier; Bootstrap - Less modern design

### Spreadsheet Integration: Google Sheets API
- **Justification**: Most popular spreadsheet platform with excellent API support. OAuth2 flow is well-documented and secure.
- **Advantages**: Free for basic usage, widely adopted, good documentation
- **Alternatives Considered**: Microsoft Graph API - Similar capabilities but requires Azure setup; Direct CSV manipulation - Less user-friendly

## Security Considerations

- **Authentication**: OAuth2 for spreadsheet access, JWT for API authentication
- **Data Privacy**: PDFs contain sensitive financial data - implement encryption at rest
- **API Security**: Rate limiting, input validation, CORS configuration
- **Vendor Mapping Security**: Ensure mappings are user-scoped to prevent data leakage

## Scalability Considerations

- **Horizontal Scaling**: Stateless backend services can be containerized and scaled
- **Database Scaling**: MongoDB supports sharding for large datasets
- **File Storage**: For production, use cloud storage (AWS S3, Google Cloud Storage) instead of local files
- **Queue Management**: Implement message queues (Redis/RabbitMQ) for high-volume email processing

## Deployment Architecture

```mermaid
graph TD
    A[User] --> B[Vercel/Next.js]
    B --> C[Vercel Serverless Functions]
    C --> D[MongoDB Atlas]
    C --> E[Google Cloud APIs]
    D --> F[Cloud Database]
    E --> G[Sheets API]

    subgraph "Frontend Hosting"
        B
    end

    subgraph "Backend (Serverless)"
        C
    end

    subgraph "Database"
        D
        F
    end

    subgraph "External APIs"
        E
        G
    end
```

This architecture provides a solid foundation for the PDF2Sheet Auto prototype while maintaining scalability and maintainability for future enhancements.
