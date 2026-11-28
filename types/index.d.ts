declare module 'claude-code' {
  interface PluginState {
    'context-ticker': {
      /** The context window's fill, 0 to 100, as the engine last measured it. */
      fill: number
      /** A preview level set by /ticker, or -1 to follow the live fill. */
      preview: number
    }
  }
}
export {}
