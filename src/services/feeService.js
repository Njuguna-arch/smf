import api from "./api";
import jsPDF from "jspdf";

export const formatKES = (amount) => {
  const num = Number(amount || 0);
  return `KES ${num.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
};

export const formatShortDate = (value) => {
  if (!value) return "—";
  const dt = new Date(value);
  if (isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
};

export const fetchFeeStructure = async (year) => {
  const res = await api.get(`/fees/structure?year=${year}`);
  return res.data;
};

export const saveFeeStructure = async (payload) => {
  const res = await api.put("/fees/structure", payload);
  return res.data;
};

export const fetchFeesOverview = async ({ term, year }) => {
  const params = new URLSearchParams();
  if (term) params.append("term", term);
  if (year) params.append("year", String(year));
  const res = await api.get(`/fees/overview?${params.toString()}`);
  return res.data;
};

export const fetchStudentFeeDetail = async (studentId, { term, year }) => {
  const params = new URLSearchParams();
  if (term) params.append("term", term);
  if (year) params.append("year", String(year));
  const res = await api.get(`/fees/student/${studentId}?${params.toString()}`);
  return res.data;
};

export const recordFeePayment = async (payload) => {
  const res = await api.post("/fees/payments", payload);
  return res.data;
};

export const deleteFeePayment = async (id) => {
  const res = await api.delete(`/fees/payments/${id}`);
  return res.data;
};

export const bulkUpdateFeeEnrollments = async (payload) => {
  const res = await api.post("/fees/enrollments/bulk", payload);
  return res.data;
};

export const updateStudentFeeEnrollment = async (studentId, payload) => {
  const res = await api.put(`/fees/enrollments/${studentId}`, payload);
  return res.data;
};

export const fetchFeesReport = async ({ term, year }) => {
  const params = new URLSearchParams();
  if (term && term !== "All") params.append("term", term);
  if (year) params.append("year", String(year));
  const res = await api.get(`/fees/reports?${params.toString()}`);
  return res.data;
};

// Crisp PDF Receipt Generator
export const generateReceiptPDF = (payment, schoolCode = "EduSphere") => {
  const doc = new jsPDF({ unit: "mm", format: "a5", orientation: "landscape" });

  // Top Header Band
  doc.setFillColor(234, 88, 12);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("OFFICIAL FEE PAYMENT RECEIPT", 14, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`School: ${schoolCode || "EduSphere"}`, 14, 21);
  doc.text(`Receipt No: ${payment.receiptNo}`, 196, 21, { align: "right" });

  // Body card
  doc.setDrawColor(224, 224, 224);
  doc.roundedRect(14, 35, 182, 78, 3, 3, "S");

  doc.setTextColor(55, 71, 79);
  doc.setFontSize(10);

  const row = (label, value, y, bold = false) => {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(96, 125, 139);
    doc.text(label, 22, y);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setTextColor(33, 33, 33);
    doc.text(String(value || "—"), 75, y);
  };

  row("Student Name:", payment.studentName, 46, true);
  row("Admission No:", payment.admissionNumber || "—", 55);
  row("Grade:", payment.grade || "—", 64);
  row("Fee Description:", payment.title, 73, true);
  row("Payment Mode:", payment.mode, 82);
  row("Payment Date:", formatShortDate(payment.paymentDate), 91);
  row("Remarks:", payment.remarks || "None", 100);
  row("Recorded By:", payment.recordedByName || "Admin", 108);

  // Highlighted Amount box
  doc.setFillColor(232, 245, 233);
  doc.setDrawColor(46, 125, 50);
  doc.roundedRect(130, 44, 58, 30, 2, 2, "FD");
  doc.setTextColor(46, 125, 50);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("AMOUNT PAID", 159, 53, { align: "center" });
  doc.setFontSize(14);
  doc.text(formatKES(payment.amount), 159, 64, { align: "center" });

  // Footer
  doc.setTextColor(120, 144, 156);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.text(
    "This is a computer-generated receipt. Thank you for your payment.",
    105,
    128,
    { align: "center" }
  );

  doc.save(`${payment.receiptNo}.pdf`);
};
