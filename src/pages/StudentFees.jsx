import React, { useEffect, useState, useMemo, useContext } from "react";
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
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  LinearProgress,
  CircularProgress,
  Alert,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import DownloadIcon from "@mui/icons-material/Download";
import RefreshIcon from "@mui/icons-material/Refresh";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import DirectionsBusIcon from "@mui/icons-material/DirectionsBus";
import SchoolIcon from "@mui/icons-material/School";
import jsPDF from "jspdf";
import { UserContext } from "../context/UserContext";
import {
  fetchStudentFeeDetail,
  formatKES,
  formatShortDate,
  generateReceiptPDF,
} from "../services/feeService";

const TERMS = ["Term 1", "Term 2", "Term 3"];

const STATUS_STYLE = {
  Paid: { bg: "#e8f5e9", color: "#1b5e20" },
  Partial: { bg: "#e3f2fd", color: "#0d47a1" },
  Pending: { bg: "#fff8e1", color: "#b45309" },
};

const MODE_STYLE = {
  Cash: { bg: "#e8f5e9", color: "#1b5e20" },
  Bank: { bg: "#e3f2fd", color: "#0d47a1" },
  MPesa: { bg: "#f3e5f5", color: "#6a1b9a" },
};

const CATEGORY_ICON = {
  tuition: <SchoolIcon fontSize="small" sx={{ color: "#2e7d32" }} />,
  lunch: <RestaurantIcon fontSize="small" sx={{ color: "#ea580c" }} />,
  transport: <DirectionsBusIcon fontSize="small" sx={{ color: "#1565c0" }} />,
};

