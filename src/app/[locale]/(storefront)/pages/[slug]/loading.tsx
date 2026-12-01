"use client";
import {usePathname} from "next/navigation";
import {ContactSkeleton,InfoSkeleton} from "@/components/loading/page-skeletons";
export default function Loading(){return usePathname().endsWith("/contact")?<ContactSkeleton/>:<InfoSkeleton/>;}
