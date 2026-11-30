import type { ElementType, ReactNode } from "react";

type ContainerProps = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
};

/** Largura máxima e margens laterais padrão das páginas. */
export default function Container({
  as: Component = "div",
  className = "",
  children,
}: ContainerProps) {
  return (
    <Component className={`mx-auto w-full max-w-7xl px-5 sm:px-8 ${className}`}>
      {children}
    </Component>
  );
}
