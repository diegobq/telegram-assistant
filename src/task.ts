export interface Task {
  /** Process an incoming text message and return the reply to send. */
  handle(text: string): Promise<string>;
  /** Welcome message shown on /start. */
  readonly startMessage: string;
}
