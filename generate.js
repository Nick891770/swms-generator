import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load branding config
const branding = JSON.parse(
  fs.readFileSync(path.join(__dirname, './branding.json'), 'utf8')
);

// Convert hex color to RGB (0-1 range)
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255
  } : { r: 0, g: 0, b: 0 };
}

// Brand colors from branding.json
const colors = {
  black: hexToRgb(branding.colors.primary.black),
  blue: hexToRgb(branding.colors.primary.blue),
  blueDark: hexToRgb(branding.colors.primary.blueDark),
  blueLight: hexToRgb(branding.colors.primary.blueLight),
  grey: { r: 0.4, g: 0.4, b: 0.4 },
  lightGrey: { r: 0.9, g: 0.9, b: 0.9 },
  white: { r: 1, g: 1, b: 1 }
};

// A4 dimensions
const pageWidth = 841.89;  // Landscape
const pageHeight = 595.28;
const margin = 30;
const contentWidth = pageWidth - (margin * 2);

// Helper to wrap text
function wrapText(text, font, fontSize, maxWidth) {
  // Handle newlines by splitting first
  const paragraphs = text.split('\n');
  const allLines = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.split(' ');
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const testWidth = font.widthOfTextAtSize(testLine, fontSize);

      if (testWidth <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) allLines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) allLines.push(currentLine);
  }

  return allLines;
}

