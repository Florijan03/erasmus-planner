import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google sends the Student back here. Finish the sign-in, then let only
// invited emails in: anyone else is signed straight out again.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  if (!code) return NextResponse.redirect(`${origin}/prijava?greska=prijava`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/prijava?greska=prijava`);

  const { data: invited } = await supabase.rpc("claim_invitation");
  if (!invited) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/prijava?greska=nije-pozvan`);
  }

  return NextResponse.redirect(`${origin}/`);
}
