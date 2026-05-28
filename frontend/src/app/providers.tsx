"use client";

import { CopilotKit } from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import { supermarketCatalog } from "@/catalog/renderers";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CopilotKit
      useSingleEndpoint={false}
      runtimeUrl="/api/copilotkit"
      a2ui={{ catalog: supermarketCatalog }}
    >
      {children}
    </CopilotKit>
  );
}
