/** A model call through Studio's AI gateway: what the model is told, and the conversation so far, taking turns and
 *  starting and ending with the person. Studio picks the model; the workspace pays. */
export interface AiAsk {
  system?: string
  messages: { role: 'user' | 'assistant'; content: string }[]
  /** 1 to 4096; 1024 if not given. */
  max_tokens?: number
}

export interface AiAnswer {
  text: string
  stop_reason: string
  input_tokens: number
  output_tokens: number
}
