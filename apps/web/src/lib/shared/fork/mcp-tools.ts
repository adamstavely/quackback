/**
 * The fork's MCP tool names (seam T-21), spread into upstream's
 * `MCP_TOOL_NAMES` so the tool registry, its coverage tests and the admin
 * MCP setup guide include them. Shared (no server imports) because the setup
 * guide reads the list in the browser.
 */
export const FORK_MCP_TOOL_NAMES = ['set_trust_control_status'] as const
