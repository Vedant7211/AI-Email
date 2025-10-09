import { db } from "@/server/db";
import { Account } from "@/lib/account";
import { NextRequest, NextResponse } from "next/server";
import { syncEmailsToDatabase } from "@/lib/sync-to-db";

export const POST = async (req: NextRequest) => {
const {accountId, userId} = await req.json();


if(!accountId || !userId)
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });

const dbAccount = await db.account.findUnique( {
    where: { id: accountId,
        userId
     },
});

if(!dbAccount)
    return NextResponse.json({ error: "ACCOUNT_NOT_FOUND" }, { status: 404 });

const account = new Account(dbAccount.accessToken);

const response = await account.performInitialSync();

if(!response){
    return NextResponse.json({ error: "FAILED_TO_PERFORM_INITIAL_SYNC" }, { status: 500 });
}

const {emails  , deltaToken} = response;

await db.account.update({
    where: { id: accountId },
    data: {
        nextDeltaToken: deltaToken
    }
});

await syncEmailsToDatabase(emails , accountId);


return NextResponse.json({ message: "Initial sync completed" }, { status: 200 });
};