const StudentFees = () => {
  const { user } = useContext(UserContext);
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () =>
      Array.from(
        new Set([currentYear - 1, currentYear, currentYear + 1, 2026, 2027])
      ).sort((a, b) => b - a),
    [currentYear]
  );

  const [term, setTerm] = useState("Term 1");
  const [year, setYear] = useState(currentYear);
  const [historyScope, setHistoryScope] = useState("all"); // "all" | "term"

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);

  const loadFees = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchStudentFeeDetail("me", { term, year });
      setDetail(data);
    } catch (err) {
      console.error("Failed to fetch student fees:", err);
      setError(
        err.response?.data?.message || "Failed to load your fee statement"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, year]);

  const student = detail?.student || {
    name: user?.name || "Student",
    admissionNumber: user?.admissionNumber || "",
    grade: user?.grade || "",
    totalDue: 0,
    paid: 0,
    pending: 0,
    status: "Pending",
    lunchOptIn: false,
    transportOptIn: false,
    concessionAmount: 0,
    concessionReason: "",
  };

  const schoolCode = detail?.schoolCode || user?.schoolCode || "EduSphere";
  const items = detail?.items || [];
  const displayedPayments =
    historyScope === "term"
      ? detail?.termPayments || []
      : detail?.payments || [];

  const paidPercent =
    student.totalDue > 0
      ? Math.min(100, Number(((student.paid / student.totalDue) * 100).toFixed(1)))
      : 100;

  const downloadStatementPDF = () => {
    if (!detail) return;
    const doc = new jsPDF();

    // Header banner
    doc.setFillColor(27, 94, 32);
    doc.rect(0, 0, 210, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.text("STUDENT FEE STATEMENT", 14, 14);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(
      `School: ${schoolCode}  |  ${term} (${year})  |  Generated: ${new Date().toLocaleDateString("en-GB")}`,
      14,
      22
    );

    // Student Info
    doc.setTextColor(33, 33, 33);
    doc.setFontSize(10.5);
    doc.setFont("helvetica", "bold");
    doc.text(`Student: ${student.name}`, 14, 42);
    doc.text(`ADM Number: ${student.admissionNumber || "—"}`, 14, 49);
    doc.text(`Grade: ${student.grade || "—"}`, 120, 42);
    doc.text(`Status: ${student.status}`, 120, 49);

    // Summary Box
    doc.setFillColor(241, 248, 233);
    doc.setDrawColor(165, 214, 167);
    doc.roundedRect(14, 56, 182, 20, 2, 2, "FD");
    doc.setFontSize(10);
    doc.setTextColor(33, 33, 33);
    doc.text(`Total Due: ${formatKES(student.totalDue)}`, 22, 68);
    doc.setTextColor(27, 94, 32);
    doc.text(`Total Paid: ${formatKES(student.paid)}`, 84, 68);
    doc.setTextColor(183, 28, 28);
    doc.text(`Balance: ${formatKES(student.pending)}`, 148, 68);

    // Breakdown Table
    let y = 88;
    doc.setTextColor(33, 33, 33);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Fee Breakdown", 14, y);
    y += 7;

    doc.setFillColor(232, 245, 233);
    doc.rect(14, y - 4, 182, 8, "F");
    doc.setFontSize(9);
    doc.text("ITEM", 18, y + 1);
    doc.text("DUE", 112, y + 1);
    doc.text("PAID", 142, y + 1);
    doc.text("PENDING", 170, y + 1);
    y += 9;

    doc.setFont("helvetica", "normal");
    items.forEach((item) => {
      doc.text(item.title, 18, y);
      doc.text(formatKES(item.due), 112, y);
      doc.text(formatKES(item.paid), 142, y);
      doc.text(formatKES(item.pending), 170, y);
      y += 7;
    });

    if (student.concessionAmount > 0) {
      doc.setTextColor(27, 94, 32);
      doc.text(
        `Concession / Discount${student.concessionReason ? ` (${student.concessionReason})` : ""}`,
        18,
        y
      );
      doc.text(`- ${formatKES(student.concessionAmount)}`, 112, y);
      y += 7;
    }

    // Payments Table
    y += 8;
    doc.setTextColor(33, 33, 33);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(`Payment History (${term} ${year})`, 14, y);
    y += 7;

    doc.setFillColor(255, 247, 237);
    doc.rect(14, y - 4, 182, 8, "F");
    doc.setFontSize(8.5);
    doc.text("RECEIPT NO", 18, y + 1);
    doc.text("DESCRIPTION", 64, y + 1);
    doc.text("MODE", 128, y + 1);
    doc.text("DATE", 148, y + 1);
    doc.text("AMOUNT", 172, y + 1);
    y += 9;

    doc.setFont("helvetica", "normal");
    const termPays = detail.termPayments || [];
    if (termPays.length === 0) {
      doc.text("No payments recorded for this term yet.", 18, y);
    } else {
      termPays.forEach((p) => {
        if (y > 275) {
          doc.addPage();
          y = 20;
        }
        doc.text(p.receiptNo, 18, y);
        doc.text(p.title.slice(0, 32), 64, y);
        doc.text(p.mode, 128, y);
        doc.text(formatShortDate(p.paymentDate), 148, y);
        doc.text(formatKES(p.amount), 172, y);
        y += 7;
      });
    }

    const safeAdm = (student.admissionNumber || "student").replace(/[^a-zA-Z0-9]/g, "_");
    doc.save(`fee_statement_${safeAdm}_${term.replace(/\s+/g, "")}_${year}.pdf`);
  };

  return (
    <Box sx={{ maxWidth: 1140, mx: "auto", p: { xs: 1.5, md: 3 } }}>
      {/* Hero Banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          mb: 3,
          borderRadius: 3,
          color: "#fff",
          background:
            "linear-gradient(135deg, #1b5e20 0%, #2e7d32 55%, #ea580c 100%)",
          boxShadow: "0 10px 24px rgba(27,94,32,0.2)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
            <AccountBalanceWalletIcon />
            <Typography
              variant="overline"
              sx={{ fontWeight: 700, letterSpacing: 1.2, opacity: 0.92 }}
            >
              Student Fees &amp; Receipts
            </Typography>
          </Stack>
          <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.15 }}>
            {student.name}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.92, mt: 0.5 }}>
            {student.grade || "—"} · ADM: {student.admissionNumber || "—"} · View your live fee balance and download official payment receipts.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
          <FormControl
            size="small"
            sx={{ minWidth: 115, bgcolor: "rgba(255,255,255,0.95)", borderRadius: 1.5 }}
          >
            <InputLabel>Term</InputLabel>
            <Select
              value={term}
              label="Term"
              onChange={(e) => setTerm(e.target.value)}
            >
              {TERMS.map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            sx={{ minWidth: 96, bgcolor: "rgba(255,255,255,0.95)", borderRadius: 1.5 }}
          >
            <InputLabel>Year</InputLabel>
            <Select
              value={year}
              label="Year"
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<RefreshIcon />}
            onClick={loadFees}
            sx={{
              bgcolor: "rgba(255,255,255,0.2)",
              color: "#fff",
              fontWeight: 700,
              "&:hover": { bgcolor: "rgba(255,255,255,0.3)" },
            }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={downloadStatementPDF}
            disabled={!detail}
            sx={{
              bgcolor: "#fff",
              color: "#1b5e20",
              fontWeight: 700,
              "&:hover": { bgcolor: "#e8f5e9" },
            }}
          >
            Statement PDF
          </Button>
        </Stack>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          {error}
        </Alert>
      )}

      {loading && !detail ? (
        <Box sx={{ py: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <CircularProgress color="success" />
          <Typography color="text.secondary">Loading your fee account...</Typography>
        </Box>
      ) : (
        <>
          {/* 4 Gradient Summary Cards */}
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
              label={`Total Due (${term})`}
              value={formatKES(student.totalDue)}
              sub={
                student.concessionAmount > 0
                  ? `Includes −${formatKES(student.concessionAmount)} concession`
                  : "Term charges"
              }
              gradient="linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)"
              icon={<AccountBalanceWalletIcon />}
            />
            <GradientCard
              label="Total Paid"
              value={formatKES(student.paid)}
              sub={`${paidPercent}% cleared`}
              gradient="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
              icon={<CheckCircleIcon />}
            />
            <GradientCard
              label="Pending Balance"
              value={formatKES(student.pending)}
              sub={student.pending === 0 ? "Fully cleared!" : "Balance remaining"}
              gradient={
                student.pending === 0
                  ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
                  : "linear-gradient(135deg, #fb923c 0%, #ea580c 100%)"
              }
              icon={<PendingActionsIcon />}
            />
            <GradientCard
              label="Status"
              value={student.status}
              sub={`${(detail?.termPayments || []).length} payment${(detail?.termPayments || []).length === 1 ? "" : "s"} this term`}
              gradient="linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)"
              icon={<ReceiptLongIcon />}
            />
          </Box>

          {/* Payment Progress Bar */}
          <Paper
            elevation={0}
            sx={{
              p: 2.25,
              mb: 2.5,
              borderRadius: 3,
              border: "1px solid #e2e8f0",
              bgcolor: "#fff",
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#1e293b" }}>
                {term} {year} Payment Progress
              </Typography>
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 800, color: paidPercent >= 100 ? "#16a34a" : "#ea580c" }}
              >
                {paidPercent}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={paidPercent}
              sx={{
                height: 10,
                borderRadius: 5,
                bgcolor: "#f1f5f9",
                "& .MuiLinearProgress-bar": {
                  bgcolor: paidPercent >= 100 ? "#16a34a" : "#f97316",
                  borderRadius: 5,
                },
              }}
            />
          </Paper>

          {/* Fee Breakdown Card */}
          <Paper
            elevation={0}
            sx={{
              mb: 2.5,
              borderRadius: 3,
              border: "1px solid #e2e8f0",
              bgcolor: "#fff",
              overflow: "hidden",
            }}
          >
            <Box sx={{ px: 2.5, py: 2, borderBottom: "1px solid #f1f5f9" }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b" }}>
                Fee Breakdown — {term} ({year})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Tuition plus any optional services (Lunch / Transport) assigned to your account.
              </Typography>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow
                    sx={{
                      "& th": {
                        bgcolor: "#e8f5e9",
                        color: "#1b5e20",
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        letterSpacing: 0.4,
                        py: 1.4,
                      },
                    }}
                  >
                    <TableCell>FEE ITEM</TableCell>
                    <TableCell align="right">AMOUNT DUE</TableCell>
                    <TableCell align="right">PAID</TableCell>
                    <TableCell align="right">PENDING</TableCell>
                    <TableCell align="center">STATUS</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((item) => {
                    const st = STATUS_STYLE[item.status] || STATUS_STYLE.Pending;
                    return (
                      <TableRow key={item.category} hover>
                        <TableCell>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                            {CATEGORY_ICON[item.category]}
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {item.title}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {formatKES(item.due)}
                        </TableCell>
                        <TableCell align="right" sx={{ color: "#16a34a", fontWeight: 700 }}>
                          {formatKES(item.paid)}
                        </TableCell>
                        <TableCell align="right" sx={{ color: "#dc2626", fontWeight: 700 }}>
                          {formatKES(item.pending)}
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            size="small"
                            label={item.status}
                            sx={{
                              bgcolor: st.bg,
                              color: st.color,
                              fontWeight: 700,
                              fontSize: "0.72rem",
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {student.concessionAmount > 0 && (
                    <TableRow sx={{ bgcolor: "#f0fdf4" }}>
                      <TableCell sx={{ fontWeight: 700, color: "#15803d" }}>
                        Concession / Discount
                        {student.concessionReason ? ` (${student.concessionReason})` : ""}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: "#15803d" }}>
                        − {formatKES(student.concessionAmount)}
                      </TableCell>
                      <TableCell colSpan={3} />
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Payment History & Receipts Card */}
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
                px: 2.5,
                py: 2,
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
              }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b" }}>
                  Payment History &amp; Receipts
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Click Receipt on any payment to download your official PDF receipt.
                </Typography>
              </Box>
              <Stack direction="row" spacing={0.75}>
                <Chip
                  label={`All Payments (${(detail?.payments || []).length})`}
                  clickable
                  size="small"
                  color={historyScope === "all" ? "success" : "default"}
                  variant={historyScope === "all" ? "filled" : "outlined"}
                  onClick={() => setHistoryScope("all")}
                  sx={{ fontWeight: 700 }}
                />
                <Chip
                  label={`${term} ${year} (${(detail?.termPayments || []).length})`}
                  clickable
                  size="small"
                  color={historyScope === "term" ? "success" : "default"}
                  variant={historyScope === "term" ? "filled" : "outlined"}
                  onClick={() => setHistoryScope("term")}
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
            </Box>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow
                    sx={{
                      "& th": {
                        bgcolor: "#fff7ed",
                        color: "#64748b",
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        letterSpacing: 0.4,
                        py: 1.5,
                      },
                    }}
                  >
                    <TableCell>RECEIPT NO</TableCell>
                    <TableCell>TITLE</TableCell>
                    <TableCell align="right">AMOUNT</TableCell>
                    <TableCell align="center">MODE</TableCell>
                    <TableCell>DATE</TableCell>
                    <TableCell align="right">ACTION</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {displayedPayments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        align="center"
                        sx={{ py: 5, color: "text.secondary" }}
                      >
                        <ReceiptLongIcon sx={{ fontSize: 40, color: "#cbd5e1", mb: 1 }} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          No payments recorded yet. Once a payment is confirmed by the school office, your receipt will appear here automatically.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    displayedPayments.map((p) => {
                      const mStyle = MODE_STYLE[p.mode] || MODE_STYLE.Cash;
                      return (
                        <TableRow key={p._id} hover>
                          <TableCell
                            sx={{
                              fontFamily: "monospace",
                              fontSize: "0.82rem",
                              color: "#475569",
                            }}
                          >
                            {p.receiptNo}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600, color: "#1e293b" }}>
                            {p.title}
                            {p.remarks && (
                              <Typography
                                variant="caption"
                                display="block"
                                color="text.secondary"
                              >
                                {p.remarks}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{ color: "#16a34a", fontWeight: 800 }}
                          >
                            {formatKES(p.amount)}
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              size="small"
                              label={p.mode}
                              sx={{
                                bgcolor: mStyle.bg,
                                color: mStyle.color,
                                fontWeight: 700,
                                fontSize: "0.75rem",
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ color: "#475569", whiteSpace: "nowrap" }}>
                            {formatShortDate(p.paymentDate)}
                          </TableCell>
                          <TableCell align="right">
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<ReceiptLongIcon fontSize="small" />}
                              onClick={() => generateReceiptPDF(p, schoolCode)}
                              sx={{
                                borderRadius: 2,
                                borderColor: "#cbd5e1",
                                color: "#1e293b",
                                fontWeight: 700,
                                "&:hover": {
                                  borderColor: "#2e7d32",
                                  bgcolor: "#e8f5e9",
                                  color: "#1b5e20",
                                },
                              }}
                            >
                              Receipt
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}
    </Box>
  );
};

const GradientCard = ({ label, value, sub, gradient, icon }) => (
  <Box
    sx={{
      p: 2.25,
      borderRadius: 3,
      color: "#fff",
      background: gradient,
      boxShadow: "0 8px 20px rgba(15,23,42,0.12)",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      minHeight: 112,
    }}
  >
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <Typography variant="body2" sx={{ fontWeight: 600, opacity: 0.92 }}>
        {label}
      </Typography>
      <Box sx={{ opacity: 0.85, display: "flex" }}>{icon}</Box>
    </Box>
    <Typography variant="h5" sx={{ fontWeight: 800, my: 0.35, lineHeight: 1.15 }}>
      {value}
    </Typography>
    <Typography variant="caption" sx={{ opacity: 0.88 }}>
      {sub}
    </Typography>
  </Box>
);

export default StudentFees;
