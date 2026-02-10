# SWMS Generator

Generates professional, branded Safe Work Method Statement (SWMS) PDF documents for high-risk construction work in Australia.

## The Problem

Safe Work Method Statements are legally required for high-risk construction work in Australia. Creating them manually is tedious and error-prone. Each document requires structured hazard identification, control measures mapped to the hierarchy of control, and sign-on sheets for worker acknowledgement.

## The Solution

Generates professional, branded SWMS documents as PDFs -- including sign-on sheets, plant SWMS, and working at heights SWMS. Pre-populated with standard hazards, controls, and compliance references. All documents are print-ready and include interactive form fields for on-site completion.

## How It Works

Built with Node.js and `pdf-lib`, the generator programmatically creates multi-page PDF documents featuring:

- **Complex multi-column table layouts** for tasks, hazards, and control measures
- **Interactive form fields** for site details, worker names, signatures, and dates
- **Checkbox grids** for high-risk construction work categories
- **Hierarchy of control reference** (Elimination through PPE) embedded in every SWMS
- **Automatic page management** with headers, footers, and page numbering across multi-page documents
- **Branding integration** via a JSON config file for company details, colors, and logo

### Document Types

| Command | Output |
|---|---|
| `npm run generate:sign-on` | SWMS Sign-On Sheet -- attendance register with 15 signature rows |
| `npm run generate:plant` | Plant SWMS -- covers site establishment, pre-start checks, and plant operation |
| `npm run generate:heights` | Working at Heights SWMS -- covers ladder transport, selection, inspection, setup, use, and maintenance |
| `npm run generate` | All of the above |

## Built With

- **Node.js** -- runtime
- **pdf-lib** -- PDF generation (no native dependencies, no headless browser)

## Context

Built for an electrical contracting business in Brisbane, Australia. Documents comply with the Queensland WHS Act and relevant Codes of Practice. The hazards and control measures are drawn from real-world trade experience and regulatory requirements for electrical contractors working on commercial and industrial sites.

## Setup

### Prerequisites

- Node.js 18+

### Installation

```bash
npm install
```

### Configuration

1. Edit `branding.json` with your company details (name, ABN, licence number, contact info, colors).
2. Place your company logo as `logo.jpg` in the project root.

### Usage

Generate all SWMS documents:

```bash
npm run generate
```

Generate individual documents:

```bash
npm run generate:sign-on
npm run generate:plant
npm run generate:heights
```

Generated PDFs are saved to the project directory. Open them in any PDF reader -- form fields are editable for on-site use.

### Programmatic Usage

The generator exports functions that can be imported into other scripts:

```javascript
import { generateSignOnSheet, generateSWMS } from './generate.js';

// Generate a sign-on sheet
await generateSignOnSheet({
  site: 'Your Site Name',
  responsibility: 'Your Company - Your Name',
  reviewDate: 'February 2026',
  outputPath: './output/sign-on.pdf'
});

// Generate a custom SWMS with your own tasks
await generateSWMS({
  swmsType: 'Custom Work Type',
  createdDate: '01/02/2026',
  highRiskWorks: ['Heights', 'Plant'],
  tasks: [
    {
      name: 'Task Name',
      hazards: ['Hazard 1', 'Hazard 2'],
      controls: ['Control measure 1', 'Control measure 2'],
      responsible: 'Workers'
    }
  ],
  outputPath: './output/custom-swms.pdf'
});
```

## License

MIT
