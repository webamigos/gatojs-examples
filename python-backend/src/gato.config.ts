import { defineGatoConfig } from "@/shared/lib/modules/gato-config";

export default defineGatoConfig({
  dev: {
    processes: [
      {
        name: "reports",
        command: "uv",
        args: [
          "run",
          "--no-project",
          "--with-requirements",
          "requirements.txt",
          "--env-file",
          "../.env",
          "uvicorn",
          "main:app",
          "--reload",
        ],
        cwd: "service",
        portEnv: "UVICORN_PORT",
        urlEnv: "REPORTS_SERVICE_URL",
      },
    ],
  },
  security: { requestTenantGuard: "error" },
});
