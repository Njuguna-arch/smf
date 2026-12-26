import api from "./api";

export const getTodayDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const getDateOffsetString = (daysOffset = 0) => {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysOffset);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const formatDisplayDate = (dateStr) => {
  if (!dateStr) return "—";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return dateStr;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const fetchAttendanceGrades = async () => {
  const res = await api.get("/attendance/grades");
  return res.data;
};

export const fetchClassAttendance = async ({ grade, date, term, year }) => {
  const params = new URLSearchParams();
  if (grade) params.append("grade", grade);
  if (date) params.append("date", date);
  if (term) params.append("term", term);
  if (year) params.append("year", String(year));
  const res = await api.get(`/attendance/class?${params.toString()}`);
  return res.data;
};

export const saveClassAttendance = async (payload) => {
  const res = await api.post("/attendance/class", payload);
  return res.data;
};

export const fetchAttendanceHistory = async ({ grade, startDate, endDate, term, year, limit } = {}) => {
  const params = new URLSearchParams();
  if (grade) params.append("grade", grade);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  if (term) params.append("term", term);
  if (year) params.append("year", String(year));
  if (limit) params.append("limit", String(limit));
  const res = await api.get(`/attendance/history?${params.toString()}`);
  return res.data;
};

export const fetchSchoolAttendanceSummary = async ({
  date,
  startDate,
  endDate,
  term,
  year,
  grade,
} = {}) => {
  const params = new URLSearchParams();
  if (date) params.append("date", date);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  if (term) params.append("term", term);
  if (year) params.append("year", String(year));
  if (grade) params.append("grade", grade);
  const res = await api.get(`/attendance/summary/school?${params.toString()}`);
  return res.data;
};

export const fetchStudentAttendance = async (studentId = "me", { term, year, startDate, endDate } = {}) => {
  const params = new URLSearchParams();
  if (term) params.append("term", term);
  if (year) params.append("year", String(year));
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
  const q = params.toString();
  const res = await api.get(`/attendance/student/${studentId}${q ? `?${q}` : ""}`);
  return res.data;
};

export const deleteAttendanceRecord = async (id) => {
  const res = await api.delete(`/attendance/${id}`);
  return res.data;
};

// CSV export helper
export const downloadCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const s = val === null || val === undefined ? "" : String(val);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
