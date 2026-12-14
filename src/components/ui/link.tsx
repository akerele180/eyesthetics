import NextLink from "next/link";
import type { ComponentProps } from "react";

import { LinkPendingReporter } from "./navigation-progress";

/**
 * `next/link` plus the top progress bar: use this for every internal link
 * (same props). The reporter renders nothing, so layout is unchanged.
 */
export default function Link({ children, ...props }: ComponentProps<typeof NextLink>) {
  return (
    <NextLink {...props}>
      {children}
      <LinkPendingReporter />
    </NextLink>
  );
}
