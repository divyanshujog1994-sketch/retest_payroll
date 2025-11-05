const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const moment = require('moment');

class PDFService {
  /**
   * Generate salary slip PDF
   */
  async generateSalarySlip(worker, salaryData) {
    return new Promise((resolve, reject) => {
      try {
        // Ensure output directory exists
        const outputDir = path.join(__dirname, '../../uploads/salary-slips');
        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }

        const fileName = `salary_slip_${worker._id}_${salaryData.month}_${salaryData.year}.pdf`;
        const filePath = path.join(outputDir, fileName);

        // Create a document
        const doc = new PDFDocument({ margin: 50 });

        // Pipe the PDF into a file
        const writeStream = fs.createWriteStream(filePath);
        doc.pipe(writeStream);

        // Add company header
        doc
          .fontSize(20)
          .fillColor('#2c3e50')
          .text('SALARY SLIP', { align: 'center' })
          .moveDown();

        // Add a line
        doc
          .strokeColor('#3498db')
          .lineWidth(2)
          .moveTo(50, doc.y)
          .lineTo(550, doc.y)
          .stroke()
          .moveDown();

        // Employee details section
        doc
          .fontSize(12)
          .fillColor('#2c3e50')
          .text(`Employee Name: ${worker.name}`, { bold: true })
          .moveDown(0.5)
          .text(`Designation: ${worker.designation || 'N/A'}`)
          .moveDown(0.5)
          .text(`Phone: ${worker.phoneNumber}`)
          .moveDown(0.5)
          .text(`Month: ${salaryData.month} ${salaryData.year}`)
          .moveDown();

        // Add another line
        doc
          .strokeColor('#95a5a6')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(550, doc.y)
          .stroke()
          .moveDown();

        // Payment details section
        doc
          .fontSize(14)
          .fillColor('#27ae60')
          .text('Payment Details', { underline: true })
          .moveDown(0.5);

        doc
          .fontSize(12)
          .fillColor('#2c3e50')
          .text(`Gross Salary: ₹${salaryData.amount.toFixed(2)}`)
          .moveDown(0.5)
          .text(`Deductions: ₹0.00`)
          .moveDown(0.5);

        // Net salary in bold
        doc
          .fontSize(14)
          .fillColor('#27ae60')
          .text(`Net Salary: ₹${salaryData.amount.toFixed(2)}`, { bold: true })
          .moveDown();

        // Add another line
        doc
          .strokeColor('#95a5a6')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(550, doc.y)
          .stroke()
          .moveDown();

        // Payment info
        doc
          .fontSize(10)
          .fillColor('#7f8c8d')
          .text(`Payment Date: ${moment().format('DD MMM YYYY')}`)
          .moveDown(0.5)
          .text(`Generated on: ${moment().format('DD MMM YYYY, hh:mm A')}`)
          .moveDown(2);

        // Footer
        doc
          .fontSize(10)
          .fillColor('#95a5a6')
          .text('This is a computer-generated document and does not require a signature.', {
            align: 'center',
          });

        // Finalize the PDF
        doc.end();

        writeStream.on('finish', () => {
          resolve({
            success: true,
            filePath,
            fileName,
          });
        });

        writeStream.on('error', (error) => {
          reject(error);
        });
      } catch (error) {
        console.error('PDF generation error:', error);
        reject(error);
      }
    });
  }

  /**
   * Delete salary slip PDF
   */
  async deleteSalarySlip(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return { success: true };
      }
      return { success: false, error: 'File not found' };
    } catch (error) {
      console.error('PDF deletion error:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new PDFService();
