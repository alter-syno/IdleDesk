export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getEnv } = await import("@/Lib/Config/Env");
    getEnv();
  }
}