// ============ SWMS SIGN-ON SHEET ============
export async function generateSignOnSheet(options = {}) {
  const {
    site = 'Project Site Name',
    responsibility = 'Your Company Name Pty Ltd - Your Name',
    jobType = 'Maintenance',
    swmsSignedOn = 'Working at heights (portable ladder), Use of plant and live testing electrical equipment',
    reviewDate = 'January 2026',
    outputPath = null
  } = options;

  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Load and embed logo
  const logoPath = path.join(__dirname, './logo.jpg');
  const logoBytes = fs.readFileSync(logoPath);
  const logoImage = await pdfDoc.embedJpg(logoBytes);

  // Portrait for sign-on sheet
  const page = pdfDoc.addPage([595.28, 841.89]);
  const form = pdfDoc.getForm();
  let yPos = 841.89 - 40;

  // Header: Logo on left, Title on right
  const logoScale = 0.025;
  const scaledLogo = logoImage.scale(logoScale);
  page.drawImage(logoImage, {
    x: margin,
    y: yPos - scaledLogo.height + 15,
    width: scaledLogo.width,
    height: scaledLogo.height
  });

  // Title
  page.drawText('SWMS SIGN-ON SHEET', {
    x: margin + scaledLogo.width + 20,
    y: yPos,
    size: 22,
    font: fontBold,
    color: rgb(colors.black.r, colors.black.g, colors.black.b)
  });

  page.drawText(`Review Date: ${reviewDate}`, {
    x: margin + scaledLogo.width + 20,
    y: yPos - 20,
    size: 11,
    font: fontRegular,
    color: rgb(colors.grey.r, colors.grey.g, colors.grey.b)
  });

  yPos -= Math.max(scaledLogo.height, 50) + 5;

  // Horizontal line separator
  page.drawLine({
    start: { x: margin, y: yPos + 10 },
    end: { x: 595.28 - margin, y: yPos + 10 },
    thickness: 1,
    color: rgb(colors.lightGrey.r, colors.lightGrey.g, colors.lightGrey.b)
  });

  yPos -= 15;

  // Info fields with consistent alignment
  const labelX = margin;
  const valueX = margin + 120;
  const fieldWidth = 595.28 - margin - valueX - 10;

  // Site
  page.drawText('Site:', { x: labelX, y: yPos, size: 10, font: fontBold, color: rgb(colors.black.r, colors.black.g, colors.black.b) });
  const siteField = form.createTextField('site');
  siteField.setText(site);
  siteField.addToPage(page, { x: valueX, y: yPos - 4, width: fieldWidth, height: 18, borderWidth: 1 });
  yPos -= 28;

  // Responsibility
  page.drawText('Responsibility of:', { x: labelX, y: yPos, size: 10, font: fontBold, color: rgb(colors.black.r, colors.black.g, colors.black.b) });
  const respField = form.createTextField('responsibility');
  respField.setText(responsibility);
  respField.addToPage(page, { x: valueX, y: yPos - 4, width: fieldWidth, height: 18, borderWidth: 1 });
  yPos -= 28;

  // Job Type
  page.drawText('Job Type:', { x: labelX, y: yPos, size: 10, font: fontBold, color: rgb(colors.black.r, colors.black.g, colors.black.b) });
  const jobField = form.createTextField('job_type');
  jobField.setText(jobType);
  jobField.addToPage(page, { x: valueX, y: yPos - 4, width: fieldWidth, height: 18, borderWidth: 1 });
  yPos -= 28;

  // SWMS Signed On
  page.drawText('SWMS signed on:', { x: labelX, y: yPos, size: 10, font: fontBold, color: rgb(colors.black.r, colors.black.g, colors.black.b) });
  const swmsField = form.createTextField('swms_signed_on');
  swmsField.setText(swmsSignedOn);
  swmsField.addToPage(page, { x: valueX, y: yPos - 4, width: fieldWidth, height: 18, borderWidth: 1 });
  yPos -= 40;

  // Employee Attendance section
  page.drawText('EMPLOYEE / CONTRACTOR ATTENDANCE', {
    x: margin,
    y: yPos,
    size: 12,
    font: fontBold,
    color: rgb(colors.blueDark.r, colors.blueDark.g, colors.blueDark.b)
  });
  yPos -= 25;

  // Table headers
  const nameColX = margin;
  const sigColX = margin + 200;
  const dateColX = margin + 420;
  const nameColWidth = 190;
  const sigColWidth = 210;
  const dateColWidth = 100;

  page.drawText('Name', { x: nameColX, y: yPos, size: 10, font: fontBold, color: rgb(colors.black.r, colors.black.g, colors.black.b) });
  page.drawText('Signature', { x: sigColX, y: yPos, size: 10, font: fontBold, color: rgb(colors.black.r, colors.black.g, colors.black.b) });
  page.drawText('Date', { x: dateColX, y: yPos, size: 10, font: fontBold, color: rgb(colors.black.r, colors.black.g, colors.black.b) });
  yPos -= 20;

  // 15 rows of attendees
  for (let row = 0; row < 15; row++) {
    const rowY = yPos - (row * 28);

    const nameField = form.createTextField(`name_${row + 1}`);
    nameField.addToPage(page, { x: nameColX, y: rowY - 4, width: nameColWidth, height: 22, borderWidth: 1 });

    const sigField = form.createTextField(`sig_${row + 1}`);
    sigField.addToPage(page, { x: sigColX, y: rowY - 4, width: sigColWidth, height: 22, borderWidth: 1 });

    const dateField = form.createTextField(`date_${row + 1}`);
    dateField.addToPage(page, { x: dateColX, y: rowY - 4, width: dateColWidth, height: 22, borderWidth: 1 });
  }

  // Footer
  const generatedDate = new Date().toISOString().split('T')[0];
  const footerText = `${branding.company.name} | Licence: ${branding.company.contractorLicence} | Generated: ${generatedDate}`;
  page.drawText(footerText, {
    x: margin,
    y: 25,
    size: 8,
    font: fontRegular,
    color: rgb(colors.grey.r, colors.grey.g, colors.grey.b)
  });

  page.drawText('Page 1 of 1', {
    x: 595.28 - margin - 45,
    y: 25,
    size: 8,
    font: fontRegular,
    color: rgb(colors.grey.r, colors.grey.g, colors.grey.b)
  });

  const pdfBytes = await pdfDoc.save();

  if (outputPath) {
    fs.writeFileSync(outputPath, pdfBytes);
    console.log(`PDF saved to: ${outputPath}`);
  }

  return pdfBytes;
}

