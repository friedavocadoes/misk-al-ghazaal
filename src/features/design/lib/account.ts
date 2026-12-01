"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
export function useAccount<T>(
  selector: (state: { user: { name: string; email: string } | null }) => T,
): T {
  const [user, setUser] = useState<{ name: string; email: string } | null>(
    null,
  );
  useEffect(() => {
    let live = true;
    let changed = false;
    const db = createClient();
    const apply = (
      u: { email?: string; user_metadata?: Record<string, string> } | null,
    ) => {
      if (live)
        setUser(
          u
            ? {
                name: u.user_metadata?.full_name ?? u.user_metadata?.name ?? "",
                email: u.email ?? "",
              }
            : null,
        );
    };
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_e, s) => {
      changed = true;
      apply(s?.user ?? null);
    });
    void db.auth.getUser().then(({ data }) => {
      if (!changed) apply(data.user);
    });
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, []);
  return selector({ user });
}
