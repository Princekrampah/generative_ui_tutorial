"use client";

import React from "react";
import {
  createCatalog,
  type CatalogRenderers,
} from "@copilotkit/a2ui-renderer";
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart as RechartsBar,
  Bar,
  LineChart as RechartsLine,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  supermarketCatalogDefinitions,
  type SupermarketCatalogDefinitions,
} from "./definitions";

const PIE_COLORS = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#f97316",
];

const supermarketCatalogRenderers: CatalogRenderers<SupermarketCatalogDefinitions> =
  {
    Title: ({ props }) => {
      const level = props.level ?? "h2";
      const fontSize = level === "h1" ? 24 : level === "h3" ? 16 : 20;
      const style: React.CSSProperties = {
        margin: "0 0 8px 0",
        fontSize,
        fontWeight: 600,
        color: "#111827",
      };
      if (level === "h1") return <h1 style={style}>{props.text}</h1>;
      if (level === "h3") return <h3 style={style}>{props.text}</h3>;
      return <h2 style={style}>{props.text}</h2>;
    },

    Text: ({ props }) => {
      const styles: Record<string, React.CSSProperties> = {
        body: { fontSize: 14, color: "#374151", lineHeight: 1.5 },
        caption: { fontSize: 12, color: "#6b7280", lineHeight: 1.4 },
        label: {
          fontSize: 12,
          color: "#6b7280",
          fontWeight: 500,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        },
      };
      return (
        <p style={{ margin: "4px 0", ...(styles[props.variant ?? "body"] ?? styles.body) }}>
          {props.text}
        </p>
      );
    },

    Icon: ({ props }) => (
      <span
        style={{
          fontSize: props.size ?? 20,
          color: props.color ?? "#6b7280",
          display: "inline-flex",
          alignItems: "center",
        }}
      >
        {props.name}
      </span>
    ),

    Image: ({ props }) => (
      <img
        src={props.src}
        alt={props.alt ?? ""}
        style={{
          maxWidth: props.width ?? "100%",
          height: props.height ?? "auto",
          borderRadius: 8,
        }}
      />
    ),

    Divider: () => (
      <hr
        style={{
          border: "none",
          borderTop: "1px solid #e5e7eb",
          margin: "12px 0",
        }}
      />
    ),

    Card: ({ props, children }) => (
      <div
        style={{
          border: "1px solid #e5e7eb",
          borderRadius: 12,
          padding: 16,
          background: "#ffffff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}
      >
        {props.title && (
          <h3 style={{ margin: "0 0 8px 0", fontSize: 16, fontWeight: 600 }}>
            {props.title}
          </h3>
        )}
        {props.child && children(props.child)}
      </div>
    ),

    List: ({ props, children }) => {
      const items = Array.isArray(props.children) ? props.children : [];
      return (
        <div
          style={{
            display: "flex",
            flexDirection:
              props.direction === "horizontal" ? "row" : "column",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          {items.map((id: string) => (
            <React.Fragment key={id}>{children(id)}</React.Fragment>
          ))}
        </div>
      );
    },

    Tabs: ({ props, children }) => {
      const [active, setActive] = React.useState(0);
      const tabs = props.tabs ?? [];
      return (
        <div>
          <div
            style={{
              display: "flex",
              gap: 0,
              borderBottom: "2px solid #e5e7eb",
              marginBottom: 12,
            }}
          >
            {tabs.map((tab, i) => (
              <button
                key={tab.label}
                onClick={() => setActive(i)}
                style={{
                  padding: "8px 16px",
                  border: "none",
                  background: "none",
                  cursor: "pointer",
                  fontSize: 14,
                  fontWeight: active === i ? 600 : 400,
                  color: active === i ? "#3b82f6" : "#6b7280",
                  borderBottom:
                    active === i ? "2px solid #3b82f6" : "2px solid transparent",
                  marginBottom: -2,
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {tabs[active] && children(tabs[active].child)}
        </div>
      );
    },

    Row: ({ props, children }) => (
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          gap: props.gap ?? 12,
          alignItems: "flex-start",
        }}
      >
        {(props.children ?? []).map((id) => (
          <React.Fragment key={id}>{children(id)}</React.Fragment>
        ))}
      </div>
    ),

    Column: ({ props, children }) => (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: props.gap ?? 8,
        }}
      >
        {(props.children ?? []).map((id) => (
          <React.Fragment key={id}>{children(id)}</React.Fragment>
        ))}
      </div>
    ),

    DashboardCard: ({ props, children }) => (
      <div
        style={{
          border: "1px solid #e5e7eb",
          borderRadius: 12,
          padding: 20,
          background: "#ffffff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          flex: "1 1 0",
          minWidth: 200,
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: 18,
            fontWeight: 700,
            color: "#111827",
          }}
        >
          {props.title}
        </h3>
        {props.subtitle && (
          <p
            style={{
              margin: "2px 0 12px 0",
              fontSize: 13,
              color: "#6b7280",
            }}
          >
            {props.subtitle}
          </p>
        )}
        {props.child && children(props.child)}
      </div>
    ),

    Metric: ({ props }) => {
      const trendColor =
        props.trend === "up"
          ? "#10b981"
          : props.trend === "down"
            ? "#ef4444"
            : "#6b7280";
      const trendArrow =
        props.trend === "up" ? "↑" : props.trend === "down" ? "↓" : "";

      return (
        <div style={{ marginBottom: 4 }}>
          <p
            style={{
              margin: 0,
              fontSize: 12,
              color: "#6b7280",
              fontWeight: 500,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            {props.label}
          </p>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: "#111827" }}>
              {props.value}
            </span>
            {props.trend && (
              <span style={{ fontSize: 13, fontWeight: 500, color: trendColor }}>
                {trendArrow}
                {props.trendValue && ` ${props.trendValue}`}
              </span>
            )}
          </div>
        </div>
      );
    },

    PieChart: ({ props }) => {
      const data = props.data ?? [];
      return (
        <div style={{ width: "100%", height: 240 }}>
          <ResponsiveContainer>
            <RechartsPie>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                outerRadius={80}
                innerRadius={40}
                label={({ name }: { name?: string }) => name ?? ""}
              >
                {data.map((_, i) => (
                  <Cell
                    key={i}
                    fill={PIE_COLORS[i % PIE_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </RechartsPie>
          </ResponsiveContainer>
        </div>
      );
    },

    BarChart: ({ props }) => {
      const data = props.data ?? [];
      return (
        <div style={{ width: "100%", height: 240 }}>
          <ResponsiveContainer>
            <RechartsBar data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#6b7280" }}
              />
              <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} />
              <Tooltip />
              <Bar
                dataKey="value"
                fill={props.color ?? "#3b82f6"}
                radius={[4, 4, 0, 0]}
              />
            </RechartsBar>
          </ResponsiveContainer>
        </div>
      );
    },

    LineChart: ({ props }) => {
      const data = props.data ?? [];
      return (
        <div style={{ width: "100%", height: 240 }}>
          <ResponsiveContainer>
            <RechartsLine data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#6b7280" }}
              />
              <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke={props.color ?? "#3b82f6"}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </RechartsLine>
          </ResponsiveContainer>
        </div>
      );
    },

    Badge: ({ props }) => (
      <span
        style={{
          display: "inline-block",
          padding: "2px 10px",
          borderRadius: 9999,
          fontSize: 12,
          fontWeight: 500,
          background: props.color
            ? `${props.color}20`
            : "#dbeafe",
          color: props.color ?? "#2563eb",
        }}
      >
        {props.text}
      </span>
    ),

    DataTable: ({ props }) => {
      const data = props.data ?? [];
      if (data.length === 0) {
        return (
          <p style={{ fontSize: 14, color: "#6b7280" }}>No data to display.</p>
        );
      }
      const columns = Object.keys(data[0]);
      return (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
            }}
          >
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col}
                    style={{
                      textAlign: "left",
                      padding: "8px 12px",
                      borderBottom: "2px solid #e5e7eb",
                      fontWeight: 600,
                      color: "#374151",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr
                  key={i}
                  style={{
                    background: i % 2 === 0 ? "#ffffff" : "#f9fafb",
                  }}
                >
                  {columns.map((col) => (
                    <td
                      key={col}
                      style={{
                        padding: "8px 12px",
                        borderBottom: "1px solid #f3f4f6",
                        color: "#374151",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {String(row[col] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    },

    Button: ({ props, dispatch }) => (
      <button
        onClick={() => dispatch?.(props.action ?? props.label)}
        style={{
          padding: "8px 16px",
          borderRadius: 8,
          border:
            props.variant === "secondary"
              ? "1px solid #d1d5db"
              : "none",
          background:
            props.variant === "primary" || !props.variant
              ? "#3b82f6"
              : props.variant === "secondary"
                ? "#ffffff"
                : "transparent",
          color:
            props.variant === "primary" || !props.variant
              ? "#ffffff"
              : "#374151",
          fontSize: 14,
          fontWeight: 500,
          cursor: "pointer",
        }}
      >
        {props.label}
      </button>
    ),
  };

export const supermarketCatalog = createCatalog(
  supermarketCatalogDefinitions,
  supermarketCatalogRenderers,
  {
    catalogId: "copilotkit://supermarket-sales-catalog",
    includeBasicCatalog: false,
  },
);
