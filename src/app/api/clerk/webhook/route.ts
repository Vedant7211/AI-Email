/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { db } from "@/server/db";


export const POST = async (req: Request) => {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const { data } = await req.json();
  console.log("data-webhook", data);
  
  const emailAddress = data.email_addresses?.[0]?.email_address;
  const firstName = data.first_name;
  const lastName = data.last_name;
  const imageUrl = data.image_url;
  const id = data.id;

  if (!emailAddress) {
    console.error("Email address not found in webhook data");
    return new Response("Email address required", { status: 400 });
  }

  const user = await db.user.create({
    data: {
      id: id,
      email: emailAddress,
      firstName: firstName,
      lastName: lastName,
      imageUrl: imageUrl,
    },
  });

  console.log("User created", user);

  return new Response("webhook-recivied", {
    status: 200,
  });
};
