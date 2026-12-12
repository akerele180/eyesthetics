/** Main navigation, shared by the desktop bar, the phone menu and the footer. */

export type NavLink = { href: string; label: string };

export const MAIN_NAV: NavLink[] = [
  { href: "/eyeglasses", label: "Eyeglasses" },
  { href: "/sunglasses", label: "Sunglasses" },
  { href: "/lenses/computer-glasses", label: "Computer glasses" },
  { href: "/lenses", label: "Lenses" },
];

export const LENS_NAV: NavLink[] = [
  { href: "/lenses/photochromic", label: "Photochromic lenses" },
  { href: "/lenses/blue-light", label: "Blue-light filtering" },
  { href: "/lenses/computer-glasses", label: "Computer glasses" },
  { href: "/lenses", label: "All lens options" },
];
