/* eslint-disable @typescript-eslint/no-unsafe-call */
import { db } from "./server/db.js";


// eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
await db.user.create({      
    data: {
        email: "vedant@clerk.com",
        firstName: "Vedant",
        lastName: "Vyas",
    }
})

console.log("User created")

