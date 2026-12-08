"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Stack,
  CircularProgress,
  useMediaQuery,
  useTheme,
} from "@mui/material";

export interface AssicurazioneData {
  id: string;
  assicuratore: string;
  beneficiario: string;
  scadenza: string;
  cosaAssicurato: string;
  linkDocumenti: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  assicurazione?: AssicurazioneData;
}

export default function AssicurazioneForm({ open, onClose, onSave, assicurazione }: Props) {
  const [assicuratore, setAssicuratore] = useState("");
  const [beneficiario, setBeneficiario] = useState("");
  const [scadenza, setScadenza] = useState("");
  const [cosaAssicurato, setCosaAssicurato] = useState("");
  const [linkDocumenti, setLinkDocumenti] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  useEffect(() => {
    if (open) {
      if (assicurazione) {
        setAssicuratore(assicurazione.assicuratore);
        setBeneficiario(assicurazione.beneficiario);
        setScadenza(assicurazione.scadenza.slice(0, 10));
        setCosaAssicurato(assicurazione.cosaAssicurato);
        setLinkDocumenti(assicurazione.linkDocumenti || "");
      } else {
        setAssicuratore("");
        setBeneficiario("");
        setScadenza("");
        setCosaAssicurato("");
        setLinkDocumenti("");
      }
      setErrors({});
    }
  }, [open, assicurazione]);

  const handleSave = async () => {
    const newErrors: Record<string, string> = {};
    if (!assicuratore.trim()) newErrors.assicuratore = "L'assicuratore è obbligatorio";
    if (!beneficiario.trim()) newErrors.beneficiario = "Il beneficiario è obbligatorio";
    if (!scadenza) newErrors.scadenza = "La scadenza è obbligatoria";
    if (!cosaAssicurato.trim()) newErrors.cosaAssicurato = "Indicare cosa è assicurato";
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        assicuratore: assicuratore.trim(),
        beneficiario: beneficiario.trim(),
        scadenza,
        cosaAssicurato: cosaAssicurato.trim(),
        linkDocumenti: linkDocumenti.trim() || undefined,
      };

      const url = assicurazione ? `/api/assicurazioni/${assicurazione.id}` : "/api/assicurazioni";
      const method = assicurazione ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onSave();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" fullScreen={isMobile}>
      <DialogTitle>{assicurazione ? "Modifica Assicurazione" : "Nuova Assicurazione"}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="Assicuratore"
            value={assicuratore}
            onChange={(e) => { setAssicuratore(e.target.value); setErrors((p) => ({ ...p, assicuratore: "" })); }}
            error={!!errors.assicuratore}
            helperText={errors.assicuratore}
            fullWidth
            autoFocus
          />
          <TextField
            label="Beneficiario"
            value={beneficiario}
            onChange={(e) => { setBeneficiario(e.target.value); setErrors((p) => ({ ...p, beneficiario: "" })); }}
            error={!!errors.beneficiario}
            helperText={errors.beneficiario}
            fullWidth
          />
          <TextField
            label="Scadenza"
            type="date"
            value={scadenza}
            onChange={(e) => { setScadenza(e.target.value); setErrors((p) => ({ ...p, scadenza: "" })); }}
            error={!!errors.scadenza}
            helperText={errors.scadenza}
            fullWidth
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Cosa è assicurato"
            value={cosaAssicurato}
            onChange={(e) => { setCosaAssicurato(e.target.value); setErrors((p) => ({ ...p, cosaAssicurato: "" })); }}
            error={!!errors.cosaAssicurato}
            helperText={errors.cosaAssicurato}
            fullWidth
            multiline
            minRows={2}
          />
          <TextField
            label="Link documentazione"
            value={linkDocumenti}
            onChange={(e) => setLinkDocumenti(e.target.value)}
            fullWidth
            placeholder="https://..."
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>Annulla</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? <CircularProgress size={24} /> : "Salva"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
