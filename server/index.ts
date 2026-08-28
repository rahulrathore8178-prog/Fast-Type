import { createYoga, createSchema } from "graphql-yoga";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = Bun.env.SUPABASE_URL?.trim();
const supabaseSecretKey = Bun.env.SUPABASE_SECRET_KEY?.trim();

if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in the server environment");
}

const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
    },
});
console.log("Supabase client initialized with URL:", supabaseUrl)

type GraphQLContext = {
    request: Request;
};

type UserModel = {
    id: string;
    username: string;
    bestTime?: number | null;
    createdAt: string;
};

function getBearerToken(request: Request): string | null {
    const header = request.headers.get("Authorization");
    if (!header) return null;

    if (!header.startsWith("Bearer ")) {
        return null;
    }
    const [scheme, token] = header.split(" ");
    if (!scheme || !token) return null;

    if (scheme.toLowerCase() !== "bearer") return null;
    return token.trim();
};

async function getUsernameByUserId(userId: string): Promise<string | null> {
    const { data, error } = await supabase
        .from("users")
        .select("username")
        .eq("id", userId)
        .maybeSingle();

    if (error || !data) return null;
    return data.username ?? null;
}

const typeDefs = /* GraphQL */ `
    type User {
        id: String!
        username: String!
        bestTime: Int
        createdAt: String!
    }

    type Query {
        hello: String!
        supabaseConfigured: Boolean!
        me: User!
        allUsers: [User!]!
    }

    type AuthPayload {
        accessToken: String!
        refreshToken: String!
        user: User!
    }

    type Mutation {
        signUp(email: String!, username: String!, password: String!): AuthPayload!
        login(email: String!, password: String!): AuthPayload!
        bestTime(userId: String!, bestTime: Int!): User!
    }
`;

const resolvers = {

    User: {
        id: (parent: UserModel) => parent.id,
        username: (parent: UserModel) => parent.username,
        bestTime: (parent: UserModel) => parent.bestTime,
        createdAt: (parent: UserModel) => parent.createdAt,
    },

    Query: {
        hello: () => "Hello, world!",
        supabaseConfigured: () => Boolean(supabase),
        me: async (_: unknown, __: unknown, context: GraphQLContext) => {
            const token = getBearerToken(context.request);
            if (!token) {
                throw new Error("Unauthorized: No token provided");
            }

            const { data, error } = await supabase.auth.getUser(token);
            if (error || !data.user) {
                throw new Error("Unauthorized: Invalid token");
            }
            const username = await getUsernameByUserId(data.user.id);
            if (!username) {
                throw new Error("User not found");
            }
            return {
                id: data.user.id,
                email: data.user.email ?? null,
                username,
                bestTime: null,
                createdAt: new Date().toISOString(),
            }
        },
        allUsers: async () => {
            const { data, error } = await supabase
                .from("users")
                .select("id, username, bestTime, createdAt");

            if (error) {
                throw new Error(`Failed to fetch users: ${error.message}`);
            }

            return data.map((user) => ({
                id: user.id,
                username: user.username,
                bestTime: user.bestTime,
                createdAt: user.createdAt,
            }));
        }
    },
    Mutation: {
        signUp: async (
            _: unknown,
            args: { email: string; password: string; username: string }
        ) => {
            const email = args.email.trim().toLowerCase();
            const password = args.password;
            const username = args.username.trim();

            if (username.length < 3) {
                throw new Error("Username must be at least 3 characters");
            }

            const { data: existingUser } = await supabase
                .from("users")
                .select("id")
                .eq("username", username)
                .maybeSingle();

            if (existingUser) {
                throw new Error("Username is already taken");
            }

            const { data: created, error: createError } =
                await supabase.auth.admin.createUser({
                    email,
                    password,
                    email_confirm: true,
                });

            if (createError || !created.user) {
                throw new Error(createError?.message ?? "Failed to create auth user");
            }

            const userId = created.user.id;

            const { error: profileError } = await supabase.from("users").upsert(
                {
                    id: userId,
                    username,
                },
                { onConflict: "id" }
            );

            if (profileError) {
                await supabase.auth.admin.deleteUser(userId);
                throw new Error(`Failed to create user profile: ${profileError.message}`);
            }
            const { data: signInData, error: signInError } =
                await supabase.auth.signInWithPassword({
                    email,
                    password,
                });

            if (signInError || !signInData.session || !signInData.user) {
                throw new Error(signInError?.message ?? "Sign up succeeded, login failed");
            }

            return {
                accessToken: signInData.session.access_token,
                refreshToken: signInData.session.refresh_token,
                user: {
                    id: signInData.user.id,
                    email: signInData.user.email ?? null,
                    username,
                },
            };
        },
        login: async (
            _: unknown,
            args: { email: string; password: string }
        ) => {
            let email = args.email.trim().toLowerCase();

            // If it doesn't look like an email, treat it as a username and resolve
            // it to the real email before attempting sign-in.
            if (!email.includes("@")) {
                const { data: profile, error: profileLookupError } = await supabase
                    .from("users")
                    .select("id")
                    .eq("username", args.email.trim())
                    .maybeSingle();

                if (profileLookupError || !profile) {
                    // Same generic message as a bad password — don't reveal
                    // whether the username exists.
                    throw new Error("Invalid login credentials");
                }

                const { data: authUser, error: authLookupError } =
                    await supabase.auth.admin.getUserById(profile.id);

                if (authLookupError || !authUser.user?.email) {
                    throw new Error("Invalid login credentials");
                }

                email = authUser.user.email;
            }

            const password = args.password;

            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error || !data.session || !data.user) {
                throw new Error(error?.message ?? "Invalid credentials");
            }

            const username = await getUsernameByUserId(data.user.id);

            return {
                accessToken: data.session.access_token,
                refreshToken: data.session.refresh_token,
                user: {
                    id: data.user.id,
                    username,
                },
            };
        },

        bestTime: async (
            _: unknown,
            args: { userId: string; bestTime: number }
        ) => {
            const { data, error } = await supabase
                .from("users")
                .update({ bestTime: args.bestTime })
                .eq("id", args.userId)
                .select()
                .maybeSingle();
            if (error) {
                throw new Error(error.message);
            }
            return data;
        }
    },
};

const yoga = createYoga({
    schema: createSchema({
        typeDefs,
        resolvers,
    }),
    context: ({ request }) => ({ request }),
    cors: {
        origin: ["http://localhost:5173", 'https://fast-type-azi7.vercel.app'],
        credentials: true,
    },
});

Bun.serve({
    fetch: yoga.fetch,
    port: 4000,
});

console.log("GraphQL server running at http://localhost:4000/graphql");