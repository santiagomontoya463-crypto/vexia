import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  const headers = { "Cache-Control": "no-store" };

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      {
        conectado: false,
        configurado: false,
        mensaje: "Falta la URL o la clave pública de Supabase en el entorno de ejecución.",
      },
      { status: 503, headers }
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.protocol !== "https:") throw new Error("Invalid protocol");
  } catch {
    return NextResponse.json(
      {
        conectado: false,
        configurado: false,
        mensaje: "La URL configurada para Supabase no es válida.",
      },
      { status: 503, headers }
    );
  }

  try {
    const response = await fetch(
      new URL("/auth/v1/health", parsedUrl.origin),
      {
        method: "GET",
        headers: { apikey: supabaseKey },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        {
          conectado: false,
          configurado: true,
          estado_http: response.status,
          mensaje: "Supabase recibió la solicitud, pero respondió con un estado no exitoso. Revisa la URL y la clave pública configuradas.",
        },
        { status: 503, headers }
      );
    }

    return NextResponse.json(
      {
        conectado: true,
        configurado: true,
        estado_http: response.status,
        mensaje: "STIAN se comunicó correctamente con el servicio de autenticación de Supabase.",
      },
      { headers }
    );
  } catch (error) {
    const err = error instanceof Error ? error : new Error("Unknown fetch error");
    const cause =
      typeof err.cause === "object" && err.cause !== null
        ? (err.cause as { code?: unknown; name?: unknown })
        : null;
    const causeCode =
      typeof cause?.code === "string" ? cause.code : undefined;
    const causeName =
      typeof cause?.name === "string" ? cause.name : undefined;
    const timeout = err.name === "TimeoutError";

    // Solo registra metadatos de red; nunca registra URL, claves ni credenciales.
    console.error("STIAN_SUPABASE_CONNECTIVITY_FAILURE", {
      errorName: err.name,
      causeName,
      causeCode,
      timeout,
    });

    return NextResponse.json(
      {
        conectado: false,
        configurado: true,
        diagnostico: causeCode || causeName || err.name,
        mensaje: timeout
          ? "La conexión con Supabase agotó el tiempo de espera."
          : "La conexión desde Render hacia Supabase falló. El diagnóstico identifica la causa de red.",
      },
      { status: 503, headers }
    );
  }
}