// ============ SWMS DOCUMENT (Plant or Working at Heights) ============
export async function generateSWMS(options = {}) {
  const {
    title = 'SAFE WORK METHOD STATEMENT',
    swmsType = 'Plant',
    createdDate = '01/01/2026',
    reviewedDate = 'January 2026',
    companyName = branding.company.name,
    companyContact = 'Your Name',
    phoneNumber = branding.company.contact.phone,
    projectTitle = '',
    projectAddress = '',
    workActivity = '',
    workplaceLocation = '',
    projectManager = '',
    workSupervisor = 'Your Name',
    highRiskWorks = [],
    tasks = [],
    outputPath = null
  } = options;

  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Load and embed logo
  const logoPath = path.join(__dirname, './logo.jpg');
  const logoBytes = fs.readFileSync(logoPath);
  const logoImage = await pdfDoc.embedJpg(logoBytes);

  const pages = [];
  let currentPage = null;
  let yPos = 0;

  function addPage() {
    currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
    pages.push(currentPage);
    yPos = pageHeight - 30;
    return currentPage;
  }

  function drawHeader() {
    const logoScale = 0.02;
    const scaledLogo = logoImage.scale(logoScale);
    currentPage.drawImage(logoImage, {
      x: margin,
      y: yPos - scaledLogo.height + 10,
      width: scaledLogo.width,
      height: scaledLogo.height
    });

    // Title on right side
    const titleText = `SWMS - ${swmsType} - Created: ${createdDate}`;
    const titleWidth = fontBold.widthOfTextAtSize(titleText, 11);
    currentPage.drawText(titleText, {
      x: pageWidth - margin - titleWidth,
      y: yPos - 5,
      size: 11,
      font: fontBold,
      color: rgb(colors.black.r, colors.black.g, colors.black.b)
    });

    yPos -= Math.max(scaledLogo.height, 30) + 10;
  }

  function drawSectionHeader(text, bgColor = colors.grey) {
    currentPage.drawRectangle({
      x: margin,
      y: yPos - 12,
      width: contentWidth,
      height: 16,
      color: rgb(bgColor.r, bgColor.g, bgColor.b)
    });
    currentPage.drawText(text, {
      x: margin + 5,
      y: yPos - 8,
      size: 9,
      font: fontBold,
      color: rgb(colors.white.r, colors.white.g, colors.white.b)
    });
    yPos -= 20;
  }

  function drawTableRow(cells, widths, isHeader = false, rowHeight = 20) {
    let xPos = margin;
    const font = isHeader ? fontBold : fontRegular;
    const bgColor = isHeader ? colors.lightGrey : null;

    if (bgColor) {
      currentPage.drawRectangle({
        x: margin,
        y: yPos - rowHeight + 4,
        width: contentWidth,
        height: rowHeight,
        color: rgb(bgColor.r, bgColor.g, bgColor.b)
      });
    }

    // Draw cell borders
    let cellX = margin;
    for (let i = 0; i < widths.length; i++) {
      currentPage.drawRectangle({
        x: cellX,
        y: yPos - rowHeight + 4,
        width: widths[i],
        height: rowHeight,
        borderColor: rgb(colors.grey.r, colors.grey.g, colors.grey.b),
        borderWidth: 0.5
      });
      cellX += widths[i];
    }

    // Draw text
    for (let i = 0; i < cells.length; i++) {
      const cellText = cells[i] || '';
      const lines = wrapText(cellText, font, 8, widths[i] - 10);
      let lineY = yPos - 4;
      for (const line of lines.slice(0, 2)) {
        currentPage.drawText(line, {
          x: xPos + 5,
          y: lineY,
          size: 8,
          font: font,
          color: rgb(colors.black.r, colors.black.g, colors.black.b)
        });
        lineY -= 10;
      }
      xPos += widths[i];
    }

    yPos -= rowHeight;
  }

  function drawFooter(pageNum, totalPages) {
    const footerY = 15;
    const footerText = `SWMS - ${swmsType} Reviewed ${reviewedDate}`;
    currentPage.drawText(footerText, {
      x: margin,
      y: footerY,
      size: 8,
      font: fontRegular,
      color: rgb(colors.grey.r, colors.grey.g, colors.grey.b)
    });

    currentPage.drawText(`Page ${pageNum} | ${totalPages}`, {
      x: pageWidth - margin - 50,
      y: footerY,
      size: 8,
      font: fontRegular,
      color: rgb(colors.grey.r, colors.grey.g, colors.grey.b)
    });
  }

  // ============ PAGE 1 ============
  addPage();
  drawHeader();

  // Company Information
  drawSectionHeader('Company Information');

  const infoWidths = [150, 200, 150, contentWidth - 500];
  drawTableRow(['Company Name', companyName, 'Company Contact', companyContact], infoWidths);
  drawTableRow(['', '', 'Phone Number', phoneNumber], infoWidths);

  yPos -= 5;

  // Activity Information
  drawSectionHeader('Activity Information');

  drawTableRow(['Project Title', projectTitle, 'Project Address', projectAddress], infoWidths);
  drawTableRow(['Work activity (Job description)', workActivity, 'Workplace location', workplaceLocation], infoWidths);
  drawTableRow(['Project Manager', projectManager, 'Work Supervisor', workSupervisor], infoWidths);

  yPos -= 10;

  // High Risk Construction Works
  currentPage.drawText('If works being completed are considered High Risk Construction Works, please tick relevant title below', {
    x: margin,
    y: yPos,
    size: 8,
    font: fontRegular,
    color: rgb(colors.black.r, colors.black.g, colors.black.b)
  });
  yPos -= 15;

  const riskCategories = [
    'Asbestos', 'Confined Space', 'Demolition and Dismantling', 'Excavation and Trenching',
    'Hazardous Substance', 'Heights', 'Plant', 'Working on or Near Overhead Powerlines',
    'Working on or Near Roads', 'Working on or near Energised Electrical Installations'
  ];

  const riskColWidth = contentWidth / 10;
  let riskX = margin;

  // Header row
  for (const cat of riskCategories) {
    const lines = wrapText(cat, fontRegular, 7, riskColWidth - 4);
    let lineY = yPos;
    for (const line of lines.slice(0, 2)) {
      currentPage.drawText(line, {
        x: riskX + 2,
        y: lineY,
        size: 7,
        font: fontRegular,
        color: rgb(colors.black.r, colors.black.g, colors.black.b)
      });
      lineY -= 9;
    }
    riskX += riskColWidth;
  }
  yPos -= 25;

  // Checkbox row
  riskX = margin;
  for (const cat of riskCategories) {
    const isChecked = highRiskWorks.includes(cat);
    currentPage.drawRectangle({
      x: riskX + (riskColWidth / 2) - 6,
      y: yPos - 2,
      width: 12,
      height: 12,
      borderColor: rgb(colors.black.r, colors.black.g, colors.black.b),
      borderWidth: 1
    });
    if (isChecked) {
      currentPage.drawText('X', {
        x: riskX + (riskColWidth / 2) - 3,
        y: yPos,
        size: 10,
        font: fontBold,
        color: rgb(colors.blueDark.r, colors.blueDark.g, colors.blueDark.b)
      });
    }
    riskX += riskColWidth;
  }
  yPos -= 20;

  // Hierarchy of Control
  drawSectionHeader('Hierarchy of Control');

  const controlHeaders = ['1. Elimination', '2. Substitution', '3. Isolate', '4. Engineering', '5. Administrative', '6. PPE'];
  const controlWidth = contentWidth / 6;
  let controlX = margin;

  // Draw header boxes
  for (const header of controlHeaders) {
    currentPage.drawRectangle({
      x: controlX,
      y: yPos - 16,
      width: controlWidth,
      height: 20,
      borderColor: rgb(colors.black.r, colors.black.g, colors.black.b),
      borderWidth: 1,
      color: rgb(colors.lightGrey.r, colors.lightGrey.g, colors.lightGrey.b)
    });
    currentPage.drawText(header, {
      x: controlX + 5,
      y: yPos - 10,
      size: 9,
      font: fontBold,
      color: rgb(colors.black.r, colors.black.g, colors.black.b)
    });
    controlX += controlWidth;
  }
  yPos -= 25;

  // Arrow indicator
  currentPage.drawText('Highest and most effective control', {
    x: margin,
    y: yPos,
    size: 7,
    font: fontRegular,
    color: rgb(colors.blueDark.r, colors.blueDark.g, colors.blueDark.b)
  });
  currentPage.drawText('>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>', {
    x: margin + 120,
    y: yPos,
    size: 7,
    font: fontRegular,
    color: rgb(colors.blueDark.r, colors.blueDark.g, colors.blueDark.b)
  });
  currentPage.drawText('Lowest and least effective', {
    x: pageWidth - margin - 100,
    y: yPos,
    size: 7,
    font: fontRegular,
    color: rgb(colors.blueDark.r, colors.blueDark.g, colors.blueDark.b)
  });
  yPos -= 15;

  // Control descriptions
  const controlDescs = [
    'Eliminate the hazard and associated risk',
    'Substitute with a less hazard material, process or equipment',
    'Physically separate the source of harm from people by distance or using barriers',
    'Design or redesign equipment or work process',
    'Introduce work methods, procedures, instruction, information and training',
    'Use appropriate Personal Protective Equipment'
  ];

  controlX = margin;
  for (const desc of controlDescs) {
    currentPage.drawRectangle({
      x: controlX,
      y: yPos - 35,
      width: controlWidth,
      height: 40,
      borderColor: rgb(colors.black.r, colors.black.g, colors.black.b),
      borderWidth: 0.5
    });
    const lines = wrapText(desc, fontRegular, 7, controlWidth - 8);
    let lineY = yPos - 5;
    for (const line of lines.slice(0, 4)) {
      currentPage.drawText(line, {
        x: controlX + 4,
        y: lineY,
        size: 7,
        font: fontRegular,
        color: rgb(colors.black.r, colors.black.g, colors.black.b)
      });
      lineY -= 9;
    }
    controlX += controlWidth;
  }

  // ============ PAGE 2+ - Tasks Table ============
  if (tasks.length > 0) {
    addPage();
    drawHeader();

    // Control measures note
    currentPage.drawText('Control measures must be selected to eliminate the risk, which is the most effective control. If this is not reasonably practicable, must minimise the risk by working through the other alternatives in the hierarchy.', {
      x: margin,
      y: yPos,
      size: 7,
      font: fontRegular,
      color: rgb(colors.blueDark.r, colors.blueDark.g, colors.blueDark.b)
    });
    yPos -= 15;

    // Table headers
    const taskWidths = [150, 180, 350, 101.89];
    drawTableRow(
      ['TASKS INVOLVED', 'POTENTIAL HAZARDS AND RISKS', 'CONTROL MEASURES', 'PERSON RESPONSIBLE'],
      taskWidths,
      true,
      25
    );

    // Task rows
    for (const task of tasks) {
      if (yPos < 80) {
        addPage();
        drawHeader();
        currentPage.drawText('Control measures must be selected to eliminate the risk, which is the most effective control. If this is not reasonably practicable, must minimise the risk by working through the other alternatives in the hierarchy.', {
          x: margin,
          y: yPos,
          size: 7,
          font: fontRegular,
          color: rgb(colors.blueDark.r, colors.blueDark.g, colors.blueDark.b)
        });
        yPos -= 15;
        drawTableRow(
          ['TASKS INVOLVED', 'POTENTIAL HAZARDS AND RISKS', 'CONTROL MEASURES', 'PERSON RESPONSIBLE'],
          taskWidths,
          true,
          25
        );
      }

      // Calculate row height based on content
      const hazardText = task.hazards ? task.hazards.map(h => `• ${h}`).join('\n') : '';
      const controlText = task.controls ? task.controls.map(c => `• ${c}`).join('\n') : '';
      const maxLines = Math.max(
        task.hazards?.length || 1,
        task.controls?.length || 1
      );
      const rowHeight = Math.max(25, maxLines * 12 + 10);

      // Draw task row with multiple hazards/controls
      let cellX = margin;
      const cellYStart = yPos;

      // Draw borders for all cells
      for (const width of taskWidths) {
        currentPage.drawRectangle({
          x: cellX,
          y: yPos - rowHeight + 4,
          width: width,
          height: rowHeight,
          borderColor: rgb(colors.grey.r, colors.grey.g, colors.grey.b),
          borderWidth: 0.5
        });
        cellX += width;
      }

      // Task name
      currentPage.drawText(task.name || '', {
        x: margin + 5,
        y: yPos - 10,
        size: 8,
        font: fontBold,
        color: rgb(colors.black.r, colors.black.g, colors.black.b)
      });

      // Hazards
      let hazardY = yPos - 10;
      for (const hazard of (task.hazards || [])) {
        const lines = wrapText(`• ${hazard}`, fontRegular, 8, taskWidths[1] - 10);
        for (const line of lines) {
          if (hazardY > yPos - rowHeight + 8) {
            currentPage.drawText(line, {
              x: margin + taskWidths[0] + 5,
              y: hazardY,
              size: 8,
              font: fontRegular,
              color: rgb(colors.black.r, colors.black.g, colors.black.b)
            });
            hazardY -= 10;
          }
        }
      }

      // Controls
      let controlY = yPos - 10;
      for (const control of (task.controls || [])) {
        const lines = wrapText(`• ${control}`, fontRegular, 8, taskWidths[2] - 10);
        for (const line of lines) {
          if (controlY > yPos - rowHeight + 8) {
            currentPage.drawText(line, {
              x: margin + taskWidths[0] + taskWidths[1] + 5,
              y: controlY,
              size: 8,
              font: fontRegular,
              color: rgb(colors.black.r, colors.black.g, colors.black.b)
            });
            controlY -= 10;
          }
        }
      }

      // Responsible
      currentPage.drawText(task.responsible || 'Workers', {
        x: margin + taskWidths[0] + taskWidths[1] + taskWidths[2] + 5,
        y: yPos - 10,
        size: 8,
        font: fontRegular,
        color: rgb(colors.black.r, colors.black.g, colors.black.b)
      });

      yPos -= rowHeight;
    }

    // Note at bottom
    yPos -= 10;
    currentPage.drawText('SWMS shall be signed on separate sign on sheet', {
      x: margin,
      y: yPos,
      size: 9,
      font: fontRegular,
      color: rgb(colors.black.r, colors.black.g, colors.black.b)
    });
  }

  // Add footers to all pages
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i++) {
    currentPage = pages[i];
    drawFooter(i + 1, totalPages);
  }

  const pdfBytes = await pdfDoc.save();

  if (outputPath) {
    fs.writeFileSync(outputPath, pdfBytes);
    console.log(`PDF saved to: ${outputPath}`);
  }

  return pdfBytes;
}

