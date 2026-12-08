"use client";

import { useParams } from "next/navigation";

import { ProspectDetail } from "./prospect-detail";

export function ProspectRoute() {
  const params = useParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  return <ProspectDetail id={id} />;
}
