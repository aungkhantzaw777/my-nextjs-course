import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
    /*
     * Server Side မှာပဲ သုံးရမယ့် Variables များ
     * Client Side သို့ လုံးဝ မရောက်ပါ
     */
    server: {
        DATABASE_URL: z.string(),
        AUTH_DRIZZLE_URL: z.string(),
    },

    /*
     * Client (Browser) Side မှာ သုံးခွင့်ရှိသော Variables များ
     * 'NEXT_PUBLIC_' နဲ့ စရပါမည်
     */
    client: {
        NEXT_PUBLIC_API_URL: z.string()
    },

    /*
     * Node.js ရဲ့ process.env နဲ့ ချိတ်ဆက်ပေးခြင်း
     */
    runtimeEnv: {
        DATABASE_URL: process.env.DATABASE_URL,
        NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
        AUTH_DRIZZLE_URL: process.env.AUTH_DRIZZLE_URL
    },
});