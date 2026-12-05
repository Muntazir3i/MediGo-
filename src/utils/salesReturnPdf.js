import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const money = (value) => `₹ ${(Number(value) || 0).toFixed(2)}`;
const PACK_PATTERN = /^(PACK|PACKS|STRIP|STRIPS|BOX|BOXES|BOTTLE|BOTTLES|PIECE|PIECES|UNIT|UNITS)$/i;

const formatDate = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return String(value || '');
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatTime = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const unitPriceForDisplay = (item) => {
  const unitsPerPack = Math.max(1, Number(item.unitsPerPack) || 1);
  const packPrice = Number(item.unitPrice) || 0;
  return PACK_PATTERN.test(String(item.saleUnit || 'PACK'))
    ? packPrice
    : packPrice / unitsPerPack;
};

const refundMethodLabel = (value) => {
  const method = String(value || 'cash').toLowerCase();
  if (method === 'upi') return 'UPI';
  if (method === 'card') return 'Card';
  if (method === 'credit') return 'Customer credit';
  if (method === 'none') return 'No refund';
  return 'Cash';
};

/**
 * Customer credit note / sales return PDF.
 */
export const generateSalesReturnPdf = ({
  returnNumber = '',
  date = new Date().toISOString(),
  invoiceNumber = '',
  customer = {},
  reason = '',
  refundMethod = 'cash',
  refundReference = '',
  items = [],
  subtotal = 0,
  totalDiscount = 0,
  totalGst = 0,
  total = 0,
  shop = {},
}) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const right = pageWidth - margin;

  const shopName = shop.shopName || 'SAABIT PHARMACY';
  const contactBits = [
    shop.drugLicenceNumber ? `Drug Licence: ${shop.drugLicenceNumber}` : '',
    shop.phone ? `Phone: ${shop.phone}` : '',
    shop.gstin ? `GSTIN: ${shop.gstin}` : '',
  ].filter(Boolean);

  doc.setFillColor(127, 29, 29);
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(shopName, margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  if (contactBits.length) doc.text(contactBits.join('  |  '), margin, 21);
  if (shop.address) doc.text(shop.address, margin, 26);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('CREDIT NOTE / RETURN', right, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(returnNumber || '-', right, 21, { align: 'right' });
  doc.text(`Date: ${formatDate(date)}`, right, 26, { align: 'right' });

  doc.setTextColor(17, 24, 39);
  let y = 42;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text('CUSTOMER', margin, y);
  doc.text('RETURN DETAILS', 122, y);

  doc.setTextColor(17, 24, 39);
  doc.setFontSize(11);
  doc.text(customer.name || 'Walk-in Customer', margin, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(55, 65, 81);

  let leftY = y + 11;
  if (customer.phone) {
    doc.text(`Phone: ${customer.phone}`, margin, leftY);
    leftY += 5;
  }
  if (customer.address) {
    const lines = doc.splitTextToSize(customer.address, 88);
    doc.text(lines, margin, leftY);
  }

  doc.text(`Original invoice: ${invoiceNumber || '-'}`, 122, y + 6);
  doc.text(`Return date: ${formatDate(date)}`, 122, y + 11);
  doc.text(`Time: ${formatTime(date)}`, 122, y + 16);
  doc.text(`Refund: ${refundMethodLabel(refundMethod)}`, 122, y + 21);
  if (refundReference) doc.text(`Reference: ${refundReference}`, 122, y + 26);

  const rows = items.map((item) => [
    item.name || '',
    item.batchNumber || '—',
    `${Number(item.saleQuantity) || 0} ${item.saleUnit || 'PACK'}`,
    money(unitPriceForDisplay(item)),
    Number(item.discount) > 0 ? `${Number(item.discount)}%` : '—',
    Number(item.gstPercentage) > 0 ? `${Number(item.gstPercentage)}%` : '—',
    item.restock ? 'Restocked' : 'Damaged',
    money(item.lineTotal),
  ]);

  autoTable(doc, {
    startY: y + 32,
    head: [['Medicine', 'Batch', 'Qty', 'Rate', 'Disc.', 'GST', 'Stock', 'Refund']],
    body: rows,
    margin: { left: margin, right: margin },
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [127, 29, 29], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 48 },
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'center' },
      7: { halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: { fillColor: [250, 245, 245] },
  });

  let totalsY = (doc.lastAutoTable?.finalY || y + 40) + 8;
  const totalsX = pageWidth - margin;
  const totalsLabelX = totalsX - 58;

  doc.setFontSize(9);
  doc.setTextColor(55, 65, 81);
  doc.text('Subtotal', totalsLabelX, totalsY);
  doc.text(money(subtotal), totalsX, totalsY, { align: 'right' });
  totalsY += 5;
  doc.text('Discount', totalsLabelX, totalsY);
  doc.setTextColor(185, 28, 28);
  doc.text(`- ${money(totalDiscount)}`, totalsX, totalsY, { align: 'right' });
  totalsY += 5;
  doc.setTextColor(55, 65, 81);
  doc.text('GST', totalsLabelX, totalsY);
  doc.text(`+ ${money(totalGst)}`, totalsX, totalsY, { align: 'right' });
  totalsY += 7;

  doc.setDrawColor(203, 213, 225);
  doc.line(totalsLabelX, totalsY - 3, totalsX, totalsY - 3);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text('Refund total', totalsLabelX, totalsY);
  doc.text(money(total), totalsX, totalsY, { align: 'right' });

  if (reason) {
    const reasonY = totalsY + 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text('REASON', margin, reasonY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(17, 24, 39);
    doc.text(doc.splitTextToSize(reason, pageWidth - margin * 2), margin, reasonY + 5);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text('Customer signature', margin, pageHeight - 24);
  doc.text('Authorised signature', right, pageHeight - 24, { align: 'right' });
  doc.text(
    shop.invoiceFooter || 'Thank you. Keep this credit note for your records.',
    pageWidth / 2,
    pageHeight - 14,
    { align: 'center' },
  );

  doc.save(`Return-${returnNumber || 'credit-note'}.pdf`);
};
