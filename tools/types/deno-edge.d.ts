// Narrow declarations for the two deployed entrypoints. This Node-side
// typecheck is not a substitute for Deno/Supabase runtime verification.
declare namespace Deno {
  namespace env {
    function get(name: string): string | undefined;
  }
  function serve(handler: (request: Request) => Response | Promise<Response>): unknown;
}
