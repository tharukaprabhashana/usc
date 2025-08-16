const ExcelJS = require('exceljs');

class ExcelReportGenerator {
  
  // Generate student marks Excel report
  static async generateStudentMarksExcel(studentData, marksData, classData) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Student Report');
    
    // Set column widths
    worksheet.columns = [
      { header: 'Subject', key: 'subject', width: 25 },
      { header: 'Subject Code', key: 'subjectCode', width: 15 },
      { header: 'Max Marks', key: 'maxMarks', width: 12 },
      { header: 'Obtained Marks', key: 'obtainedMarks', width: 15 },
      { header: 'Percentage', key: 'percentage', width: 12 },
      { header: 'Grade', key: 'grade', width: 10 },
      { header: 'Result', key: 'result', width: 10 },
      { header: 'Remarks', key: 'remarks', width: 30 }
    ];
    
    // Add title and student info
    worksheet.mergeCells('A1:H1');
    worksheet.getCell('A1').value = 'STUDENT REPORT CARD';
    worksheet.getCell('A1').font = { size: 16, bold: true };
    worksheet.getCell('A1').alignment = { horizontal: 'center' };
    
    // Student information
    worksheet.addRow([]);
    worksheet.addRow(['Student Name:', studentData.fullName, '', '', 'Class:', `${classData.grade}${classData.section}`]);
    worksheet.addRow(['Enrollment No:', studentData.enrollmentNumber, '', '', 'Academic Year:', classData.academicYear]);
    worksheet.addRow(['Term:', marksData.term, '', '', 'Exam Type:', marksData.examType]);
    worksheet.addRow([]);
    
    // Headers row
    worksheet.addRow([
      'Subject', 'Subject Code', 'Max Marks', 'Obtained Marks', 
      'Percentage', 'Grade', 'Result', 'Remarks'
    ]);
    
