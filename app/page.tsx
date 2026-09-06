"use client"

import { AppSidebar } from "@/components/app-sidebar";
import { SectionCards } from "@/components/section-cards";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import addTodo from "./todo/addTodo";
import { env } from "@/env";

export default function Home() {
  const [hello, setHello] = useState('hello world')
  const publicUrl = env.NEXT_PUBLIC_API_URL
  return (
    <div>
      <Link href="/data-fetching">Data Fetching</Link>
      <p>{ publicUrl }</p>
      <form action={addTodo}>
        <Input name="name" />
        <Button type="submit">Save</Button>
      </form>
    </div>

  );
}
