import { redirect } from "next/navigation";
import LiveMessageCenter from "@/app/LiveMessageCenter";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export default async function InboxPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    console.error("Unable to load the customer inbox session.", {
      code: error.code,
      message: error.message,
    });
    redirect("/register?error=session_check");
  }
  if (!user) redirect("/register");

  return <LiveMessageCenter audience="customer" userId={user.id} display="inbox" />;
}
