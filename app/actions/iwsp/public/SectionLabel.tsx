import type { Handle, RemixNode } from "remix/component";

interface SectionLabelProps {
  children: RemixNode;
  accent?: boolean;
}

export default function SectionLabel(handle: Handle<SectionLabelProps>) {
  return () => {
    const { children, accent = false } = handle.props;
    return <p className={`section-label ${accent ? "accent" : ""}`}>{children}</p>;
  };
}
