"use client";
import { useEffect, useState } from "react";
import { avatarOf, displayNameOf } from "@/lib/shopper-identity";
import { createClient } from "@/lib/supabase/client";
export interface AccountIdentity { name: string; email: string; avatar: string | null }
export function useAccount<T>(
  selector: (state: { user: AccountIdentity | null }) => T,
): T {
  const [user, setUser] = useState<AccountIdentity | null>(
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
                name: displayNameOf(u),
                avatar: avatarOf(u),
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
