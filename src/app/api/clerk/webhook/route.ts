
  import { db } from "@/server/db";

export const POST = async (req: Request) => {
  const payload = await req.json();
  const data = payload.data; // 👈 Clerk webhook has { data, type, object }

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
      id : id, // 👈 safer than overwriting your primary key
      email: emailAddress,
      firstName,
      lastName,
      imageUrl,
    },
  });

  console.log("User created", user);

  return new Response("webhook-received", { status: 200 });
};
