import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { BillingEntry } from '../types';

/**
 * Generates a beautiful PDF report of the faturamento logs.
 */
export function exportToPDF(entries: BillingEntry[]) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Title Header banner
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 0, pageWidth, 35, 'F');
  
  // Draw decorative line
  doc.setFillColor(4, 120, 87); // emerald-700
  doc.rect(0, 35, pageWidth, 2, 'F');
  
  // Text inside title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text("Faturamento Diario por Placa", 15, 18);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Relatório financeiro emitido em: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}`, 15, 28);
  
  let y = 50;
  
  // Draw summary box
  doc.setFillColor(248, 250, 252); // grey-50
  doc.setDrawColor(226, 232, 240); // grey-200
  doc.rect(10, y, pageWidth - 20, 15, 'FD');
  
  const totalSum = entries.reduce((acc, curr) => acc + curr.amount, 0);
  const formattedTotal = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(totalSum);
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text("RESUMO FINANCEIRO DO PERÍODO SELECIONADO", 15, y + 6);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Total de Lançamentos: ${entries.length}`, 15, y + 11);
  doc.setFont('helvetica', 'bold');
  doc.text(`Valor Consolidado: ${formattedTotal}`, pageWidth - 80, y + 11);
  
  y += 25;
  
  // Table headers
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(10, y, pageWidth - 20, 8, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  
  doc.text("Data", 14, y + 5);
  doc.text("Placa", 35, y + 5);
  doc.text("Percurso (Rota)", 60, y + 5);
  doc.text("CT-e", 125, y + 5);
  doc.text("Valor faturado", pageWidth - 38, y + 5, { align: 'right' });
  
  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  
  // Loop records
  entries.forEach((e, idx) => {
    // Zebra stripes
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252); // slate-50
    } else {
      doc.setFillColor(255, 255, 255);
    }
    doc.rect(10, y, pageWidth - 20, 7.5, 'F');
    
    // Horizontal divider
    doc.setDrawColor(241, 245, 249); // slate-100
    doc.line(10, y + 7.5, pageWidth - 10, y + 7.5);
    
    doc.setTextColor(71, 85, 105); // slate-600
    
    // Format Date: YYYY-MM-DD -> DD/MM/YYYY
    const [year, month, day] = e.date.split('-');
    const formattedDate = `${day}/${month}/${year}`;
    doc.text(formattedDate, 14, y + 5);
    
    // Plate
    doc.setFont('courier', 'bold');
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text(e.plate, 35, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    
    // Percurso and CT-e
    const route = e.percurso || 'Não informado';
    doc.text(route.length > 36 ? route.substring(0, 34) + '...' : route, 60, y + 5);
    
    doc.text(e.cte || '—', 125, y + 5);
    
    // Amount faturado
    const singleBRL = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(e.amount);
    
    doc.setFont('helvetica', 'bold');
    doc.text(singleBRL, pageWidth - 14, y + 5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    
    y += 7.5;
    
    // Page breaking
    if (y > 270) {
      doc.addPage();
      y = 20;
      
      // Draw new headers
      doc.setFillColor(15, 23, 42); // slate-950
      doc.rect(10, y, pageWidth - 20, 8, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text("Data", 14, y + 5);
      doc.text("Placa", 35, y + 5);
      doc.text("Percurso (Rota)", 60, y + 5);
      doc.text("CT-e", 125, y + 5);
      doc.text("Valor faturado", pageWidth - 38, y + 5, { align: 'right' });
      
      y += 8;
      doc.setFont('helvetica', 'normal');
    }
  });
  
  // Save output
  doc.save(`faturamento_placas_${new Date().toISOString().split('T')[0]}.pdf`);
}

/**
 * Generates an Excel spreadsheet of the faturamento logs.
 */
export function exportToExcel(entries: BillingEntry[]) {
  const formattedData = entries.map(e => {
    const [year, month, day] = e.date.split('-');
    const formattedDate = `${day}/${month}/${year}`;
    
    return {
      "Data": formattedDate,
      "Placa": e.plate,
      "Percurso Realizado": e.percurso || 'Não informado',
      "CT-e": e.cte || 'Não informado',
      "Faturamento (R$)": e.amount,
      "Observações": e.description || ''
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  
  // Set explicit column widths based on content lengths
  const widths = [
    { wch: 12 }, // Data
    { wch: 12 }, // Placa
    { wch: 28 }, // Percurso
    { wch: 16 }, // CT-e
    { wch: 22 }, // Amount
    { wch: 35 }  // Comments
  ];
  worksheet['!cols'] = widths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Lançamentos de Placas");
  
  XLSX.writeFile(workbook, `faturamento_placas_${new Date().toISOString().split('T')[0]}.xlsx`);
}
