declare module 'claude-code' {
  interface PluginState {
    'context-ticker': {
      /** The context window's fill, 0 to 100, as the engine last measured it. */
      fill: number
      /** A preview level set by /ticker, or -1 to follow the live fill. */
      preview: number
      /** The fullest plan-limit window, 0 to 100, or -1 before any reading. */
      limit: number
      /** Which window `limit` is: five_hour, seven_day or spend_limit. */
      limitKind: string
      /** A preview of the plan limit set by /ticker limit, or -1 for live. */
      limitPreview: number
    }
  }
}
export {}
