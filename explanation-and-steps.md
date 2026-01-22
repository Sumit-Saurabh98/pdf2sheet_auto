# PDF2Sheet Auto - Easy Explanation and Step-by-Step Build Guide

## Easy Explanation of the Project

PDF2Sheet Auto is an automated service that helps small businesses save time by automatically extracting important information from PDF invoices and adding it to spreadsheets (like Google Sheets or Excel). Instead of manually typing data from each invoice, business owners just forward the PDF invoices via email, and the system does the work.

### Key Concepts:

- **Vendor**: A vendor is simply the company or supplier sending the invoice. For example, if a plumbing company gets invoices from different suppliers (like pipe manufacturers or tool stores), each supplier is a "vendor."

- **Vendor Mapping**: This is how the system learns to read invoices from each vendor. Different vendors use different invoice layouts - some put the total amount in the bottom right, others in the top left, etc. Vendor mapping teaches the system:
  - Where to find key fields like date, total amount, vendor name, line items
  - How to map these fields to specific columns in your spreadsheet
  - The system stores these mappings for each vendor (usually identified by their email address)

- **How it Works**:
  1. Business owner forwards invoice PDF to invoices@pdf2sheet.com
  2. System receives email and extracts the PDF
  3. Uses vendor mapping to identify the sender and find the right extraction rules
  4. Extracts data and adds a new row to the spreadsheet
  5. If it's a new vendor, user can set up the mapping through a web dashboard

- **Confidence Scoring**: The system gives a score (0-100%) on how sure it is about the extracted data. If low confidence, it might ask for user verification.

## Step-by-Step Guide to Build the Project

### Technology Stack
- **Backend**: Node.js with Express
- **Frontend**: Next.js (React-based) with TypeScript
- **Database**: MongoDB
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn/ui
- **PDF Processing**: pdf-parse or pdfjs-dist
- **Spreadsheet Integration**: Google Sheets API (or Microsoft Graph for Excel)

### Prerequisites
- Node.js installed
- MongoDB (local or cloud like MongoDB Atlas)
- Google Cloud account for Sheets API (or Microsoft Azure for Graph API)
- Basic knowledge of React, Node.js, and databases

### Step 1: Project Setup
1. Create a new directory for your project
2. Initialize Next.js project:
   ```bash
   npx create-next-app@latest pdf2sheet-auto --typescript --tailwind --eslint --app
   cd pdf2sheet-auto
   ```
3. Set up backend structure:
   - Create `server/` directory in root
   - Initialize Node.js backend:
     ```bash
     cd server
     npm init -y
     npm install express mongoose pdf-parse cors dotenv
     ```
4. Set up MongoDB connection
5. Configure environment variables for API keys

### Step 2: Backend Development
1. **Email Simulation Endpoint**:
   - Create POST endpoint `/api/emails` to simulate receiving emails with PDF attachments
   - Accept multipart/form-data with PDF file and sender email

2. **PDF Parsing Module**:
   - Install pdf-parse: `npm install pdf-parse`
   - Create service to extract text from PDF
   - Implement basic regex patterns for common invoice fields:
     - Date: `/(\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{4}[-/]\d{1,2}[-/]\d{1,2})/`
     - Total: `/\$?\d+\.?\d{0,2}/`
     - Vendor: Extract from sender email or PDF content

3. **MongoDB Models**:
   - Vendor Map Schema:
     ```javascript
     {
       senderEmail: String,
       userId: ObjectId,
       fieldMappings: {
         date: { selector: String, confidence: Number },
         total: { selector: String, confidence: Number },
         vendor: { selector: String, confidence: Number },
         lineItems: { selector: String, confidence: Number }
       },
       spreadsheetId: String,
       columnMappings: {
         date: String, // e.g., "A"
         total: String, // e.g., "B"
         vendor: String,
         lineItems: String
       },
       createdAt: Date,
       updatedAt: Date
     }
     ```

4. **Google Sheets Integration**:
   - Install googleapis: `npm install googleapis`
   - Set up OAuth2 authentication
   - Create service to append rows to spreadsheet

### Step 3: Frontend Development (Next.js)
1. **Project Structure**:
   ```
   app/
   ├── layout.tsx
   ├── page.tsx (dashboard)
   ├── mapping/
   │   ├── [id]/page.tsx (mapping interface)
   │   └── page.tsx (list mappings)
   ├── api/
   │   ├── upload/route.ts (simulate email upload)
   │   └── mappings/route.ts (CRUD operations)
   components/
   ├── pdf-viewer.tsx
   ├── field-mapping.tsx
   ├── mapping-list.tsx
   └── ui/ (shadcn components)
   ```

2. **Dashboard Components**:
   - File upload component to simulate email forwarding
   - List of existing vendor mappings
   - Navigation to mapping interface

3. **Mapping Interface**:
   - PDF viewer (use react-pdf or pdfjs-dist)
   - Detected fields list (from backend extraction)
   - Spreadsheet column dropdowns
   - Drag-and-drop mapping interface
   - Save mapping button

4. **Shadcn/ui Setup**:
   ```bash
   npx shadcn-ui@latest init
   npx shadcn-ui@latest add button card input select textarea
   ```

### Step 4: Integration and Features
1. **Upload Flow**:
   - User uploads PDF → Backend extracts fields → Shows mapping interface if new vendor
   - If existing vendor → Auto-extracts and appends to spreadsheet

2. **Mapping Management**:
   - Create new mappings
   - Edit existing mappings
   - Delete mappings
   - Version control for mapping updates

3. **Error Handling**:
   - Low confidence notifications
   - Validation for required fields
   - Logging for debugging

### Step 5: Testing and Deployment
1. **Testing**:
   - Test with sample invoices
   - Verify extraction accuracy
   - Test mapping interface
   - Check spreadsheet integration

2. **Deployment**:
   - Deploy backend to Vercel/Netlify or server
   - Set up MongoDB database
   - Configure API keys and environment variables

### Step 6: Advanced Features (Optional)
1. OCR for scanned invoices (Tesseract.js)
2. Machine learning for better field detection
3. Multi-currency support
4. Batch processing
5. Analytics dashboard

### Development Tips
- Start with basic PDF text extraction
- Build the mapping interface early to validate UX
- Test with real invoice samples from different vendors
- Implement confidence scoring to handle extraction uncertainty
- Use TypeScript interfaces for type safety across frontend/backend

This step-by-step guide provides a foundation for building the PDF2Sheet Auto prototype. Focus on core functionality first, then add enhancements.
