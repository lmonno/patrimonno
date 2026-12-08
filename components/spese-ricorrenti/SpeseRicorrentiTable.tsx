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
  Divider,
  TextField,
  InputAdornment,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import SwapVertIcon from "@mui/icons-material/SwapVert";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import SpesaRicorrenteForm, { type SpesaRicorrenteData } from "./SpesaRicorrenteForm";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import { formatItalianNumber } from "@/lib/formatNumbers";
import { MESI_LUNGHI } from "@/components/ui/MonthYearPicker";

const PERIODICITA_LABELS: Record<string, string> = {
  MENSILE: "Mensile",
  TRIMESTRALE: "Trimestrale",
  SEMESTRALE: "Semestrale",
  ANNUALE: "Annuale",
};

const DIVISORE_MESE: Record<string, number> = {
  MENSILE: 1,
  TRIMESTRALE: 3,
  SEMESTRALE: 6,
  ANNUALE: 12,
};

function calcolaImportoMensile(importo: string | number, periodicita: string): number {
  const val = typeof importo === "string" ? parseFloat(importo) : importo;
  const divisore = DIVISORE_MESE[periodicita] ?? 1;
  return Math.round((val / divisore) * 100) / 100;
}

// ─── Sortable Table Row ───
function SortableTableRow({
  spesa,
  reordering,
  children,
}: {
  spesa: SpesaRicorrenteData;
  reordering: boolean;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: spesa.id,
    disabled: !reordering,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <TableRow ref={setNodeRef} style={style} hover={!reordering}>
      {reordering && (
        <TableCell sx={{ px: 0.5, width: 40, cursor: "grab" }} {...attributes} {...listeners}>
          <DragIndicatorIcon color="action" />
        </TableCell>
      )}
      {children}
    </TableRow>
  );
}