    // Style headers
    const headerRow = worksheet.lastRow;
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }
    };
    
    // Add subject marks
    let totalObtained = 0;
    let totalMax = 0;
    
    marksData.subjectMarks.forEach(subjectMark => {
      worksheet.addRow([
        subjectMark.subject.subjectName,
        subjectMark.subject.subjectCode,
        subjectMark.maxMarks,
        subjectMark.marksObtained,
        `${subjectMark.percentage}%`,
        subjectMark.grade,
        subjectMark.isPassed ? 'Pass' : 'Fail',
        subjectMark.remarks || ''
      ]);
      
      totalObtained += subjectMark.marksObtained;
      totalMax += subjectMark.maxMarks;
    });
    
    // Add total row
    worksheet.addRow([]);
    const totalRow = worksheet.addRow([
      'TOTAL',
      '',
      totalMax,
      totalObtained,
      `${marksData.overallPercentage}%`,
      marksData.overallGrade,
      marksData.overallPercentage >= 35 ? 'Pass' : 'Fail',
      ''
    ]);
    
    totalRow.font = { bold: true };
    totalRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFFFFE0' }
    };
    
    // Add summary
    worksheet.addRow([]);
    worksheet.addRow(['SUMMARY']);
    worksheet.addRow(['Overall Percentage:', `${marksData.overallPercentage}%`]);
    worksheet.addRow(['Overall Grade:', marksData.overallGrade]);
    worksheet.addRow(['Final Result:', marksData.overallPercentage >= 35 ? 'PASS' : 'FAIL']);
    
    if (marksData.rank) {
      worksheet.addRow(['Class Rank:', marksData.rank]);
    }
    
    // Add borders
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });
    });
    
    return workbook;
  }
  
  // Generate class progress Excel report
  static async generateClassProgressExcel(classData, marksData, statistics) {
    const workbook = new ExcelJS.Workbook();
    
    // Summary Sheet
    const summarySheet = workbook.addWorksheet('Class Summary');
    
    // Class information
    summarySheet.mergeCells('A1:E1');
    summarySheet.getCell('A1').value = 'CLASS PROGRESS REPORT';
    summarySheet.getCell('A1').font = { size: 16, bold: true };
    summarySheet.getCell('A1').alignment = { horizontal: 'center' };
    
    summarySheet.addRow([]);
    summarySheet.addRow(['Class:', `${classData.grade}${classData.section}`]);
    summarySheet.addRow(['Academic Year:', classData.academicYear]);
    summarySheet.addRow(['Term:', marksData[0]?.term || 'N/A']);
    summarySheet.addRow(['Total Students:', statistics.totalStudents]);
    summarySheet.addRow(['Generated on:', new Date().toLocaleDateString()]);
    summarySheet.addRow([]);
    
    // Subject-wise statistics
    summarySheet.addRow(['SUBJECT-WISE PERFORMANCE']);
    summarySheet.addRow([
      'Subject', 'Max Marks', 'Highest', 'Lowest', 'Average', 'Pass Count', 'Pass %'
    ]);
    
    const headerRow = summarySheet.lastRow;
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }
    };
    
    Object.entries(statistics.subjectStats).forEach(([code, stats]) => {
      const passPercentage = Math.round((stats.passCount / statistics.totalStudents) * 100);
      summarySheet.addRow([
        stats.subjectName,
        stats.maxMarks,
        stats.highest,
        stats.lowest,
        stats.average,
        stats.passCount,
        `${passPercentage}%`
      ]);
    });
    
    // Student Details Sheet
    const studentsSheet = workbook.addWorksheet('Student Details');
    
    studentsSheet.columns = [
      { header: 'S.No', key: 'sno', width: 8 },
      { header: 'Enrollment No', key: 'enrollment', width: 15 },
      { header: 'Student Name', key: 'name', width: 25 },
      { header: 'Total Marks', key: 'total', width: 12 },
      { header: 'Max Marks', key: 'maxTotal', width: 12 },
      { header: 'Percentage', key: 'percentage', width: 12 },
      { header: 'Grade', key: 'grade', width: 10 },
      { header: 'Result', key: 'result', width: 10 },
      { header: 'Rank', key: 'rank', width: 8 }
    ];
    
    // Add headers
    const studentHeaderRow = studentsSheet.getRow(1);
    studentHeaderRow.font = { bold: true };
    studentHeaderRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }
    };
    
    // Add student data
    marksData.forEach((mark, index) => {
      studentsSheet.addRow({
        sno: index + 1,
        enrollment: mark.student.enrollmentNumber,
        name: mark.student.fullName,
        total: mark.totalMarks,
        maxTotal: mark.maxTotalMarks,
        percentage: `${mark.overallPercentage}%`,
        grade: mark.overallGrade,
        result: mark.overallPercentage >= 35 ? 'Pass' : 'Fail',
        rank: mark.rank || '-'
      });
    });
    
    // Subject-wise Details Sheet
    if (marksData.length > 0 && marksData[0].subjectMarks.length > 0) {
      const subjectSheet = workbook.addWorksheet('Subject-wise Marks');
      
      // Create dynamic columns based on subjects
      const subjects = marksData[0].subjectMarks.map(sm => sm.subject);
      const columns = [
        { header: 'S.No', key: 'sno', width: 8 },
        { header: 'Enrollment No', key: 'enrollment', width: 15 },
        { header: 'Student Name', key: 'name', width: 25 }
      ];
      
      subjects.forEach(subject => {
        columns.push({
          header: subject.subjectCode,
          key: subject.subjectCode,
          width: 12
        });
      });
      
      columns.push(
        { header: 'Total', key: 'total', width: 10 },
        { header: 'Percentage', key: 'percentage', width: 12 },
        { header: 'Grade', key: 'grade', width: 10 }
      );
      
      subjectSheet.columns = columns;
      
      // Style headers
      const subjectHeaderRow = subjectSheet.getRow(1);
      subjectHeaderRow.font = { bold: true };
      subjectHeaderRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' }
      };
      
      // Add student marks
      marksData.forEach((mark, index) => {
        const rowData = {
          sno: index + 1,
          enrollment: mark.student.enrollmentNumber,
          name: mark.student.fullName,
          total: mark.totalMarks,
          percentage: `${mark.overallPercentage}%`,
          grade: mark.overallGrade
        };
        
        mark.subjectMarks.forEach(subjectMark => {
          rowData[subjectMark.subject.subjectCode] = subjectMark.marksObtained;
        });
        
        subjectSheet.addRow(rowData);
      });
    }
    
    // Add borders to all sheets
    workbook.eachSheet(sheet => {
      sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell, colNumber) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      });
    });
    
    return workbook;
  }
  
  // Generate marks template for bulk upload
  static async generateMarksTemplate(classData, subjects, students) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Marks Entry Template');
    
    // Instructions
    worksheet.mergeCells('A1:J1');
    worksheet.getCell('A1').value = 'MARKS ENTRY TEMPLATE';
    worksheet.getCell('A1').font = { size: 16, bold: true };
    worksheet.getCell('A1').alignment = { horizontal: 'center' };
    
    worksheet.addRow([]);
    worksheet.mergeCells('A3:J3');
    worksheet.getCell('A3').value = 'Instructions: Fill in the marks for each student and subject. Do not modify the enrollment numbers or subject codes.';
    worksheet.getCell('A3').font = { italic: true };
    
    worksheet.addRow([]);
    worksheet.addRow(['Class:', `${classData.grade}${classData.section}`, 'Academic Year:', classData.academicYear]);
    worksheet.addRow([]);
    
    // Create dynamic columns
    const columns = [
      { header: 'Enrollment No', key: 'enrollment', width: 15 },
      { header: 'Student Name', key: 'name', width: 25 }
    ];
    
    subjects.forEach(subject => {
      columns.push({
        header: `${subject.subjectCode}\n(Max: ${subject.maxMarks})`,
        key: subject.subjectCode,
        width: 15
      });
    });
    
    worksheet.columns = columns;
    
    // Style headers
    const headerRow = worksheet.getRow(6);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }
    };
    headerRow.alignment = { wrapText: true, horizontal: 'center' };
    
    // Add student rows
    students.forEach(student => {
      const rowData = {
        enrollment: student.enrollmentNumber,
        name: student.fullName
      };
      
      subjects.forEach(subject => {
        rowData[subject.subjectCode] = ''; // Empty cell for marks entry
      });
      
      worksheet.addRow(rowData);
    });
    
    // Add data validation for marks columns
    subjects.forEach((subject, index) => {
      const columnLetter = String.fromCharCode(67 + index); // Starting from column C
      const dataValidation = {
        type: 'whole',
        operator: 'between',
        formula1: 0,
        formula2: subject.maxMarks,
        showErrorMessage: true,
        errorTitle: 'Invalid Marks',
        error: `Marks must be between 0 and ${subject.maxMarks}`
      };
      
      for (let row = 7; row <= 6 + students.length; row++) {
        worksheet.getCell(`${columnLetter}${row}`).dataValidation = dataValidation;
      }
    });
    
    return workbook;
  }
}

module.exports = ExcelReportGenerator;