// Plant SWMS tasks data
const plantTasks = [
  {
    name: 'Site Establishment',
    hazards: ['Plant rollover during loading/unloading', 'Crushing, striking personnel during loading/unloading', 'Risk to public/other trades'],
    controls: [
      'Assess ground conditions - floats parked on firm level ground',
      'Competent operators only using plant',
      'No personnel on truck deck',
      'Spotters used where required',
      'Experienced personnel only in immediate area',
      'Traffic controllers in attendance when required',
      'Competent person to direct public',
      'Exclusion zones barricaded'
    ],
    responsible: 'Plant Operator'
  },
  {
    name: 'Pre-start',
    hazards: ['Plant failure/breakdown'],
    controls: ['Plant maintenance records current', 'Pre-start checks filled in before plant operation'],
    responsible: 'Plant Operator'
  },
  {
    name: 'Plant Operation',
    hazards: ['Personnel/equipment/structures struck by plant', 'Personal struck by site vehicles', 'Plant rollovers', 'Personnel/equipment hit by falling objects'],
    controls: [
      'Qualified operators/supervised trainees on plant at all times',
      'Ensure sufficient area for plant operation',
      'All personnel to wear high visibility clothing',
      'Warning devices on plant in good order and activated',
      'Roadways/travel areas for plant kept clear of pedestrians',
      'Site personnel alert operator when within 3 metres of plant',
      'Road rules/speed limits obeyed at all times',
      'Traffic control in place if required',
      'Assess ground conditions prior to operating plant',
      'Trenches/excavations barricaded',
      'Plant utilised in accordance with manufacturer\'s instructions',
      'Only level loads in trucks/dumpers',
      'Personnel to stay clear of swing zone',
      'When craning, qualified dogger directing loads'
    ],
    responsible: 'Plant Operator'
  }
];

