declare module 'sql.js/dist/sql-asm.js' {
  const init: () => Promise<{ Database: new (data?: Uint8Array) => any }>;
  export default init;
}