// ─── Sortable Card ───
function SortableCard({
  spesa,
  reordering,
  children,
}: {
  spesa: SpesaRicorrenteData;
  reordering: boolean;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: spesa.id,
    disabled: !reordering,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <Card ref={setNodeRef} style={style} variant="outlined">
      <CardContent sx={{ py: 1.5, px: 2, "&:last-child": { pb: 1.5 } }}>
        {reordering && (
          <Box
            sx={{ display: "flex", justifyContent: "center", mb: 0.5, cursor: "grab", touchAction: "none" }}
            {...attributes}
            {...listeners}
          >
            <DragIndicatorIcon color="action" />
          </Box>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

export default function SpeseRicorrentiTable() {
  const [spese, setSpese] = useState<SpesaRicorrenteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSpesa, setEditingSpesa] = useState<SpesaRicorrenteData | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" as "success" | "error" });
  const [searchQuery, setSearchQuery] = useState("");

  // Drag and drop
  const [reordering, setReordering] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const pointerSensor = useSensor(PointerSensor, { activationConstraint: { distance: 8 } });
  const touchSensor = useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } });
  const keyboardSensor = useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates });
  const sensors = useSensors(pointerSensor, touchSensor, keyboardSensor);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/spese-ricorrenti");
      if (res.ok) setSpese(await res.json());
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
      const res = await fetch(`/api/spese-ricorrenti/${deleteId}`, { method: "DELETE" });
      if (res.ok) {
        setSnackbar({ open: true, message: "Spesa eliminata", severity: "success" });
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

  const filteredSpese = searchQuery.trim()
    ? (() => {
        const terms = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
        return spese.filter((s) => {
          const searchable = [
            s.nome,
            PERIODICITA_LABELS[s.periodicita],
            s.pagatori.map((p) => `${p.intestatario.nome} ${p.intestatario.cognome}`).join(" "),
            s.note ?? "",
          ].join(" ").toLowerCase();
          return terms.every((t) => searchable.includes(t));
        });
      })()
    : spese;

  const totaleMensile = filteredSpese.reduce(
    (sum, s) => sum + calcolaImportoMensile(s.importo, s.periodicita),
    0
  );

  const speseIds = filteredSpese.map((s) => s.id);
  const activeSaldo = activeDragId ? spese.find((s) => s.id === activeDragId) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = spese.findIndex((s) => s.id === active.id);
    const newIndex = spese.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const newSpese = arrayMove(spese, oldIndex, newIndex);
    setSpese(newSpese);

    const ordine = newSpese.map((s, i) => ({ id: s.id, ordine: i + 1 }));

    try {
      const res = await fetch("/api/spese-ricorrenti/ordine", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ordine }),
      });
      if (!res.ok) {
        setSpese(spese);
        setSnackbar({ open: true, message: "Errore nel salvataggio dell'ordine", severity: "error" });
      }
    } catch {
      setSpese(spese);
      setSnackbar({ open: true, message: "Errore di connessione", severity: "error" });
    }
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
          Spese Ricorrenti
        </Typography>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
          <TextField
            size="small"
            placeholder="Cerca..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: searchQuery ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearchQuery("")} edge="end">
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              },
            }}
            sx={{ width: isMobile ? 140 : 200 }}
          />
          {spese.length > 1 && (
            <Tooltip title={reordering ? "Fine riordino" : "Riordina"}>
              <IconButton
                onClick={() => { setReordering(!reordering); setSearchQuery(""); }}
                color={reordering ? "primary" : "default"}
                size={isMobile ? "small" : "medium"}
              >
                <SwapVertIcon />
              </IconButton>
            </Tooltip>
          )}
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setFormOpen(true)}
            size={isMobile ? "small" : "medium"}
          >
            {isMobile ? "Nuova" : "Nuova Spesa"}
          </Button>
        </Box>
      </Box>

      {/* Riepilogo totale mensile */}
      {filteredSpese.length > 0 && (
        <Paper sx={{ p: 2, mb: 3, bgcolor: "primary.50" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="subtitle1" fontWeight={600}>
              Totale mensile complessivo
            </Typography>
            <Typography variant="h5" fontWeight={700} fontFamily="monospace" color="primary.main">
              {formatItalianNumber(totaleMensile)} €
            </Typography>
          </Box>
        </Paper>
      )}

      {spese.length === 0 ? (
        <EmptyState message="Nessuna spesa ricorrente registrata" />
      ) : filteredSpese.length === 0 ? (
        <EmptyState message="Nessun risultato per la ricerca" />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={speseIds} strategy={verticalListSortingStrategy}>
            {isMobile ? (
              /* ─── MOBILE: Card layout ─── */
              <Stack spacing={1.5}>
                {filteredSpese.map((s) => {
                  const mensile = calcolaImportoMensile(s.importo, s.periodicita);
                  return (
                    <SortableCard key={s.id} spesa={s} reordering={reordering}>
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body1" fontWeight={600} noWrap>
                            {s.nome}
                          </Typography>
                          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.5 }}>
                            <Chip label={PERIODICITA_LABELS[s.periodicita]} size="small" variant="outlined" color="primary" />
                            {s.meseScadenza && (
                              <Chip
                                label={`Scad. ${MESI_LUNGHI[s.meseScadenza - 1]}${s.annoScadenza ? ` ${s.annoScadenza}` : ""}`}
                                size="small"
                                variant="outlined"
                              />
                            )}
                          </Box>
                          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
                            {s.pagatori.map((p) => `${p.intestatario.nome} ${p.intestatario.cognome}`).join(", ")}
                          </Typography>
                        </Box>
                        <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                          <Typography variant="body1" fontWeight={700} fontFamily="monospace">
                            {formatItalianNumber(s.importo)} €
                          </Typography>
                          {s.periodicita !== "MENSILE" && (
                            <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                              {formatItalianNumber(mensile)} €/mese
                            </Typography>
                          )}
                        </Box>
                      </Box>
                      {s.note && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
                          {s.note}
                        </Typography>
                      )}
                      {!reordering && (
                        <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 0.5 }}>
                          <IconButton size="small" onClick={() => setEditingSpesa(s)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" color="error" onClick={() => setDeleteId(s.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      )}
                    </SortableCard>
                  );
                })}
              </Stack>
            ) : (
              /* ─── DESKTOP: Table layout ─── */
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      {reordering && <TableCell sx={{ width: 40 }} />}
                      <TableCell><strong>Nome</strong></TableCell>
                      <TableCell><strong>Periodicità</strong></TableCell>
                      <TableCell align="right"><strong>Importo</strong></TableCell>
                      <TableCell align="right"><strong>€/mese</strong></TableCell>
                      <TableCell><strong>Pagatori</strong></TableCell>
                      <TableCell><strong>Scadenza</strong></TableCell>
                      <TableCell><strong>Note</strong></TableCell>
                      {!reordering && <TableCell />}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredSpese.map((s) => {
                      const mensile = calcolaImportoMensile(s.importo, s.periodicita);
                      return (
                        <SortableTableRow key={s.id} spesa={s} reordering={reordering}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={500}>
                              {s.nome}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip label={PERIODICITA_LABELS[s.periodicita]} size="small" variant="outlined" color="primary" />
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 600, fontFamily: "monospace", fontSize: "0.95rem" }}>
                            {formatItalianNumber(s.importo)} €
                          </TableCell>
                          <TableCell align="right" sx={{ fontFamily: "monospace", fontSize: "0.95rem", color: "text.secondary" }}>
                            {formatItalianNumber(mensile)} €
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                              {s.pagatori.map((p) => (
                                <Chip
                                  key={p.intestatario.id}
                                  label={`${p.intestatario.nome} ${p.intestatario.cognome}`}
                                  size="small"
                                  variant="outlined"
                                />
                              ))}
                            </Box>
                          </TableCell>
                          <TableCell>
                            {s.meseScadenza
                              ? `${MESI_LUNGHI[s.meseScadenza - 1]}${s.annoScadenza ? ` ${s.annoScadenza}` : ""}`
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color="text.secondary">
                              {s.note || "—"}
                            </Typography>
                          </TableCell>
                          {!reordering && (
                            <TableCell align="right" sx={{ px: 1 }}>
                              <Tooltip title="Modifica">
                                <IconButton size="small" onClick={() => setEditingSpesa(s)}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Elimina">
                                <IconButton size="small" color="error" onClick={() => setDeleteId(s.id)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          )}
                        </SortableTableRow>
                      );
                    })}
                    <TableRow>
                      {reordering && <TableCell />}
                      <TableCell colSpan={3} align="right">
                        <Typography fontWeight={700}>Totale mensile</Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, fontFamily: "monospace", fontSize: "1rem" }}>
                        {formatItalianNumber(totaleMensile)} €
                      </TableCell>
                      <TableCell colSpan={reordering ? 3 : 4} />
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </SortableContext>
          <DragOverlay>
            {activeSaldo && (
              <Paper elevation={8} sx={{ p: 2, opacity: 0.9 }}>
                <Typography fontWeight={600}>{activeSaldo.nome}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatItalianNumber(activeSaldo.importo)} € · {PERIODICITA_LABELS[activeSaldo.periodicita]}
                </Typography>
              </Paper>
            )}
          </DragOverlay>
        </DndContext>
      )}

      <SpesaRicorrenteForm
        open={formOpen || !!editingSpesa}
        onClose={() => { setFormOpen(false); setEditingSpesa(null); }}
        onSave={() => {
          fetchData();
          setSnackbar({ open: true, message: editingSpesa ? "Spesa aggiornata" : "Spesa salvata", severity: "success" });
        }}
        spesa={editingSpesa ?? undefined}
      />

      <ConfirmDialog
        open={!!deleteId}
        title="Elimina Spesa Ricorrente"
        message="Sei sicuro di voler eliminare questa spesa? L'operazione non è reversibile."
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