// Working at Heights tasks data
const heightsTasks = [
  {
    name: 'Transport of ladders on vehicle',
    hazards: ['Strains or sprains and musculoskeletal injury'],
    controls: ['Consider a two person lift to move ladder over 20kg including extension ladders. Ensure the ladder/ladders is/are firmly secured into the slide racks on the vehicle and tied off.'],
    responsible: 'Workers'
  },
  {
    name: 'Selecting the right type of ladder',
    hazards: ['Ladder not suitable for work type', 'Electric shock'],
    controls: [
      'Use industrial standard ladders only, never use non-conforming or domestic ladders',
      'Make sure that the working platform is of proper height for work to be carried out',
      'Ensure ladders have load rating of at least 120kg',
      'Use non-conductive ladders (i.e. fibreglass) when working with conductive hazards'
    ],
    responsible: 'Workers'
  },
  {
    name: 'Inspection of ladder',
    hazards: ['Damaged ladder', 'Slips or falls'],
    controls: [
      'Check that the rungs are in good condition, and not loose or missing',
      'Feet of ladders must be non-slip and in good condition',
      'Damaged ladders to be marked or tagged and taken out of service',
      'Inspect the entire platform surface for defects or foreign matter',
      'Stiles must be free from grease, oil, dirt that could be slippery',
      'Ladder must have all rivets, screws and fasteners intact',
      'Visually inspect rails around the platform',
      'Platform ladders must have non-slip caps fitted to all feet'
    ],
    responsible: 'Workers'
  },
  {
    name: 'Setting up ladder',
    hazards: ['Falling from height', 'Unstable or uneven ground surfaces', 'Electric shock'],
    controls: [
      'Ladders should always be set up on a firm, clean, level surface',
      'Ladder is secured against displacement at the top, bottom or both',
      'Place ladder at an angle of ratio 4:1 (every 4m up, ladder extends 1m outwards)',
      'Ladders must be placed clear of overhead powerlines',
      'If ladder is placed near a doorway, the door should be blocked open or locked closed',
      'Ensure extension ladders extend 1m above where access is required'
    ],
    responsible: 'Workers'
  },
  {
    name: 'Use of ladder',
    hazards: ['Falling from heights', 'Object or tool falling', 'Electric shock', 'Musculoskeletal injuries', 'Fatigue'],
    controls: [
      'Slip resistant shoes are worn',
      'Place ladder as close as possible to work',
      'Avoid over-reaching or leaning over',
      'Use a tool belt or side pouch where possible',
      'Maintain three points of contact while working on ladder',
      'Worker must face the ladder at all times',
      'No one else is on the ladder except the worker',
      'Never stand on a rung closer to 900mm to the top',
      'Do not use tools that require a high degree of leverage',
      'Allow breaks for tasks that require more than a few hours',
      'Test before you touch any electrical equipment'
    ],
    responsible: 'Workers'
  },
  {
    name: 'Ladder Maintenance',
    hazards: ['Damaged ladders'],
    controls: [
      'Replace or repair ladders with twisted, bent, kinked or cracked stiles',
      'Replace ladders with missing, worn, damaged or loose rungs',
      'Ladders should not be painted - safety information may be obscured',
      'Ladders must be inspected every 6 months as a minimum'
    ],
    responsible: 'Workers'
  }
];

