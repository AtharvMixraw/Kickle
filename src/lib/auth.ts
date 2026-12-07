import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { magicLink } from "better-auth/plugins";
import { Resend } from "resend";
import { prisma } from "./prisma"; // ← Import from singleton

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const authEmailFrom = process.env.AUTH_EMAIL_FROM || "Kickle <onboarding@resend.dev>";

const trustedOrigins = [
  "https://playkickle.online",
  "https://www.playkickle.online",
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",") ?? []),
].map((origin) => origin.trim()).filter(Boolean);

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  
  emailAndPassword: {
    enabled: true,
  },
  
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  plugins: [
    magicLink({
      expiresIn: 600,
      sendMagicLink: async ({ email, url }) => {
        if (!resend) {
          throw new Error("RESEND_API_KEY is not configured");
        }

        const { error } = await resend.emails.send({
          from: authEmailFrom,
          to: email,
          subject: "Your Kickle sign-in link",
          html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.6;">
              <h2>Sign in to Kickle</h2>
              <p>Click the button below to continue playing.</p>
              <p><a href="${url}" style="display:inline-block;padding:12px 18px;background:#d9ff00;color:#000;text-decoration:none;font-weight:700;">Sign in to Kickle</a></p>
              <p>This link expires in 10 minutes and can only be used once.</p>
              <p>If you did not request this email, you can safely ignore it.</p>
            </div>
          `,
        });

        if (error) throw error;
      },
    }),
  ],
  trustedOrigins,
});
