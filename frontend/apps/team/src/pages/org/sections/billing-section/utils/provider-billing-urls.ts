/** Where each AI provider shows its balance and takes payment, by its vendor id. */
export const PROVIDER_BILLING_URLS: Record<string, string> = {
  deepseek: 'https://platform.deepseek.com/top_up',
  anthropic: 'https://console.anthropic.com/settings/billing',
  openai: 'https://platform.openai.com/settings/organization/billing/overview',
  xai: 'https://console.x.ai',
}
