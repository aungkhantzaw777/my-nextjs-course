"use client"

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function Home() {
  const [hello, setHello] = useState('hello world')
  return (
    <div>
      {hello}
      <h1>home page</h1>
      <Link href={'/greet'} >greet</Link>
    </div>
  );
}
