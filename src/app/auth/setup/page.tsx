import Image from "next/image";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isAuthConfigured } from "@/lib/auth/neon";

export default function AuthSetupPage() {
  const configured = isAuthConfigured();

  return (
    <main className="page-intro grid min-h-screen place-items-center bg-earth-100 px-4 py-10 text-ink-950 dark:bg-ink-950 dark:text-stone-50">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 overflow-hidden rounded-[18px]">
              <Image alt="Walletwise logo" height={56} src="/image/wisewallet.png" width={56} />
            </div>
            <div>
              <CardTitle>Walletwise Auth setup</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-ink-600 dark:text-stone-400">
          {configured ? (
            <p>Neon Auth is configured. You can sign in from the dashboard.</p>
          ) : (
            <>
              <p>Add these variables to `.env` to enable Neon Auth:</p>
              <pre className="overflow-x-auto rounded-md border border-earth-200 bg-earth-50 p-3 text-xs text-ink-800 dark:border-white/10 dark:bg-white/[0.04] dark:text-stone-100">
                NEON_AUTH_BASE_URL=&quot;https://your-auth-host.neon.tech&quot;{"\n"}
                NEON_AUTH_COOKIE_SECRET=&quot;at-least-32-characters-long&quot;
              </pre>
              <p>The cookie secret can be generated with `openssl rand -base64 32`.</p>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
