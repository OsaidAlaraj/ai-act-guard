import { expertAuth } from "../../../../server/expert";

async function handle(request: Request) {
  const auth = await expertAuth();
  return auth ? auth.handler(request) : new Response(null, { status: 404 });
}

export { handle as GET, handle as POST };