// CLI usage
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const type = process.argv[2] || 'all';

  if (type === 'sign-on' || type === 'all') {
    const signOnPath = path.join(__dirname, 'SWMS_SignOn_Sheet.pdf');
    await generateSignOnSheet({
      reviewDate: 'January 2026',
      outputPath: signOnPath
    });
  }

  if (type === 'plant' || type === 'all') {
    const plantPath = path.join(__dirname, 'SWMS_Plant.pdf');
    await generateSWMS({
      swmsType: 'Plant',
      createdDate: '01/01/2026',
      reviewedDate: 'January 2026',
      highRiskWorks: ['Plant', 'Working on or near Energised Electrical Installations'],
      tasks: plantTasks,
      outputPath: plantPath
    });
  }

  if (type === 'heights' || type === 'all') {
    const heightsPath = path.join(__dirname, 'SWMS_Working_at_Heights_Portable_Ladders.pdf');
    await generateSWMS({
      swmsType: 'Working at Heights - Portable Ladders',
      createdDate: '01/01/2026',
      reviewedDate: 'January 2026',
      highRiskWorks: ['Heights', 'Working on or near Energised Electrical Installations'],
      tasks: heightsTasks,
      outputPath: heightsPath
    });
  }

  console.log('SWMS documents generated successfully!');
}
