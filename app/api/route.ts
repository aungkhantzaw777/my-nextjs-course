import { NextResponse } from "next/server";
import { env } from "@/env"; // env.ts ရှိရာ path ကို ညွှန်ပါ

export async function GET() {
  // env.DATABASE_URL နဲ့ env.JWT_SECRET ကို Server Side မှာ သုံးလို့ရသည်
  console.log("Database URL:", env.DATABASE_URL);


  return NextResponse.json({
    message: "Server environment variables loaded successfully!",
  });
}