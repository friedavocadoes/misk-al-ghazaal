import {Suspense} from "react";
import {requireShopper} from "@/lib/shopper";
import {AccountSkeleton} from "@/components/loading/page-skeletons";
import {AccountFrame} from "@/features/design/components/account-frame";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<AccountSkeleton/>}><VerifiedAccountFrame>{children}</VerifiedAccountFrame></Suspense>;
}

async function VerifiedAccountFrame({children}:{children:React.ReactNode}){const shopper=await requireShopper();return <AccountFrame signedIn={!!shopper}>{children}</AccountFrame>;}
