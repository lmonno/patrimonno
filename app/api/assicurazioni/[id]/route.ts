import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assicurazioneSchema } from "@/lib/validations/assicurazione";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { id } = await params;

    const existing = await prisma.assicurazione.findFirst({
      where: { id, userId: session.user.id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json({ error: "Assicurazione non trovata" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = assicurazioneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dati non validi", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const assicurazione = await prisma.assicurazione.update({
      where: { id },
      data: {
        assicuratore: parsed.data.assicuratore,
        beneficiario: parsed.data.beneficiario,
        scadenza: new Date(parsed.data.scadenza),
        cosaAssicurato: parsed.data.cosaAssicurato,
        linkDocumenti: parsed.data.linkDocumenti || null,
      },
    });

    return NextResponse.json(assicurazione);
  } catch (error) {
    console.error("Errore PUT assicurazioni:", error);
    return NextResponse.json({ error: "Errore interno del server" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { id } = await params;

    const existing = await prisma.assicurazione.findFirst({
      where: { id, userId: session.user.id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json({ error: "Assicurazione non trovata" }, { status: 404 });
    }

    await prisma.assicurazione.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Errore DELETE assicurazioni:", error);
    return NextResponse.json({ error: "Errore interno del server" }, { status: 500 });
  }
}
