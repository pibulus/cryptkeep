// cryptkeep constants

export const THEMES = {
  GOTHIC: "gothic",       // default, twilight purple/magenta
  MOSS: "moss",           // overgrown cemetery green/moss
  CRYPT: "crypt",         // concrete slate gray/warning gold
  CYBERPUNK: "cyberpunk", // neon warning rose/amber
};

export const THEME_LIST = [
  { id: THEMES.GOTHIC, label: "Gothic" },
  { id: THEMES.MOSS, label: "Moss" },
  { id: THEMES.CRYPT, label: "Crypt" },
  { id: THEMES.CYBERPUNK, label: "Cyberpunk" },
];

export const DEFAULT_THEME = THEMES.GOTHIC;

export const STORAGE_KEYS = {
  THEME: "cryptkeep-theme",
};
