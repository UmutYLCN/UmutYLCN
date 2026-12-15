import {
  siBlender,
  siClaude,
  siDocker,
  siFigma,
  siGit,
  siGithub,
  siGmail,
  siGsap,
  siHtml5,
  siJavascript,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siPython,
  siReact,
  siSwift,
  siTailwindcss,
  siThreedotjs,
  siTypescript,
  siVercel,
  siVite,
} from "simple-icons";

const SIMPLE_ICON_MAP = {
  swift: siSwift,
  python: siPython,
  typescript: siTypescript,
  javascript: siJavascript,
  claude: siClaude,
  blender: siBlender,
  github: siGithub,
  email: siGmail,
  react: siReact,
  "next.js": siNextdotjs,
  "node.js": siNodedotjs,
  gsap: siGsap,
  "three.js": siThreedotjs,
  vite: siVite,
  tailwind: siTailwindcss,
  postgres: siPostgresql,
  docker: siDocker,
  figma: siFigma,
  git: siGit,
  vercel: siVercel,
  html: siHtml5,
};

// Custom crisp 24x24 icons for tools/services not in simple-icons v16
const CUSTOM_ICONS = {
  swiftui: {
    type: "paths",
    elements: [
      `<rect x="3.5" y="6.5" width="13" height="13" rx="3" fill="none" stroke="CURRENT" stroke-width="1.8" />`,
      `<rect x="7.5" y="4.5" width="13" height="13" rx="3" fill="none" stroke="CURRENT" stroke-width="1.8" />`,
      `<path d="M11 12.5c1.5 1 3.1.8 4.4-.2-.8 1.5-2.5 2.4-4.4 2-.7-.2-1.4-.6-2-1.2.6.1 1.3-.1 2-.6z" fill="CURRENT" />`,
    ],
  },
  uikit: {
    type: "paths",
    elements: [
      `<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" fill="none" stroke="CURRENT" stroke-width="1.8" />`,
      `<rect x="6.5" y="6.5" width="11" height="4" rx="1.2" fill="CURRENT" />`,
      `<rect x="6.5" y="12.5" width="4.5" height="5" rx="1.2" fill="none" stroke="CURRENT" stroke-width="1.6" />`,
      `<rect x="13" y="12.5" width="4.5" height="5" rx="1.2" fill="none" stroke="CURRENT" stroke-width="1.6" />`,
    ],
  },
  openai: {
    type: "paths",
    elements: [
      `<polygon points="12,3 19.8,7.5 19.8,16.5 12,21 4.2,16.5 4.2,7.5" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linejoin="round" />`,
      `<polygon points="12,7.2 16.2,9.6 16.2,14.4 12,16.8 7.8,14.4 7.8,9.6" fill="none" stroke="CURRENT" stroke-width="1.5" stroke-linejoin="round" />`,
      `<line x1="12" y1="3" x2="12" y2="7.2" stroke="CURRENT" stroke-width="1.5" />`,
      `<line x1="19.8" y1="16.5" x2="16.2" y2="14.4" stroke="CURRENT" stroke-width="1.5" />`,
      `<line x1="4.2" y1="16.5" x2="7.8" y2="14.4" stroke="CURRENT" stroke-width="1.5" />`,
    ],
  },
  agy: {
    type: "paths",
    elements: [
      `<path d="M12 3.5L4.5 20h3.3l1.7-4h5l1.7 4h3.3L12 3.5z" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linejoin="round" />`,
      `<line x1="9.6" y1="13" x2="14.4" y2="13" stroke="CURRENT" stroke-width="1.8" />`,
      `<circle cx="18.5" cy="5.5" r="2" fill="CURRENT" />`,
    ],
  },
  higgsfield: {
    type: "paths",
    elements: [
      `<rect x="3.5" y="4" width="17" height="16" rx="3.5" fill="none" stroke="CURRENT" stroke-width="1.8" />`,
      `<path d="M6.5 15.5c2-5 4-5 5.5 0s3.5 5 5.5 0" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linecap="round" />`,
      `<circle cx="12" cy="8.2" r="1.6" fill="CURRENT" />`,
    ],
  },
  linkedin: {
    type: "paths",
    elements: [
      `<rect x="3" y="3" width="18" height="18" rx="3.5" fill="none" stroke="CURRENT" stroke-width="1.8" />`,
      `<circle cx="8" cy="8.2" r="1.25" fill="CURRENT" />`,
      `<line x1="8" y1="11.2" x2="8" y2="17" stroke="CURRENT" stroke-width="2" stroke-linecap="round" />`,
      `<path d="M12 17v-5.8m0 2c.6-1.3 1.7-2 3-2 1.7 0 2.5 1.1 2.5 3V17" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />`,
    ],
  },
  code: {
    type: "paths",
    elements: [
      `<rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="CURRENT" stroke-width="1.8" />`,
      `<path d="M9.5 9.5L6.5 12l3 2.5M14.5 9.5l3 2.5-3 2.5" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />`,
    ],
  },
  pin: {
    type: "paths",
    elements: [
      `<path d="M12 21s-6-5.7-6-10.5a6 6 0 1 1 12 0C18 15.3 12 21 12 21z" fill="none" stroke="CURRENT" stroke-width="2" />`,
      `<circle cx="12" cy="10.5" r="2.2" fill="CURRENT" />`,
    ],
  },
  arrow: {
    type: "paths",
    elements: [
      `<path d="M7 17L17 7M9 7h8v8" fill="none" stroke="CURRENT" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`,
    ],
  },
};

const CUSTOM_BRAND_COLORS = {
  swiftui: "#0A84FF",
  uikit: "#147EFB",
  openai: "#10A37F",
  agy: "#4285F4",
  higgsfield: "#A855F7",
};

export function getBrandColor(name, mode = "dark") {
  const key = String(name ?? "").trim().toLowerCase();
  if (key === "javascript" && mode === "light") {
    return "#D4A800";
  }
  if (key === "gsap" && mode === "light") {
    return "#15803D";
  }
  const siIcon = SIMPLE_ICON_MAP[key];
  if (siIcon?.hex) {
    if (siIcon.hex.toUpperCase() === "000000") {
      return mode === "dark" ? "#F5F5F7" : "#18181B";
    }
    return `#${siIcon.hex}`;
  }
  return CUSTOM_BRAND_COLORS[key] ?? (mode === "dark" ? "#FF5A5E" : "#E1141A");
}

export function renderIcon(name, { x = 0, y = 0, size = 24, color = "#FFFFFF" } = {}) {
  const key = String(name ?? "").trim().toLowerCase();
  const scale = size / 24;

  const siIcon = SIMPLE_ICON_MAP[key];
  if (siIcon) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${siIcon.path}" fill="${color}" /></g>`;
  }

  const custom = CUSTOM_ICONS[key] ?? CUSTOM_ICONS.code;
  const inner = custom.elements.map((el) => el.replaceAll("CURRENT", color)).join("");
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${inner}</g>`;
}
