import React, { useEffect, useState, useContext, useMemo } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  InputAdornment,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Avatar,
  CircularProgress,
  Alert,
  Snackbar,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  IconButton,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import SettingsIcon from "@mui/icons-material/Settings";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import DirectionsBusIcon from "@mui/icons-material/DirectionsBus";
import DescriptionIcon from "@mui/icons-material/Description";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import SaveIcon from "@mui/icons-material/Save";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import jsPDF from "jspdf";
import { UserContext } from "../context/UserContext";
import FeeCollectView from "../components/FeeCollectView";
import OptionalServiceTab from "../components/OptionalServiceTab";
import {
  fetchFeesOverview,
  saveFeeStructure,
  updateStudentFeeEnrollment,
  formatKES,
  formatShortDate,
  generateReceiptPDF,
} from "../services/feeService";
import { downloadCSV } from "../services/attendanceService";
import { getPhotoUrl, DEFAULT_AVATAR } from "../config";

const TERMS = ["Term 1", "Term 2", "Term 3"];
const MODE_COLORS = { Cash: "#16a34a", Bank: "#2563eb", MPesa: "#9333ea" };
const AVATAR_PALETTE = ["#f97316", "#2563eb", "#16a34a", "#9333ea", "#0891b2", "#e11d48"];

const STATUS_STYLE = {
  Paid: { bg: "#e8f5e9", color: "#1b5e20" },
  Partial: { bg: "#e3f2fd", color: "#0d47a1" },
  Pending: { bg: "#fff8e1", color: "#b45309" },
};

const TABS = [
  { key: "dashboard", label: "Dashboard", icon: <DashboardIcon fontSize="small" /> },
  { key: "structure", label: "Fee Structure", icon: <SettingsIcon fontSize="small" /> },
  { key: "collect", label: "Collect Fee", icon: <CreditCardIcon fontSize="small" /> },
  { key: "lunch", label: "Lunch", icon: <RestaurantIcon fontSize="small" /> },
  { key: "transport", label: "Transport", icon: <DirectionsBusIcon fontSize="small" /> },
  { key: "reports", label: "Reports", icon: <DescriptionIcon fontSize="small" /> },
  { key: "concessions", label: "Concessions", icon: <LocalOfferIcon fontSize="small" /> },
];

