import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getRoleDestinationWithUserId } from "@/lib/role-routing";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!exchangeError) {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        const registerUrl = new URL("/register", requestUrl.origin);
        registerUrl.searchParams.set("error", "session_check");
        return NextResponse.redirect(registerUrl);
      }

      const { data, error: roleError } = await supabase
        .from("roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();
      const destination = roleError
        ? null
        : getRoleDestinationWithUserId(data?.role ?? "customer", user.id);

      if (destination) {
        return NextResponse.redirect(new URL(destination, requestUrl.origin));
      }

      const registerUrl = new URL("/register", requestUrl.origin);
      registerUrl.searchParams.set("error", "role_check");
      return NextResponse.redirect(registerUrl);
    }
  }

  const registerUrl = new URL("/register", requestUrl.origin);
  registerUrl.searchParams.set("error", "auth_callback");
  return NextResponse.redirect(registerUrl);
}
