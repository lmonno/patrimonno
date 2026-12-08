"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Box,
  Typography,
  Button,
  Chip,
  CircularProgress,
  Alert,
  Snackbar,
  IconButton,
  Tooltip,
  Card,
  CardContent,
  Stack,
  Link as MuiLink,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import AssicurazioneForm, { type AssicurazioneData } from "./AssicurazioneForm";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("it-IT", { day: "2-digit", month: "long", year: "numeric" });
}

function isExpiringSoon(dateStr: string): boolean {
  const now = new Date();
  const scadenza = new Date(dateStr);
  const diffMs = scadenza.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays <= 30 && diffDays >= 0;
}

function isExpired(dateStr: string): boolean {
  return new Date(dateStr) < new Date();
}

export default function AssicurazioniPage() {
  const [assicurazioni, setAssicurazioni] = useState<AssicurazioneData[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssicurazioneData | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" as "success" | "error" });

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/assicurazioni");
      if (res.ok) setAssicurazioni(await res.json());
    } catch {
      setSnackbar({ open: true, message: "Errore nel caricamento", severity: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/assicurazioni/${deleteId}`, { method: "DELETE" });
      if (res.ok) {
        setSnackbar({ open: true, message: "Assicurazione eliminata", severity: "success" });
        fetchData();
      } else {
        setSnackbar({ open: true, message: "Errore durante l'eliminazione", severity: "error" });
      }
    } catch {
      setSnackbar({ open: true, message: "Errore di connessione", severity: "error" });
    } finally {
      setDeleteLoading(false);
      setDeleteId(null);
    }
  };

  const getStatusChip = (scadenza: string) => {
    if (isExpired(scadenza)) {
      return <Chip label="Scaduta" size="small" color="error" />;
    }
    if (isExpiringSoon(scadenza)) {
      return <Chip label="In scadenza" size="small" color="warning" icon={<WarningAmberIcon />} />;
    }
    return <Chip label="Attiva" size="small" color="success" />;
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", gap: 2 }}>
        <Typography variant="h5" fontWeight={600}>
          Assicurazioni
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setFormOpen(true)}
          size={isMobile ? "small" : "medium"}
        >
          {isMobile ? "Nuova" : "Nuova Assicurazione"}
        </Button>
      </Box>

      {assicurazioni.length === 0 ? (
        <EmptyState message="Nessuna assicurazione registrata" />
      ) : isMobile ? (
        /* ─── MOBILE: Card layout ─── */
        <Stack spacing={1.5}>
          {assicurazioni.map((a) => (
            <Card key={a.id} variant="outlined">
              <CardContent sx={{ py: 1.5, px: 2, "&:last-child": { pb: 1.5 } }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body1" fontWeight={600} noWrap>
                      {a.cosaAssicurato}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                      {a.assicuratore}
                    </Typography>
                  </Box>
                  <Box sx={{ flexShrink: 0 }}>
                    {getStatusChip(a.scadenza)}
                  </Box>
                </Box>

                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Beneficiario:</strong> {a.beneficiario}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    <strong>Scadenza:</strong> {formatDate(a.scadenza)}
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 1 }}>
                  {a.linkDocumenti ? (
                    <MuiLink href={a.linkDocumenti} target="_blank" rel="noopener" variant="caption" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      Documentazione <OpenInNewIcon sx={{ fontSize: 14 }} />
                    </MuiLink>
                  ) : (
                    <Box />
                  )}
                  <Box>
                    <IconButton size="small" onClick={() => setEditing(a)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => setDeleteId(a.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      ) : (
        /* ─── DESKTOP: Table layout ─── */
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Cosa è assicurato</strong></TableCell>
                <TableCell><strong>Assicuratore</strong></TableCell>
                <TableCell><strong>Beneficiario</strong></TableCell>
                <TableCell><strong>Scadenza</strong></TableCell>
                <TableCell><strong>Stato</strong></TableCell>
                <TableCell><strong>Documenti</strong></TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {assicurazioni.map((a) => (
                <TableRow key={a.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {a.cosaAssicurato}
                    </Typography>
                  </TableCell>
                  <TableCell>{a.assicuratore}</TableCell>
                  <TableCell>{a.beneficiario}</TableCell>
                  <TableCell>{formatDate(a.scadenza)}</TableCell>
                  <TableCell>{getStatusChip(a.scadenza)}</TableCell>
                  <TableCell>
                    {a.linkDocumenti ? (
                      <Tooltip title={a.linkDocumenti}>
                        <MuiLink href={a.linkDocumenti} target="_blank" rel="noopener" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          Apri <OpenInNewIcon sx={{ fontSize: 16 }} />
                        </MuiLink>
                      </Tooltip>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ px: 1 }}>
                    <Tooltip title="Modifica">
                      <IconButton size="small" onClick={() => setEditing(a)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Elimina">
                      <IconButton size="small" color="error" onClick={() => setDeleteId(a.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <AssicurazioneForm
        open={formOpen || !!editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSave={() => {
          fetchData();
          setSnackbar({ open: true, message: editing ? "Assicurazione aggiornata" : "Assicurazione salvata", severity: "success" });
        }}
        assicurazione={editing ?? undefined}
      />

      <ConfirmDialog
        open={!!deleteId}
        title="Elimina Assicurazione"
        message="Sei sicuro di voler eliminare questa assicurazione? L'operazione non è reversibile."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        loading={deleteLoading}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