const AdminFees = () => {
  const { user } = useContext(UserContext);
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () =>
      Array.from(
        new Set([currentYear - 1, currentYear, currentYear + 1, 2026, 2027])
      ).sort((a, b) => b - a),
    [currentYear]
  );

  const [activeTab, setActiveTab] = useState("collect");
  const [term, setTerm] = useState("Term 1");
  const [year, setYear] = useState(currentYear);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState(null);

  // Collect Fee filters
  const [gradeFilter, setGradeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  // Active student for Image 3 Collect View
  const [collectTarget, setCollectTarget] = useState(null); // { studentId, category }

  // Fee Structure editor state
  const [editGrades, setEditGrades] = useState([]);
  const [editTransport, setEditTransport] = useState({
    term1: 3000,
    term2: 3000,
    term3: 3000,
  });
  const [savingStructure, setSavingStructure] = useState(false);

  // Concession dialog state
  const [concDialogOpen, setConcDialogOpen] = useState(false);
  const [concStudentId, setConcStudentId] = useState("");
  const [concAmount, setConcAmount] = useState("");
  const [concReason, setConcReason] = useState("");
  const [savingConc, setSavingConc] = useState(false);

  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showToast = (message, severity = "success") => {
    setToast({ open: true, message, severity });
  };

  const loadOverview = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchFeesOverview({ term, year });
      setOverview(data);
      if (data.structure) {
        setEditGrades(
          (data.structure.grades || []).map((g) => ({
            ...g,
            tuition: { ...g.tuition },
            lunch: { ...g.lunch },
          }))
        );
        setEditTransport({
          term1: data.structure.transportFee?.term1 ?? 3000,
          term2: data.structure.transportFee?.term2 ?? 3000,
          term3: data.structure.transportFee?.term3 ?? 3000,
        });
      }
    } catch (err) {
      console.error("Failed to load fees overview:", err);
      setError(err.response?.data?.message || "Failed to load fee management data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, year]);

  const students = useMemo(() => overview?.students || [], [overview]);
  const summary = overview?.summary || {
    totalStudents: 0,
    paidStudents: 0,
    partialStudents: 0,
    pendingStudents: 0,
    defaulterStudents: 0,
    totalDue: 0,
    totalCollected: 0,
    totalPending: 0,
    collectionRate: 0,
    tuitionExpected: 0,
    tuitionCollected: 0,
    lunchCount: 0,
    lunchExpected: 0,
    lunchCollected: 0,
    lunchPending: 0,
    transportCount: 0,
    transportExpected: 0,
    transportCollected: 0,
    transportPending: 0,
    totalConcessions: 0,
    modeTotals: { Cash: 0, Bank: 0, MPesa: 0 },
    categoryTotals: { tuition: 0, lunch: 0, transport: 0 },
  };
  const byGrade = useMemo(() => overview?.byGrade || [], [overview]);

  const availableGrades = useMemo(() => {
    const list = byGrade.map((g) => g.grade);
    return Array.from(new Set(list));
  }, [byGrade]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (gradeFilter !== "All" && s.grade !== gradeFilter) return false;
      if (statusFilter !== "All" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        (s.admissionNumber || "").toLowerCase().includes(q) ||
        (s.grade || "").toLowerCase().includes(q)
      );
    });
  }, [students, gradeFilter, statusFilter, search]);

  const openCollectView = (studentId, category = "tuition") => {
    setCollectTarget({ studentId, category });
    setActiveTab("collect");
  };

  const handleStructureChange = (idx, section, termKey, value) => {
    const num = Math.max(0, Number(value || 0));
    setEditGrades((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              [section]: { ...row[section], [termKey]: num },
            }
          : row
      )
    );
  };

  const handleSaveStructure = async () => {
    setSavingStructure(true);
    try {
      const res = await saveFeeStructure({
        year,
        grades: editGrades,
        transportFee: editTransport,
      });
      showToast(res.message || "Fee structure saved!", "success");
      await loadOverview();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save fee structure", "error");
    } finally {
      setSavingStructure(false);
    }
  };

  const handleSaveConcession = async () => {
    if (!concStudentId) {
      showToast("Please select a student.", "warning");
      return;
    }
    const amt = Math.max(0, Number(concAmount || 0));
    setSavingConc(true);
    try {
      await updateStudentFeeEnrollment(concStudentId, {
        term,
        year,
        concessionAmount: amt,
        concessionReason: concReason.trim(),
      });
      showToast("Concession updated successfully!", "success");
      setConcDialogOpen(false);
      setConcStudentId("");
      setConcAmount("");
      setConcReason("");
      await loadOverview();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save concession", "error");
    } finally {
      setSavingConc(false);
    }
  };

  const handleRemoveConcession = async (student) => {
    if (!window.confirm(`Remove concession for ${student.name}?`)) return;
    try {
      await updateStudentFeeEnrollment(student.studentId, {
        term,
        year,
        concessionAmount: 0,
        concessionReason: "",
      });
      showToast(`Concession removed for ${student.name}`, "info");
      await loadOverview();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to remove concession", "error");
    }
  };

  // Report exports
  const exportGradeSummaryCSV = () => {
    const headers = [
      "Grade",
      "Students",
      "Paid",
      "Defaulters",
      "Lunch Opt-Ins",
      "Transport Opt-Ins",
      "Total Due (KES)",
      "Collected (KES)",
      "Pending (KES)",
      "Collection Rate (%)",
    ];
    const rows = byGrade.map((g) => [
      g.grade,
      g.studentCount,
      g.paidCount,
      g.defaulterCount,
      g.lunchCount,
      g.transportCount,
      g.totalDue,
      g.collected,
      g.pending,
      g.collectionRate,
    ]);
    downloadCSV(`fee_grade_summary_${term.replace(/\s+/g, "")}_${year}.csv`, headers, rows);
  };

  const exportDefaultersCSV = () => {
    const headers = [
      "Student Name",
      "Grade",
      "ADM Number",
      "Tuition Due",
      "Lunch Due",
      "Transport Due",
      "Concession",
      "Total Due",
      "Paid",
      "Pending",
      "Status",
    ];
    const rows = students
      .filter((s) => s.pending > 0)
      .sort((a, b) => b.pending - a.pending)
      .map((s) => [
        s.name,
        s.grade,
        s.admissionNumber,
        s.tuitionDue,
        s.lunchDue,
        s.transportDue,
        s.concessionAmount,
        s.totalDue,
        s.paid,
        s.pending,
        s.status,
      ]);
    downloadCSV(`fee_defaulters_${term.replace(/\s+/g, "")}_${year}.csv`, headers, rows);
  };

  const exportPaymentsCSV = () => {
    const headers = ["Receipt No", "Student", "Grade", "ADM Number", "Title", "Amount (KES)", "Mode", "Date", "Remarks"];
    const rows = (overview?.recentPayments || []).map((p) => [
      p.receiptNo,
      p.studentName,
      p.grade,
      p.admissionNumber,
      p.title,
      p.amount,
      p.mode,
      formatShortDate(p.paymentDate),
      p.remarks || "",
    ]);
    downloadCSV(`fee_payments_${term.replace(/\s+/g, "")}_${year}.csv`, headers, rows);
  };

  const exportSummaryPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFillColor(234, 88, 12);
    doc.rect(0, 0, 297, 26, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text(`FEE COLLECTION REPORT — ${term.toUpperCase()} ${year}`, 14, 13);
    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.text(
      `School: ${user?.schoolCode || "EduSphere"}  |  Currency: KES  |  Generated: ${new Date().toLocaleDateString("en-GB")}`,
      14,
      20
    );

    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(
      `Total Due: ${formatKES(summary.totalDue)}   |   Collected: ${formatKES(summary.totalCollected)} (${summary.collectionRate}%)   |   Pending: ${formatKES(summary.totalPending)}`,
      14,
      36
    );
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.text(
      `Modes — Cash: ${formatKES(summary.modeTotals.Cash)}   |   Bank: ${formatKES(summary.modeTotals.Bank)}   |   MPesa: ${formatKES(summary.modeTotals.MPesa)}`,
      14,
      43
    );

    const startY = 53;
    const cols = [14, 62, 88, 114, 146, 178, 212, 246, 272];
    const headers = ["Grade", "Students", "Paid", "Lunch", "Transport", "Total Due", "Collected", "Pending", "Rate"];
    doc.setFillColor(255, 247, 237);
    doc.rect(12, startY - 5, 273, 9, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    headers.forEach((h, i) => doc.text(h, cols[i], startY + 1));

    let y = startY + 10;
    doc.setFont("helvetica", "normal");
    byGrade.forEach((g) => {
      if (y > 188) {
        doc.addPage();
        y = 20;
      }
      doc.text(g.grade, cols[0], y);
      doc.text(String(g.studentCount), cols[1], y);
      doc.text(String(g.paidCount), cols[2], y);
      doc.text(String(g.lunchCount), cols[3], y);
      doc.text(String(g.transportCount), cols[4], y);
      doc.text(formatKES(g.totalDue), cols[5], y);
      doc.text(formatKES(g.collected), cols[6], y);
      doc.text(formatKES(g.pending), cols[7], y);
      doc.text(`${g.collectionRate}%`, cols[8], y);
      y += 7;
    });

    doc.save(`fee_summary_${term.replace(/\s+/g, "")}_${year}.pdf`);
  };

  const modePieData = useMemo(
    () =>
      [
        { name: "Cash", value: summary.modeTotals.Cash },
        { name: "Bank", value: summary.modeTotals.Bank },
        { name: "MPesa", value: summary.modeTotals.MPesa },
      ].filter((x) => x.value > 0),
    [summary.modeTotals]
  );

  const activeTermKey =
    term === "Term 2" ? "term2" : term === "Term 3" ? "term3" : "term1";
  const transportUnitFee = Number(
    overview?.structure?.transportFee?.[activeTermKey] ?? 3000
  );

  const concessionStudents = useMemo(
    () => students.filter((s) => s.rawConcessionAmount > 0),
    [students]
  );

  return (
    <Box sx={{ maxWidth: 1400, mx: "auto", pb: 5 }}>
      {/* Header matching Image 1 */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: "#0f172a", lineHeight: 1.15 }}>
            Fee Management
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b", mt: 0.3 }}>
            Grade-wise fee structure, collection &amp; reports (KES)
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
          <FormControl size="small" sx={{ minWidth: 115, bgcolor: "#fff" }}>
            <InputLabel>Term</InputLabel>
            <Select
              value={term}
              label="Term"
              onChange={(e) => {
                setTerm(e.target.value);
                setCollectTarget(null);
              }}
            >
              {TERMS.map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 100, bgcolor: "#fff" }}>
            <InputLabel>Year</InputLabel>
            <Select
              value={year}
              label="Year"
              onChange={(e) => {
                setYear(Number(e.target.value));
                setCollectTarget(null);
              }}
            >
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadOverview}
            sx={{
              borderRadius: 2.5,
              borderColor: "#e2e8f0",
              color: "#1e293b",
              bgcolor: "#fff",
              fontWeight: 700,
              "&:hover": { bgcolor: "#f8fafc", borderColor: "#cbd5e1" },
            }}
          >
            Refresh
          </Button>
        </Stack>
      </Box>

      {/* Rounded Pill Navigation Bar matching Image 1 */}
      <Paper
        elevation={0}
        sx={{
          p: 0.75,
          mb: 2.5,
          borderRadius: 3,
          bgcolor: "#fff3e8",
          border: "1px solid #fed7aa",
          display: "inline-flex",
          flexWrap: "wrap",
          gap: 0.5,
          maxWidth: "100%",
        }}
      >
        {TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <Button
              key={t.key}
              startIcon={t.icon}
              onClick={() => {
                setActiveTab(t.key);
                if (t.key !== "collect") setCollectTarget(null);
              }}
              sx={{
                px: 2,
                py: 0.85,
                borderRadius: 2.25,
                fontSize: "0.87rem",
                fontWeight: active ? 700 : 600,
                color: active ? "#c2410c" : "#64748b",
                bgcolor: active ? "#ffffff" : "transparent",
                boxShadow: active ? "0 2px 6px rgba(234,88,12,0.12)" : "none",
                "&:hover": {
                  bgcolor: active ? "#ffffff" : "rgba(255,255,255,0.5)",
                },
              }}
            >
              {t.label}
            </Button>
          );
        })}
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading && !overview ? (
        <Box sx={{ py: 10, textAlign: "center" }}>
          <CircularProgress sx={{ color: "#ea580c" }} />
        </Box>
      ) : (
        <>
          {/* ===================== TAB: COLLECT FEE (IMAGE 1 & IMAGE 3) ===================== */}
          {activeTab === "collect" &&
            (collectTarget ? (
              <FeeCollectView
                studentId={collectTarget.studentId}
                term={term}
                year={year}
                initialCategory={collectTarget.category}
                schoolCode={user?.schoolCode}
                onBack={() => setCollectTarget(null)}
                onPaymentChanged={loadOverview}
                onToast={showToast}
              />
            ) : (
              <Box>
                {/* 4 Vibrant Gradient KPI Cards (Exact match to Image 1) */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "repeat(1, 1fr)",
                      sm: "repeat(2, 1fr)",
                      md: "repeat(4, 1fr)",
                    },
                    gap: 2,
                    mb: 2.5,
                  }}
                >
                  <GradientCard
                    label="Paid Students"
                    value={summary.paidStudents}
                    sub={`of ${summary.totalStudents}`}
                    gradient="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
                  />
                  <GradientCard
                    label="Pending Students"
                    value={summary.defaulterStudents}
                    sub="defaulters"
                    gradient="linear-gradient(135deg, #fb923c 0%, #ea580c 100%)"
                  />
                  <GradientCard
                    label="Total Collected"
                    value={formatKES(summary.totalCollected)}
                    sub={`${summary.collectionRate}% collected`}
                    gradient="linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)"
                  />
                  <GradientCard
                    label="Total Pending"
                    value={formatKES(summary.totalPending)}
                    sub="balance remaining"
                    gradient="linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)"
                  />
                </Box>

                {/* Grade-wise Fee Status Card (Image 1) */}
                <Paper
                  elevation={0}
                  sx={{
                    borderRadius: 3,
                    border: "1px solid #e2e8f0",
                    bgcolor: "#fff",
                    overflow: "hidden",
                  }}
                >
                  <Box
                    sx={{
                      p: 2.5,
                      borderBottom: "1px solid #f1f5f9",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <PeopleOutlineIcon sx={{ color: "#ea580c" }} />
                      <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b" }}>
                        Grade-wise Fee Status
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
                      <TextField
                        size="small"
                        placeholder="Search name or ADM #..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        sx={{ minWidth: 200 }}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" color="action" />
                            </InputAdornment>
                          ),
                        }}
                      />
                      <FormControl
                        size="small"
                        sx={{
                          minWidth: 165,
                          "& .MuiOutlinedInput-root": { borderRadius: 2.5 },
                          "& .MuiOutlinedInput-notchedOutline": { borderColor: "#ea580c" },
                        }}
                      >
                        <InputLabel>Grade</InputLabel>
                        <Select
                          value={gradeFilter}
                          label="Grade"
                          onChange={(e) => setGradeFilter(e.target.value)}
                        >
                          <MenuItem value="All">All Grades</MenuItem>
                          {availableGrades.map((g) => (
                            <MenuItem key={g} value={g}>
                              {g}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <FormControl
                        size="small"
                        sx={{
                          minWidth: 150,
                          "& .MuiOutlinedInput-root": { borderRadius: 2.5 },
                        }}
                      >
                        <InputLabel>Status</InputLabel>
                        <Select
                          value={statusFilter}
                          label="Status"
                          onChange={(e) => setStatusFilter(e.target.value)}
                        >
                          <MenuItem value="All">All Status</MenuItem>
                          <MenuItem value="Paid">Paid</MenuItem>
                          <MenuItem value="Partial">Partial</MenuItem>
                          <MenuItem value="Pending">Pending</MenuItem>
                        </Select>
                      </FormControl>
                    </Stack>
                  </Box>

                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow
                          sx={{
                            "& th": {
                              bgcolor: "#fff7ed",
                              color: "#64748b",
                              fontWeight: 700,
                              fontSize: "0.75rem",
                              letterSpacing: 0.5,
                              py: 1.6,
                            },
                          }}
                        >
                          <TableCell>STUDENT</TableCell>
                          <TableCell>GRADE</TableCell>
                          <TableCell>ADM NUMBER</TableCell>
                          <TableCell align="right">TOTAL DUE</TableCell>
                          <TableCell align="right">PAID</TableCell>
                          <TableCell align="right">PENDING</TableCell>
                          <TableCell align="center">STATUS</TableCell>
                          <TableCell align="right">ACTION</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {filteredStudents.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} align="center" sx={{ py: 6, color: "text.secondary" }}>
                              No students match the selected grade or status filter.
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredStudents.map((s, idx) => {
                            const stStyle = STATUS_STYLE[s.status] || STATUS_STYLE.Pending;
                            return (
                              <TableRow key={s.studentId} hover>
                                <TableCell>
                                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                                    <Avatar
                                      src={getPhotoUrl(s.photoUrl)}
                                      alt={s.name}
                                      imgProps={{
                                        crossOrigin: "anonymous",
                                        onError: (e) => {
                                          e.currentTarget.onerror = null;
                                          e.currentTarget.src = DEFAULT_AVATAR;
                                        },
                                      }}
                                      sx={{
                                        width: 38,
                                        height: 38,
                                        bgcolor: AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
                                        fontWeight: 700,
                                        fontSize: "0.95rem",
                                      }}
                                    >
                                      {(s.name || "S")[0]}
                                    </Avatar>
                                    <Box>
                                      <Typography variant="body2" sx={{ fontWeight: 700, color: "#1e293b" }}>
                                        {s.name}
                                      </Typography>
                                      {(s.lunchOptIn || s.transportOptIn) && (
                                        <Stack direction="row" spacing={0.5} sx={{ mt: 0.25 }}>
                                          {s.lunchOptIn && (
                                            <Chip size="small" label="Lunch" sx={{ height: 18, fontSize: "0.65rem", bgcolor: "#e8f5e9", color: "#1b5e20", fontWeight: 700 }} />
                                          )}
                                          {s.transportOptIn && (
                                            <Chip size="small" label="Transport" sx={{ height: 18, fontSize: "0.65rem", bgcolor: "#e3f2fd", color: "#0d47a1", fontWeight: 700 }} />
                                          )}
                                        </Stack>
                                      )}
                                    </Box>
                                  </Box>
                                </TableCell>
                                <TableCell sx={{ color: "#475569", fontWeight: 600 }}>
                                  {s.grade}
                                </TableCell>
                                <TableCell sx={{ fontFamily: "monospace", color: "#475569" }}>
                                  {s.admissionNumber || "—"}
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 800, color: "#0f172a" }}>
                                  {formatKES(s.totalDue)}
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700, color: "#16a34a" }}>
                                  {formatKES(s.paid)}
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700, color: "#dc2626" }}>
                                  {formatKES(s.pending)}
                                </TableCell>
                                <TableCell align="center">
                                  <Chip
                                    size="small"
                                    label={s.status}
                                    sx={{
                                      bgcolor: stStyle.bg,
                                      color: stStyle.color,
                                      fontWeight: 700,
                                      fontSize: "0.75rem",
                                      px: 0.75,
                                    }}
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  {s.status === "Paid" || Number(s.pending || 0) <= 0 ? (
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      onClick={() => openCollectView(s.studentId, "tuition")}
                                      sx={{
                                        borderRadius: 5,
                                        px: 2.5,
                                        py: 0.55,
                                        fontWeight: 700,
                                        borderColor: "#86efac",
                                        color: "#15803d",
                                        bgcolor: "#f0fdf4",
                                        "&:hover": {
                                          borderColor: "#16a34a",
                                          bgcolor: "#dcfce7",
                                        },
                                      }}
                                    >
                                      View
                                    </Button>
                                  ) : (
                                    <Button
                                      size="small"
                                      variant="contained"
                                      onClick={() => openCollectView(s.studentId, "tuition")}
                                      sx={{
                                        borderRadius: 5,
                                        px: 2.5,
                                        py: 0.6,
                                        fontWeight: 700,
                                        bgcolor: "#f97316",
                                        boxShadow: "0 2px 8px rgba(249,115,22,0.3)",
                                        "&:hover": { bgcolor: "#ea580c" },
                                      }}
                                    >
                                      Collect
                                    </Button>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </Box>
            ))}

          {/* ===================== TAB: DASHBOARD ===================== */}
          {activeTab === "dashboard" && (
            <Box>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
                  gap: 2,
                  mb: 2.5,
                }}
              >
                <GradientCard
                  label="Total Collected"
                  value={formatKES(summary.totalCollected)}
                  sub={`${summary.collectionRate}% of ${formatKES(summary.totalDue)}`}
                  gradient="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
                />
                <GradientCard
                  label="Total Pending"
                  value={formatKES(summary.totalPending)}
                  sub={`${summary.defaulterStudents} students with balance`}
                  gradient="linear-gradient(135deg, #fb923c 0%, #ea580c 100%)"
                />
                <GradientCard
                  label="Lunch (Optional)"
                  value={formatKES(summary.lunchCollected)}
                  sub={`${summary.lunchCount} opted in · Due ${formatKES(summary.lunchExpected)}`}
                  gradient="linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)"
                />
                <GradientCard
                  label="Transport (Optional)"
                  value={formatKES(summary.transportCollected)}
                  sub={`${summary.transportCount} opted in · Due ${formatKES(summary.transportExpected)}`}
                  gradient="linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)"
                />
              </Box>

              {/* Charts Row */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", lg: "1.8fr 1fr" },
                  gap: 2.5,
                  mb: 2.5,
                }}
              >
                <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff" }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                    Grade-wise Collected vs Pending (KES)
                  </Typography>
                  {byGrade.length > 0 ? (
                    <Box sx={{ width: "100%", height: 320 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={byGrade}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip formatter={(val) => formatKES(val)} />
                          <Legend />
                          <Bar dataKey="collected" name="Collected" fill="#16a34a" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="pending" name="Pending" fill="#f97316" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  ) : (
                    <Typography color="text.secondary" sx={{ py: 8, textAlign: "center" }}>
                      No enrolled students yet.
                    </Typography>
                  )}
                </Paper>

                <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff" }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
                    Collections by Mode
                  </Typography>
                  {modePieData.length > 0 ? (
                    <Box sx={{ width: "100%", height: 250 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={modePieData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={52}
                            outerRadius={85}
                            paddingAngle={3}
                          >
                            {modePieData.map((entry) => (
                              <Cell key={entry.name} fill={MODE_COLORS[entry.name] || "#64748b"} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val) => formatKES(val)} />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </Box>
                  ) : (
                    <Typography color="text.secondary" sx={{ py: 6, textAlign: "center" }}>
                      No payments recorded yet.
                    </Typography>
                  )}
                  <Stack spacing={1} sx={{ mt: 1 }}>
                    {["Cash", "Bank", "MPesa"].map((m) => (
                      <Box key={m} sx={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem" }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: MODE_COLORS[m] }}>
                          {m}
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800 }}>
                          {formatKES(summary.modeTotals[m])}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              </Box>

              {/* Category Progress Bars */}
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff" }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                  Revenue Streams Breakdown — {term} ({year})
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
                    gap: 2.5,
                  }}
                >
                  <StreamBar
                    label="School Tuition Fees"
                    collected={summary.tuitionCollected}
                    expected={summary.tuitionExpected}
                    color="#16a34a"
                  />
                  <StreamBar
                    label={`Optional Lunch (${summary.lunchCount} students)`}
                    collected={summary.lunchCollected}
                    expected={summary.lunchExpected}
                    color="#ea580c"
                  />
                  <StreamBar
                    label={`Optional Transport (${summary.transportCount} students)`}
                    collected={summary.transportCollected}
                    expected={summary.transportExpected}
                    color="#2563eb"
                  />
                </Box>
              </Paper>
            </Box>
          )}

          {/* ===================== TAB: FEE STRUCTURE (IMAGE 2) ===================== */}
          {activeTab === "structure" && (
            <Box>
              <Paper
                elevation={0}
                sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff", overflow: "hidden", mb: 2.5 }}
              >
                <Box
                  sx={{
                    p: 2.5,
                    borderBottom: "1px solid #f1f5f9",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1.5,
                  }}
                >
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                      School Fees Structure (KES) — {year}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Tuition fees per grade per term. Edit any amount and click Save Changes.
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={handleSaveStructure}
                    disabled={savingStructure}
                    sx={{ bgcolor: "#ea580c", fontWeight: 700, "&:hover": { bgcolor: "#c2410c" } }}
                  >
                    {savingStructure ? "Saving..." : "Save Changes"}
                  </Button>
                </Box>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ "& th": { bgcolor: "#fff7ed", fontWeight: 700, py: 1.4 } }}>
                        <TableCell>Grade</TableCell>
                        <TableCell align="center">Term 1 (KES)</TableCell>
                        <TableCell align="center">Term 2 (KES)</TableCell>
                        <TableCell align="center">Term 3 (KES)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {editGrades.map((g, idx) => (
                        <TableRow key={g.gradeKey} hover>
                          <TableCell sx={{ fontWeight: 700 }}>{g.grade}</TableCell>
                          {["term1", "term2", "term3"].map((tk) => (
                            <TableCell key={tk} align="center">
                              <TextField
                                size="small"
                                type="number"
                                value={g.tuition?.[tk] ?? 0}
                                onChange={(e) => handleStructureChange(idx, "tuition", tk, e.target.value)}
                                inputProps={{ min: 0, style: { textAlign: "right", width: 95 } }}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>

              {/* Lunch Fees Structure */}
              <Paper
                elevation={0}
                sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff", overflow: "hidden", mb: 2.5 }}
              >
                <Box sx={{ p: 2.5, borderBottom: "1px solid #f1f5f9" }}>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Optional Lunch Fees Structure (KES) — {year}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Charged only to students opted into Lunch in the Lunch tab.
                  </Typography>
                </Box>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ "& th": { bgcolor: "#e8f5e9", fontWeight: 700, py: 1.4, color: "#1b5e20" } }}>
                        <TableCell>Grade</TableCell>
                        <TableCell align="center">Term 1 (KES)</TableCell>
                        <TableCell align="center">Term 2 (KES)</TableCell>
                        <TableCell align="center">Term 3 (KES)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {editGrades.map((g, idx) => (
                        <TableRow key={g.gradeKey} hover>
                          <TableCell sx={{ fontWeight: 700 }}>{g.grade}</TableCell>
                          {["term1", "term2", "term3"].map((tk) => (
                            <TableCell key={tk} align="center">
                              <TextField
                                size="small"
                                type="number"
                                value={g.lunch?.[tk] ?? 0}
                                onChange={(e) => handleStructureChange(idx, "lunch", tk, e.target.value)}
                                inputProps={{ min: 0, style: { textAlign: "right", width: 95 } }}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>

              {/* Transport Fee Card */}
              <Paper
                elevation={0}
                sx={{ p: 2.5, borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff" }}
              >
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                      Optional Transport Fee (KES per Term)
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Default: KES 3,000 per term per willing student.
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center">
                    {["term1", "term2", "term3"].map((tk, i) => (
                      <TextField
                        key={tk}
                        size="small"
                        type="number"
                        label={`Term ${i + 1} (KES)`}
                        value={editTransport[tk]}
                        onChange={(e) =>
                          setEditTransport((prev) => ({
                            ...prev,
                            [tk]: Math.max(0, Number(e.target.value || 0)),
                          }))
                        }
                        sx={{ width: 140 }}
                      />
                    ))}
                    <Button
                      variant="contained"
                      startIcon={<SaveIcon />}
                      onClick={handleSaveStructure}
                      disabled={savingStructure}
                      sx={{ bgcolor: "#ea580c", fontWeight: 700, "&:hover": { bgcolor: "#c2410c" } }}
                    >
                      Save All
                    </Button>
                  </Stack>
                </Box>
              </Paper>
            </Box>
          )}

          {/* ===================== TAB: LUNCH (OPTIONAL) ===================== */}
          {activeTab === "lunch" && (
            <OptionalServiceTab
              service="lunch"
              title="Optional Lunch Program"
              subtitle={`Add willing students from total population · Grade-based lunch rates for ${term} ${year}`}
              icon={<RestaurantIcon />}
              term={term}
              year={year}
              allStudents={students}
              onCollect={openCollectView}
              onRefresh={loadOverview}
              onToast={showToast}
            />
          )}

          {/* ===================== TAB: TRANSPORT (OPTIONAL, KES 3,000/TERM) ===================== */}
          {activeTab === "transport" && (
            <OptionalServiceTab
              service="transport"
              title="Optional Transport Program"
              subtitle={`Add willing students from total population · ${formatKES(transportUnitFee)} per term per student`}
              icon={<DirectionsBusIcon />}
              term={term}
              year={year}
              allStudents={students}
              transportUnitFee={transportUnitFee}
              onCollect={openCollectView}
              onRefresh={loadOverview}
              onToast={showToast}
            />
          )}

          {/* ===================== TAB: REPORTS ===================== */}
          {activeTab === "reports" && (
            <Box>
              <Paper
                elevation={0}
                sx={{ p: 2.5, mb: 2.5, borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff" }}
              >
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
                  Export Fee Reports — {term} ({year})
                </Typography>
                <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                  <Button variant="contained" startIcon={<PictureAsPdfIcon />} onClick={exportSummaryPDF} sx={{ bgcolor: "#ea580c", fontWeight: 700, "&:hover": { bgcolor: "#c2410c" } }}>
                    Summary PDF
                  </Button>
                  <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportGradeSummaryCSV}>
                    Grade Summary CSV
                  </Button>
                  <Button variant="outlined" color="error" startIcon={<DownloadIcon />} onClick={exportDefaultersCSV}>
                    Defaulters CSV
                  </Button>
                  <Button variant="outlined" color="success" startIcon={<DownloadIcon />} onClick={exportPaymentsCSV}>
                    Payments Log CSV
                  </Button>
                </Stack>
              </Paper>

              {/* Recent Payments Table */}
              <Paper
                elevation={0}
                sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff", overflow: "hidden" }}
              >
                <Box sx={{ p: 2.5, borderBottom: "1px solid #f1f5f9" }}>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Recent Payments ({overview?.recentPayments?.length || 0})
                  </Typography>
                </Box>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ "& th": { bgcolor: "#fff7ed", fontWeight: 700, fontSize: "0.75rem", py: 1.4 } }}>
                        <TableCell>RECEIPT NO</TableCell>
                        <TableCell>STUDENT</TableCell>
                        <TableCell>GRADE</TableCell>
                        <TableCell>ADM #</TableCell>
                        <TableCell>TITLE</TableCell>
                        <TableCell align="right">AMOUNT</TableCell>
                        <TableCell align="center">MODE</TableCell>
                        <TableCell>DATE</TableCell>
                        <TableCell align="right">RECEIPT</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(overview?.recentPayments || []).length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} align="center" sx={{ py: 5, color: "text.secondary" }}>
                            No payments recorded for {term} {year}.
                          </TableCell>
                        </TableRow>
                      ) : (
                        overview.recentPayments.map((p) => (
                          <TableRow key={p._id} hover>
                            <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{p.receiptNo}</TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>{p.studentName}</TableCell>
                            <TableCell>{p.grade}</TableCell>
                            <TableCell sx={{ fontFamily: "monospace" }}>{p.admissionNumber || "—"}</TableCell>
                            <TableCell>{p.title}</TableCell>
                            <TableCell align="right" sx={{ color: "#16a34a", fontWeight: 800 }}>
                              {formatKES(p.amount)}
                            </TableCell>
                            <TableCell align="center">
                              <Chip size="small" label={p.mode} sx={{ fontWeight: 700 }} />
                            </TableCell>
                            <TableCell>{formatShortDate(p.paymentDate)}</TableCell>
                            <TableCell align="right">
                              <IconButton size="small" onClick={() => generateReceiptPDF(p, user?.schoolCode)}>
                                <ReceiptLongIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Box>
          )}

          {/* ===================== TAB: CONCESSIONS ===================== */}
          {activeTab === "concessions" && (
            <Paper
              elevation={0}
              sx={{ borderRadius: 3, border: "1px solid #e2e8f0", bgcolor: "#fff", overflow: "hidden" }}
            >
              <Box
                sx={{
                  p: 2.5,
                  borderBottom: "1px solid #f1f5f9",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 1.5,
                }}
              >
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Fee Concessions &amp; Discounts — {term} ({year})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Total concessions granted: {formatKES(summary.totalConcessions)}
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => {
                    setConcStudentId("");
                    setConcAmount("");
                    setConcReason("");
                    setConcDialogOpen(true);
                  }}
                  sx={{ bgcolor: "#ea580c", fontWeight: 700, "&:hover": { bgcolor: "#c2410c" } }}
                >
                  Add Concession
                </Button>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ "& th": { bgcolor: "#fff7ed", fontWeight: 700, py: 1.4 } }}>
                      <TableCell>STUDENT</TableCell>
                      <TableCell>GRADE</TableCell>
                      <TableCell>ADM NUMBER</TableCell>
                      <TableCell align="right">DISCOUNT (KES)</TableCell>
                      <TableCell>REASON</TableCell>
                      <TableCell align="right">ACTION</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {concessionStudents.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 5, color: "text.secondary" }}>
                          No concessions granted for {term} {year}.
                        </TableCell>
                      </TableRow>
                    ) : (
                      concessionStudents.map((s) => (
                        <TableRow key={s.studentId} hover>
                          <TableCell sx={{ fontWeight: 700 }}>{s.name}</TableCell>
                          <TableCell>{s.grade}</TableCell>
                          <TableCell sx={{ fontFamily: "monospace" }}>{s.admissionNumber || "—"}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, color: "#15803d" }}>
                            {formatKES(s.rawConcessionAmount)}
                          </TableCell>
                          <TableCell>{s.concessionReason || "—"}</TableCell>
                          <TableCell align="right">
                            <IconButton size="small" color="error" onClick={() => handleRemoveConcession(s)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}
        </>
      )}

      {/* Add Concession Dialog */}
      <Dialog open={concDialogOpen} onClose={() => setConcDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Grant Fee Concession</DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5, display: "flex", flexDirection: "column", gap: 2 }}>
          <FormControl fullWidth size="small" required>
            <InputLabel>Select Student</InputLabel>
            <Select
              value={concStudentId}
              label="Select Student"
              onChange={(e) => setConcStudentId(e.target.value)}
            >
              {students.map((s) => (
                <MenuItem key={s.studentId} value={s.studentId}>
                  {s.name} ({s.grade} · {s.admissionNumber || "No ADM"})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            size="small"
            type="number"
            label="Discount Amount (KES)"
            required
            value={concAmount}
            onChange={(e) => setConcAmount(e.target.value)}
            inputProps={{ min: 0 }}
          />
          <TextField
            size="small"
            label="Reason (e.g. Bursary, Sibling Discount)"
            value={concReason}
            onChange={(e) => setConcReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setConcDialogOpen(false)} disabled={savingConc}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveConcession}
            disabled={savingConc}
            sx={{ bgcolor: "#ea580c", fontWeight: 700, "&:hover": { bgcolor: "#c2410c" } }}
          >
            {savingConc ? "Saving..." : "Save Concession"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((x) => ({ ...x, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setToast((x) => ({ ...x, open: false }))}
          severity={toast.severity}
          variant="filled"
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

const GradientCard = ({ label, value, sub, gradient }) => (
  <Box
    sx={{
      p: 2.5,
      borderRadius: 3,
      color: "#fff",
      background: gradient,
      boxShadow: "0 10px 22px rgba(15,23,42,0.12)",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      minHeight: 118,
    }}
  >
    <Typography variant="body2" sx={{ fontWeight: 600, opacity: 0.94 }}>
      {label}
    </Typography>
    <Typography variant="h4" sx={{ fontWeight: 800, my: 0.4, lineHeight: 1.1 }}>
      {value}
    </Typography>
    <Typography variant="caption" sx={{ opacity: 0.88 }}>
      {sub}
    </Typography>
  </Box>
);

const StreamBar = ({ label, collected, expected, color }) => {
  const pct = expected > 0 ? Math.min(100, Number(((collected / expected) * 100).toFixed(1))) : 0;
  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.6 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, color: "#1e293b" }}>
          {label}
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 800, color }}>
          {pct}%
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{
          height: 10,
          borderRadius: 5,
          bgcolor: "#f1f5f9",
          "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 5 },
        }}
      />
      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
        {formatKES(collected)} collected of {formatKES(expected)}
      </Typography>
    </Box>
  );
};

export default AdminFees;
