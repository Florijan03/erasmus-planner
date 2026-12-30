import { NextResponse, type NextRequest } from "next/server";
import { devLoginAllowed, TEST_PASSWORD, TEST_STUDENTS, testStudent } from "@/lib/devLogin";
import { createClient } from "@/lib/supabase/server";

// /razvoj/prijava?kao=ana signs in as a made-up Student of the local database
// (see devLogin), as Google sign-in would, then opens the app. In a production
// build, or against any Supabase not on this computer, there is no such page.
export async function GET(request: NextRequest) {
  if (!devLoginAllowed({ nodeEnv: process.env.NODE_ENV, supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL })) {
    return new NextResponse(null, { status: 404 });
  }
  const { searchParams, origin } = request.nextUrl;
  const who = testStudent(searchParams.get("kao"));
  if (!who) return new NextResponse(null, { status: 404 });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: TEST_STUDENTS[who], password: TEST_PASSWORD });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: invited } = await supabase.rpc("claim_invitation");
  if (!invited) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/prijava?greska=nije-pozvan`);
  }
  return NextResponse.redirect(`${origin}/`);
}
