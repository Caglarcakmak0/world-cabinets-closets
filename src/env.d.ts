interface ImportMetaEnv {
  /** "false" on hosts without the /api/contact function (GitHub Pages). */
  readonly PUBLIC_FORM_ENABLED?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
