import { getEnv } from "@/Lib/Config/Env";
import type { AgentApi } from "@/Lib/Api/AgentApi";
import { HttpAgentApi } from "@/Lib/Api/HttpAgentApi";
import { MockAgentApi } from "@/Lib/Api/MockAgentApi";

let mockInstance: MockAgentApi | null = null;
let httpInstance: HttpAgentApi | null = null;

export function getAgentApi(): AgentApi {
  const env = getEnv();
  if (env.API_MODE === "http") {
    if (!httpInstance) {
      httpInstance = new HttpAgentApi();
    }
    return httpInstance;
  }
  if (!mockInstance) {
    mockInstance = new MockAgentApi();
  }
  return mockInstance;
}
