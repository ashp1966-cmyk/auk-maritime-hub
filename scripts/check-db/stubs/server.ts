// Holds work until flush(), as after() holds it until the response has gone.
const queue: (() => Promise<void>)[] = [];
export const after = (task: () => Promise<void>) => void queue.push(task);
export const queued = () => queue.length;
export async function flush() {
  while (queue.length) await queue.shift()!();
}
