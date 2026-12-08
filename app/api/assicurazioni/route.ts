import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assicurazioneSchema } from "@/lib/validations/assicurazione";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const assicurazioni = await prisma.assicurazione.findMany({
      where: { userId: session.user.id, deletedAt: null },
      orderBy: { scadenza: "asc" },
    });

    return NextResponse.json(assicurazioni);
  } catch (error) {
    console.error("Errore GET assicurazioni:", error);
    return NextResponse.json({ error: "Errore interno del server" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = assicurazioneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dati non validi", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const assicurazione = await prisma.assicurazione.create({
      data: {
        assicuratore: parsed.data.assicuratore,
        beneficiario: parsed.data.beneficiario,
        scadenza: new Date(parsed.data.scadenza),
        cosaAssicurato: parsed.data.cosaAssicurato,
        linkDocumenti: parsed.data.linkDocumenti || null,
        userId: session.user.id,
      },
    });

    return NextResponse.json(assicurazione, { status: 201 });
  } catch (error) {
    console.error("Errore POST assicurazioni:", error);
    return NextResponse.json({ error: "Errore interno del server" }, { status: 500 });
  }
}
