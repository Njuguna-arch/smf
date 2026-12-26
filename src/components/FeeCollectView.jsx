import React, { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  Avatar,
  Chip,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import CheckIcon from "@mui/icons-material/Check";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PaymentsIcon from "@mui/icons-material/Payments";
import {
  fetchStudentFeeDetail,
  recordFeePayment,
  deleteFeePayment,
  formatKES,
  formatShortDate,
  generateReceiptPDF,
} from "../services/feeService";
import { getPhotoUrl, DEFAULT_AVATAR } from "../config";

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

const FeeCollectView = ({
  studentId,
  term,
  year,
  initialCategory = "tuition",
  schoolCode,
  onBack,
  onPaymentChanged,
  onToast,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);

  // Payment form state (Image 3 bottom card)
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("Cash");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = async (keepCategory = false) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchStudentFeeDetail(studentId, { term, year });
      setDetail(data);

      const items = data.items || [];
      let chosen = items.find((i) => i.category === (keepCategory ? selectedCategory : initialCategory));
      if (!chosen) {
        chosen = items.find((i) => i.pending > 0) || items[0];
      }
      if (chosen) {
        setSelectedCategory(chosen.category);
        setAmount(chosen.pending > 0 ? String(chosen.pending) : "");
      }
    } catch (err) {
      console.error("Failed to load student fee detail:", err);
      setError(err.response?.data?.message || "Failed to load student fee details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId, term, year, initialCategory]);

  const handleSelectItem = (item) => {
    setSelectedCategory(item.category);
    setAmount(item.pending > 0 ? String(item.pending) : "");
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (isNaN(numeric) || numeric <= 0) {
      onToast?.("Please enter a valid payment amount greater than 0.", "warning");
      return;
    }

    setSubmitting(true);
    try {
      const res = await recordFeePayment({
        studentId,
        term,
        year,
        category: selectedCategory,
        amount: numeric,
        mode,
        remarks,
      });
      onToast?.(res.message || "Payment recorded successfully!", "success");
      setRemarks("");
      await loadDetail(true);
      onPaymentChanged?.();
    } catch (err) {
      console.error("Payment error:", err);
      onToast?.(err.response?.data?.message || "Failed to record payment", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePayment = async (payment) => {
    if (
      !window.confirm(
        `Delete receipt ${payment.receiptNo} (${formatKES(payment.amount)})? This will restore the student's balance.`
      )
    ) {
      return;
    }
    try {
      await deleteFeePayment(payment._id);
      onToast?.(`Receipt ${payment.receiptNo} deleted`, "info");
      await loadDetail(true);
      onPaymentChanged?.();
    } catch (err) {
      onToast?.(err.response?.data?.message || "Failed to delete receipt", "error");
    }
  };

  if (loading) {
    return (
      <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
        <CircularProgress sx={{ color: "#ea580c" }} />
      </Box>
    );
  }

  if (error || !detail) {
    return (
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ mb: 2 }}>
          Back to List
        </Button>
        <Alert severity="error">{error || "Student not found"}</Alert>
      </Box>
    );
  }

  const s = detail.student;
  const activeItem =
    (detail.items || []).find((i) => i.category === selectedCategory) ||
    detail.items?.[0] || {
      category: "tuition",
      title: `Tuition Fee — ${term} (${year})`,
      due: 0,
      paid: 0,
      pending: 0,
    };

  return (
    <Box>
      {/* Back Button + Student Header Card */}
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={onBack}
        sx={{ mb: 2, fontWeight: 700, color: "#475569" }}
      >
        Back to Grade-wise Fee Status
      </Button>

      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          mb: 2.5,
          borderRadius: 3,
          border: "1px solid #fed7aa",
          background: "linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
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
            sx={{ width: 58, height: 58, bgcolor: "#ea580c", fontWeight: 800 }}
          >
            {(s.name || "S")[0]}
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b" }}>
              {s.name}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
              <Chip size="small" label={s.grade} sx={{ fontWeight: 700, bgcolor: "#f1f5f9" }} />
              <Chip
                size="small"
                label={`ADM: ${s.admissionNumber || "N/A"}`}
                sx={{ fontWeight: 700, bgcolor: "#f1f5f9" }}
              />
              <Chip
                size="small"
                label={s.status}
                sx={{
                  fontWeight: 700,
                  bgcolor: STATUS_STYLE[s.status]?.bg || "#f1f5f9",
                  color: STATUS_STYLE[s.status]?.color || "#334155",
                }}
              />
              {s.lunchOptIn && (
                <Chip size="small" label="Lunch Opted-In" color="success" variant="outlined" sx={{ fontWeight: 600 }} />
              )}
              {s.transportOptIn && (
                <Chip
                  size="small"
                  label={`Transport${s.transportRoute ? ` (${s.transportRoute})` : ""}`}
                  color="info"
                  variant="outlined"
                  sx={{ fontWeight: 600 }}
                />
              )}
            </Stack>
          </Box>
        </Box>

        <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap>
          <MiniSummary label="Total Due" value={formatKES(s.totalDue)} color="#1e293b" />
          <MiniSummary label="Paid" value={formatKES(s.paid)} color="#16a34a" />
          <MiniSummary label="Pending" value={formatKES(s.pending)} color="#dc2626" />
        </Stack>
      </Paper>

      {/* Fee Breakdown Items (Click to choose which fee to collect) */}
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
        <Box sx={{ px: 2.5, py: 2, borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: 1 }}>
          <PaymentsIcon sx={{ color: "#ea580c" }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#1e293b" }}>
            Fee Breakdown — {term} ({year})
          </Typography>
        </Box>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ "& th": { bgcolor: "#fff7ed", color: "#9a3412", fontWeight: 700, fontSize: "0.75rem", letterSpacing: 0.4 } }}>
                <TableCell>FEE ITEM</TableCell>
                <TableCell align="right">DUE</TableCell>
                <TableCell align="right">PAID</TableCell>
                <TableCell align="right">PENDING</TableCell>
                <TableCell align="center">STATUS</TableCell>
                <TableCell align="right">SELECT</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(detail.items || []).map((item) => {
                const isSelected = item.category === selectedCategory;
                const st = STATUS_STYLE[item.status] || STATUS_STYLE.Pending;
                return (
                  <TableRow
                    key={item.category}
                    hover
                    selected={isSelected}
                    sx={{ "&.Mui-selected": { bgcolor: "#fff7ed" } }}
                  >
                    <TableCell sx={{ fontWeight: 700 }}>{item.title}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{formatKES(item.due)}</TableCell>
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
                        sx={{ bgcolor: st.bg, color: st.color, fontWeight: 700, fontSize: "0.72rem" }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {item.status === "Paid" || Number(item.pending || 0) <= 0 ? (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleSelectItem(item)}
                          sx={{
                            borderRadius: 5,
                            fontWeight: 700,
                            px: 2,
                            borderColor: "#86efac",
                            color: "#15803d",
                            bgcolor: isSelected ? "#dcfce7" : "#f0fdf4",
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
                          variant={isSelected ? "contained" : "outlined"}
                          onClick={() => handleSelectItem(item)}
                          sx={{
                            borderRadius: 5,
                            fontWeight: 700,
                            px: 2,
                            ...(isSelected
                              ? { bgcolor: "#ea580c", "&:hover": { bgcolor: "#c2410c" } }
                              : { borderColor: "#fdba74", color: "#ea580c" }),
                          }}
                        >
                          {isSelected ? "Selected" : "Collect"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {s.concessionAmount > 0 && (
                <TableRow sx={{ bgcolor: "#f0fdf4" }}>
                  <TableCell colSpan={2} sx={{ fontWeight: 700, color: "#15803d" }}>
                    Concession / Discount{s.concessionReason ? ` (${s.concessionReason})` : ""}
                  </TableCell>
                  <TableCell colSpan={4} align="right" sx={{ fontWeight: 800, color: "#15803d" }}>
                    − {formatKES(s.concessionAmount)}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* IMAGE 3 TOP CARD: Payment History */}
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
            Payment History
          </Typography>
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
                    letterSpacing: 0.5,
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
              {detail.payments?.length > 0 ? (
                detail.payments.map((p) => {
                  const mStyle = MODE_STYLE[p.mode] || MODE_STYLE.Cash;
                  return (
                    <TableRow key={p._id} hover>
                      <TableCell sx={{ fontFamily: "monospace", fontSize: "0.82rem", color: "#475569" }}>
                        {p.receiptNo}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, color: "#1e293b" }}>
                        {p.title}
                        {p.remarks && (
                          <Typography variant="caption" display="block" color="text.secondary">
                            {p.remarks}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ color: "#16a34a", fontWeight: 800 }}>
                        {formatKES(p.amount)}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={p.mode}
                          sx={{ bgcolor: mStyle.bg, color: mStyle.color, fontWeight: 700, fontSize: "0.75rem" }}
                        />
                      </TableCell>
                      <TableCell sx={{ color: "#475569", whiteSpace: "nowrap" }}>
                        {formatShortDate(p.paymentDate)}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<ReceiptLongIcon fontSize="small" />}
                          onClick={() => generateReceiptPDF(p, schoolCode)}
                          sx={{
                            borderRadius: 2,
                            borderColor: "#cbd5e1",
                            color: "#334155",
                            fontWeight: 600,
                            mr: 0.5,
                          }}
                        >
                          Receipt
                        </Button>
                        <Tooltip title="Delete Receipt">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => handleDeletePayment(p)}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4, color: "text.secondary" }}>
                    No payments recorded yet for {s.name}.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* IMAGE 3 BOTTOM CARD: Collect Form */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          borderRadius: 3,
          border: "1px solid #e2e8f0",
          bgcolor: "#fff",
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e293b", mb: 2.5 }}>
          Collect — {activeItem.title}
        </Typography>

        <form onSubmit={handleConfirmPayment}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              gap: 2.5,
              mb: 2.5,
            }}
          >
            <TextField
              label="AMOUNT PAYING (KES)"
              type="number"
              required
              fullWidth
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputProps={{ min: 1, step: "any" }}
              helperText={`Remaining balance for this item: ${formatKES(activeItem.pending)}`}
              sx={{
                "& .MuiOutlinedInput-root.Mui-focused fieldset": {
                  borderColor: "#ea580c",
                  borderWidth: 2,
                },
              }}
            />
            <FormControl fullWidth required>
              <InputLabel>PAYMENT MODE</InputLabel>
              <Select
                value={mode}
                label="PAYMENT MODE"
                onChange={(e) => setMode(e.target.value)}
              >
                <MenuItem value="Cash">Cash</MenuItem>
                <MenuItem value="Bank">Bank</MenuItem>
                <MenuItem value="MPesa">MPesa</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="REMARKS (OPTIONAL)"
              fullWidth
              placeholder="MPesa code, bank reference, notes..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Box>

          <Stack direction="row" spacing={1.5}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <CheckIcon />}
              sx={{
                px: 3.5,
                borderRadius: 2.5,
                fontWeight: 700,
                bgcolor: "#f97316",
                "&:hover": { bgcolor: "#ea580c" },
              }}
            >
              {submitting ? "Recording..." : "Confirm & Record"}
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={onBack}
              sx={{
                px: 3,
                borderRadius: 2.5,
                fontWeight: 700,
                borderColor: "#cbd5e1",
                color: "#334155",
              }}
            >
              Cancel
            </Button>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
};

const MiniSummary = ({ label, value, color }) => (
  <Box>
    <Typography variant="caption" sx={{ fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
      {label}
    </Typography>
    <Typography variant="h6" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>
      {value}
    </Typography>
  </Box>
);

export default FeeCollectView;
