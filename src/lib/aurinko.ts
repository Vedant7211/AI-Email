
"use server";
import axios from "axios";
import { auth } from "@clerk/nextjs/server";
export const getAurinkoAuthUrl = async (
  serviceType: "Google" | "Office365",
) => {
  const userId = auth();

  if (!userId) throw new Error("Unauthorized");
  const params = new URLSearchParams({
    clientId: process.env.AURINKO_CLIENT_ID as string,
    serviceType,
    scopes: "Mail.Read Mail.ReadWrite Mail.Send Mail.Drafts Mail.All",
    responseType: "code",
    returnUrl: `${process.env.NEXT_PUBLIC_URL}/api/aurinko/callback`,
  });
  return `https://api.aurinko.io/v1/auth/authorize?${params.toString()}`;
};


export const exchangeCodeForToken = async (
  code: string,
) => {
  try{
    console.log("Attempting to exchange code for token...");
    console.log("Code:", code);
    console.log("Client ID:", process.env.AURINKO_CLIENT_ID ? "Present" : "Missing");
    console.log("Client Secret:", process.env.AURINKO_CLIENT_SECRET ? "Present" : "Missing");
    
    const response = await axios.post(
      `https://api.aurinko.io/v1/auth/token/${encodeURIComponent(code)}`, 
      {},
      {
        auth: {
            username: process.env.AURINKO_CLIENT_ID as string,
            password: process.env.AURINKO_CLIENT_SECRET as string,
        },
        timeout: 10000, // 10 second timeout
      },
    );
    
    console.log("Token exchange successful:", response.data);
    return response.data as {
        accountId: string;
        accessToken: string;
        userId: string;
        userSession:string  
    };
  }catch(error){
    if(axios.isAxiosError(error)){
        console.error("Token exchange failed:");
        console.error("Status:", error.response?.status);
        console.error("Status Text:", error.response?.statusText);
        console.error("Response data:", error.response?.data);
        console.error("Request URL:", error.config?.url);
    } else {
        console.error("Non-axios error:", error);
    }
    throw new Error(`Failed to exchange code for token: ${error.response?.status || 'Unknown error'}`);
    }
};


export const getAccountDetails = async(accessToken:string ) => {
    try{
        const response = await axios.get("https://api.aurinko.io/v1/account", {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });
        return response.data as {
            email: string,
            name: string;
        };
    }catch(error){
        if(axios.isAxiosError(error)){
            console.error(error.response?.data);
        }
        throw new Error("Failed to get account details");
        }
    };
    

  