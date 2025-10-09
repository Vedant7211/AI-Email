import { NextResponse, NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { exchangeCodeForToken, getAccountDetails } from "@/lib/aurinko";
import { db } from "@/server/db";
import { waitUntil } from "@vercel/functions";
import axios from "axios";
import { env } from "@/env";

export const GET = async (req: NextRequest) => {
  const { userId } = await auth();
  if (!userId)
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const params = req.nextUrl.searchParams;
  const status = params.get("status");
  const code = params.get("code");
  if (status !== "success")
    return NextResponse.json({ message: "Failed to exchange code for token" });
  if (!code) return NextResponse.json({ message: "Code not found" });
  const token = await exchangeCodeForToken(code);

  const accountDetails = await getAccountDetails(token.accessToken);
  
  console.log("Account details received:", accountDetails);

  if (!accountDetails.email) {
    console.error("No email found in account details");
    return NextResponse.json({ error: "Failed to get account email" }, { status: 400 });
  }

  // Ensure user exists, create if not (fallback for webhook timing issues)
  await db.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      email: accountDetails.email,
      firstName: accountDetails.name?.split(' ')[0] || 'User',
      lastName: accountDetails.name?.split(' ').slice(1).join(' ') || '',
    },
    update: {} // No updates needed if user exists
  });

  await db.account.upsert({
    where: { id: token.accountId.toString() },
    create: {
      id: token.accountId.toString(),
      userId,
      accessToken: token.accessToken,
      email: accountDetails.email,
      name: accountDetails.name,
      provider: "aurinko",
    },
    update: {
      accessToken: token.accessToken,
    },
  })
 waitUntil(
   axios
     .post(`${process.env.NEXT_PUBLIC_URL}/api/initial-sync`, {
       accountId: token.accountId.toString(),
       userId,
     })
     .then((res) => {
       console.log(res.data);
     })
     .catch((err) => {
       console.log(err.response.data);
     }),
 );


  return NextResponse.redirect(new URL("/mail", req.url));
};
