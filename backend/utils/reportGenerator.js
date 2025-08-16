const PDFDocument = require('pdfkit');

class ReportGenerator {
  
  // Generate student report card PDF
  static generateStudentReportCard(studentData, marksData, classData) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const buffers = [];
        
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });
        
        // Header
        doc.fontSize(20).text('SCHOOL MANAGEMENT SYSTEM', { align: 'center' });
        doc.fontSize(16).text('STUDENT REPORT CARD', { align: 'center' });
        doc.moveDown();
        
        // Student Information
        doc.fontSize(12);
        const studentInfo = [
          ['Student Name:', studentData.fullName],
          ['Enrollment Number:', studentData.enrollmentNumber],
          ['Class:', `${classData.grade}${classData.section}`],
          ['Academic Year:', classData.academicYear],
          ['Term:', marksData.term],
          ['Exam Type:', marksData.examType]
        ];
        
        let yPosition = doc.y;
        studentInfo.forEach(([label, value], index) => {
          if (index % 2 === 0) {
            doc.text(label, 50, yPosition, { width: 100, continued: true });
            doc.text(value, 150, yPosition, { width: 150 });
            yPosition += 20;
          } else {
            doc.text(label, 350, yPosition - 20, { width: 100, continued: true });
            doc.text(value, 450, yPosition - 20, { width: 150 });
          }
        });
        
        doc.moveDown();
        
        // Marks Table
        doc.fontSize(14).text('SUBJECT-WISE MARKS', { underline: true });
        doc.moveDown();
        
        // Table Header
        const tableTop = doc.y;
        const tableLeft = 50;
        const colWidths = [150, 80, 80, 80, 80, 60];
        const headers = ['Subject', 'Max Marks', 'Obtained', 'Percentage', 'Grade', 'Result'];
        
        doc.fontSize(10);
        let currentX = tableLeft;
        headers.forEach((header, i) => {
          doc.rect(currentX, tableTop, colWidths[i], 25).stroke();
          doc.text(header, currentX + 5, tableTop + 8, { 
            width: colWidths[i] - 10, 
            align: 'center' 
          });
          currentX += colWidths[i];
        });
        
        // Table Rows
        let currentY = tableTop + 25;
        let totalObtained = 0;
        let totalMax = 0;
        
        marksData.subjectMarks.forEach((subjectMark) => {
          currentX = tableLeft;
          const rowData = [
            subjectMark.subject.subjectName,
            subjectMark.maxMarks.toString(),
            subjectMark.marksObtained.toString(),
            `${subjectMark.percentage}%`,
            subjectMark.grade,
            subjectMark.isPassed ? 'Pass' : 'Fail'
          ];
          
          rowData.forEach((data, i) => {
            doc.rect(currentX, currentY, colWidths[i], 20).stroke();
            doc.text(data, currentX + 5, currentY + 5, { 
              width: colWidths[i] - 10, 
              align: i === 0 ? 'left' : 'center' 
            });
            currentX += colWidths[i];
          });
          
          currentY += 20;
          totalObtained += subjectMark.marksObtained;
          totalMax += subjectMark.maxMarks;
        });
        
        // Total Row
        currentX = tableLeft;
        const totalRowData = [
          'TOTAL',
          totalMax.toString(),
          totalObtained.toString(),
          `${marksData.overallPercentage}%`,
          marksData.overallGrade,
          marksData.overallPercentage >= 35 ? 'Pass' : 'Fail'
        ];
        
        totalRowData.forEach((data, i) => {
          doc.rect(currentX, currentY, colWidths[i], 20).stroke();
          doc.fontSize(10).fillColor('black');
          if (i === 0) doc.font('Helvetica-Bold');
          doc.text(data, currentX + 5, currentY + 5, { 
            width: colWidths[i] - 10, 
            align: i === 0 ? 'left' : 'center' 
          });
          doc.font('Helvetica');
          currentX += colWidths[i];
        });
        
        // Summary
        doc.moveDown(2);
        doc.fontSize(12);
        doc.text(`Overall Percentage: ${marksData.overallPercentage}%`);
        doc.text(`Overall Grade: ${marksData.overallGrade}`);
        doc.text(`Result: ${marksData.overallPercentage >= 35 ? 'PASS' : 'FAIL'}`);
        
        if (marksData.rank) {
          doc.text(`Class Rank: ${marksData.rank}`);
        }
        
        // Footer
        doc.moveDown(2);
        doc.fontSize(10);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center' });
        doc.text('This is a computer-generated document and does not require a signature.', { align: 'center' });
        
        doc.end();
        
      } catch (error) {
        reject(error);
      }
    });
  }
  
  // Generate class progress report PDF
  static generateClassProgressReport(classData, marksData, statistics) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50, layout: 'landscape' });
        const buffers = [];
        
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfData = Buffer.concat(buffers);
          resolve(pdfData);
        });
        
        // Header
        doc.fontSize(20).text('CLASS PROGRESS REPORT', { align: 'center' });
        doc.moveDown();
        
        // Class Information
        doc.fontSize(12);
        doc.text(`Class: ${classData.grade}${classData.section}`);
        doc.text(`Academic Year: ${classData.academicYear}`);
        doc.text(`Term: ${marksData[0]?.term || 'N/A'}`);
        doc.text(`Total Students: ${statistics.totalStudents}`);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`);
        doc.moveDown();
        
        // Subject-wise Statistics
        doc.fontSize(14).text('SUBJECT-WISE PERFORMANCE', { underline: true });
        doc.moveDown();
        
        // Statistics Table
        const tableTop = doc.y;
        const tableLeft = 50;
        const colWidths = [120, 80, 80, 80, 80, 80, 80];
        const headers = ['Subject', 'Max Marks', 'Highest', 'Lowest', 'Average', 'Pass Count', 'Pass %'];
        
        doc.fontSize(9);
        let currentX = tableLeft;
        headers.forEach((header, i) => {
          doc.rect(currentX, tableTop, colWidths[i], 25).stroke();
          doc.text(header, currentX + 5, tableTop + 8, { 
            width: colWidths[i] - 10, 
            align: 'center' 
          });
          currentX += colWidths[i];
        });
        
        // Statistics Rows
        let currentY = tableTop + 25;
        Object.entries(statistics.subjectStats).forEach(([code, stats]) => {
          currentX = tableLeft;
          const passPercentage = Math.round((stats.passCount / statistics.totalStudents) * 100);
          
          const rowData = [
            stats.subjectName,
            stats.maxMarks.toString(),
            stats.highest.toString(),
            stats.lowest.toString(),
            stats.average.toString(),
            stats.passCount.toString(),
            `${passPercentage}%`
          ];
          
          rowData.forEach((data, i) => {
            doc.rect(currentX, currentY, colWidths[i], 20).stroke();
            doc.text(data, currentX + 5, currentY + 5, { 
              width: colWidths[i] - 10, 
              align: i === 0 ? 'left' : 'center' 
            });
            currentX += colWidths[i];
          });
          
          currentY += 20;
        });
        
        // Add new page for student list if needed
        if (doc.y > 500) {
          doc.addPage();
        }
        
        doc.moveDown(2);
        doc.fontSize(14).text('STUDENT PERFORMANCE SUMMARY', { underline: true });
        doc.moveDown();
        
        // Student Summary Table
        const studentTableTop = doc.y;
        const studentColWidths = [40, 100, 120, 80, 80, 60, 60, 80];
        const studentHeaders = ['S.No', 'Enrollment', 'Name', 'Total', 'Percentage', 'Grade', 'Result', 'Rank'];
        
        doc.fontSize(9);
        currentX = tableLeft;
        studentHeaders.forEach((header, i) => {
          doc.rect(currentX, studentTableTop, studentColWidths[i], 25).stroke();
          doc.text(header, currentX + 5, studentTableTop + 8, { 
            width: studentColWidths[i] - 10, 
            align: 'center' 
          });
          currentX += studentColWidths[i];
        });
        
        // Student Rows
        currentY = studentTableTop + 25;
        marksData.forEach((mark, index) => {
          currentX = tableLeft;
          const rowData = [
            (index + 1).toString(),
            mark.student.enrollmentNumber,
            mark.student.fullName,
            `${mark.totalMarks}/${mark.maxTotalMarks}`,
            `${mark.overallPercentage}%`,
            mark.overallGrade,
            mark.overallPercentage >= 35 ? 'Pass' : 'Fail',
            mark.rank ? mark.rank.toString() : '-'
          ];
          
          rowData.forEach((data, i) => {
            doc.rect(currentX, currentY, studentColWidths[i], 20).stroke();
            doc.text(data, currentX + 5, currentY + 5, { 
              width: studentColWidths[i] - 10, 
              align: i === 2 ? 'left' : 'center' 
            });
            currentX += studentColWidths[i];
          });
          
          currentY += 20;
          
          // Add new page if needed
          if (currentY > 750) {
            doc.addPage();
            currentY = 50;
          }
        });
        
        doc.end();
        
      } catch (error) {
        reject(error);
      }
    });
  }
}

module.exports = ReportGenerator;
