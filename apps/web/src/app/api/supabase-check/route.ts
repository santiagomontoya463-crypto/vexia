import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      {
        conectado: false,
        configurado: false,
        mensaje: "Falta la URL o la clave pública de Supabase en el entorno de ejecución.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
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
      { status: 503, headers: { "Cache-Control": "no-store" } }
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
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        conectado: true,
        configurado: true,
        estado_http: response.status,
        mensaje: "STIAN se comunicó correctamente con el servicio de autenticación de Supabase.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      {
        conectado: false,
        configurado: true,
        mensaje: timeout
          ? "Supabase tardó demasiado en responder."
          : "No fue posible establecer comunicación con Supabase desde STIAN.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
