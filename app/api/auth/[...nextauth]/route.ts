import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import TwitterProvider from "next-auth/providers/twitter";

const handlers = NextAuth({
    providers: [
        GoogleProvider({
            clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
            clientSecret: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_SECRET!,
        }),
        FacebookProvider({
            clientId: process.env.NEXT_PUBLIC_FACEBOOK_CLIENT_ID!,
            clientSecret: process.env.NEXT_PUBLIC_FACEBOOK_CLIENT_SECRET!,
        }),
        TwitterProvider({
            clientId: process.env.NEXT_PUBLIC_TWITTER_CLIENT_ID!,
            clientSecret: process.env.NEXT_PUBLIC_TWITTER_CLIENT_SECRET!,
        }),
    ],
    secret: process.env.NEXT_PUBLIC_NEXTAUTH_SECRET,
});

export { handlers as GET, handlers as POST };