import { z } from "zod";
import type { CatalogDefinitions } from "@copilotkit/a2ui-renderer";

export const supermarketCatalogDefinitions = {
  Title: {
    description: "A large heading. Use for page or section titles.",
    props: z.object({
      text: z.string(),
      level: z.enum(["h1", "h2", "h3"]).optional(),
    }),
  },
  Text: {
    description:
      "A block of text. Supports body, caption, and label variants.",
    props: z.object({
      text: z.string(),
      variant: z.enum(["body", "caption", "label"]).optional(),
    }),
  },
  Icon: {
    description:
      "An icon from the Lucide icon set. Use the icon name in kebab-case.",
    props: z.object({
      name: z.string(),
      size: z.number().optional(),
      color: z.string().optional(),
    }),
  },
  Image: {
    description: "An image with alt text.",
    props: z.object({
      src: z.string(),
      alt: z.string().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
    }),
  },
  Divider: {
    description: "A horizontal rule to separate content sections.",
    props: z.object({}),
  },
  Card: {
    description:
      "A generic card container with optional title and a single child slot.",
    props: z.object({
      title: z.string().optional(),
      child: z.string().optional(),
    }),
  },
  List: {
    description:
      "Renders a list of children. Set direction to horizontal for a row layout.",
    props: z.object({
      children: z.union([z.array(z.string()), z.any()]),
      direction: z.enum(["vertical", "horizontal"]).optional(),
    }),
  },
  Tabs: {
    description:
      "A tabbed container. Each tab is a {label, child} object referencing a child component ID.",
    props: z.object({
      tabs: z.array(
        z.object({ label: z.string(), child: z.string() }),
      ),
    }),
  },
  Row: {
    description: "A horizontal flex container for children.",
    props: z.object({
      children: z.array(z.string()),
      gap: z.number().optional(),
    }),
  },
  Column: {
    description: "A vertical flex container for children.",
    props: z.object({
      children: z.array(z.string()),
      gap: z.number().optional(),
    }),
  },
  DashboardCard: {
    description:
      "A styled card with title, optional subtitle, and a single child slot. Use for KPI sections or grouped metrics.",
    props: z.object({
      title: z.string(),
      subtitle: z.string().optional(),
      child: z.string().optional(),
    }),
  },
  Metric: {
    description:
      'A single KPI metric with label, value, and optional trend indicator ("up", "down", "neutral").',
    props: z.object({
      label: z.string(),
      value: z.string(),
      trend: z.enum(["up", "down", "neutral"]).optional(),
      trendValue: z.string().optional(),
    }),
  },
  PieChart: {
    description:
      "A pie/donut chart. Provide data as array of {label, value} objects. Best with ≤ 6 slices.",
    props: z.object({
      data: z.array(z.object({ label: z.string(), value: z.number() })),
    }),
  },
  BarChart: {
    description:
      "A bar chart for categorical comparisons. Provide data as array of {label, value} objects.",
    props: z.object({
      data: z.array(z.object({ label: z.string(), value: z.number() })),
      color: z.string().optional(),
      xLabel: z.string().optional(),
      yLabel: z.string().optional(),
    }),
  },
  LineChart: {
    description:
      "A line chart for time-series data. Provide data as array of {label, value} objects in chronological order.",
    props: z.object({
      data: z.array(z.object({ label: z.string(), value: z.number() })),
      color: z.string().optional(),
      xLabel: z.string().optional(),
      yLabel: z.string().optional(),
    }),
  },
  Badge: {
    description:
      "A small colored badge for status or category labels.",
    props: z.object({
      text: z.string(),
      color: z.string().optional(),
    }),
  },
  DataTable: {
    description:
      "A data table. Columns are inferred from the first row of data. Each row is an object.",
    props: z.object({
      data: z.array(z.record(z.string(), z.any())),
    }),
  },
  Button: {
    description: "A clickable button that dispatches an A2UI action.",
    props: z.object({
      label: z.string(),
      action: z.string().optional(),
      variant: z.enum(["primary", "secondary", "ghost"]).optional(),
    }),
  },
} satisfies CatalogDefinitions;

export type SupermarketCatalogDefinitions =
  typeof supermarketCatalogDefinitions;
