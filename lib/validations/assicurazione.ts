import { z } from "zod/v4";

export const assicurazioneSchema = z.object({
  assicuratore: z.string().min(1, "L'assicuratore è obbligatorio"),
  beneficiario: z.string().min(1, "Il beneficiario è obbligatorio"),
  scadenza: z.string().min(1, "La scadenza è obbligatoria"),
  cosaAssicurato: z.string().min(1, "Indicare cosa è assicurato"),
  linkDocumenti: z.string().optional(),
});
